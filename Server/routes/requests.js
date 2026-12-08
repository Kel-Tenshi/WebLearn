const express = require('express');
const {
  getRequestsWithEquipment,
  getRequestById,
  addRequest,
  updateRequestStatus
} = require('../db/requests');
const { getEquipmentById } = require('../db/equipment');
const authMiddleware = require('../middleware/auth');
const { REQUEST_TYPES, REQUEST_PRIORITIES, REQUEST_STATUSES } = require('../constants');
const { isForeignKeyError } = require('../utils/dbErrors');
const { isFreeText, normalizeText } = require('../utils/validation');
const { getNextStatuses, canTransition } = require('../stateMachine');

const requestsRouter = express.Router();
requestsRouter.use(authMiddleware);

// Получить список заявок (с присоединением инв. номера и наименования оборудования)
requestsRouter.get('/', async (req, res) => {
  try {
    const applicant = req.userRole === 'employee' ? req.userLogin : null;
    const items = await getRequestsWithEquipment(applicant);
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при получении списка заявок' });
  }
});

// Создать заявку с возможностью указания оборудования
requestsRouter.post('/', async (req, res) => {
  try {
    const { type, title, applicant, priority, equipmentId } = req.body || {};

    if (!REQUEST_TYPES.includes(type)) {
      return res.status(400).json({ message: `Недопустимый тип заявки: ${REQUEST_TYPES.join(', ')}` });
    }

    const cleanTitle = normalizeText(title);
    if (!cleanTitle) {
      return res.status(400).json({ message: 'Укажите тему заявки' });
    }
    if (!isFreeText(cleanTitle, { min: 5, max: 200 })) {
      return res.status(400).json({ message: 'Тема: 5–200 символов без эмодзи и недопустимых знаков' });
    }

    const cleanPriority = priority || 'Средний';
    if (!REQUEST_PRIORITIES.includes(cleanPriority)) {
      return res.status(400).json({ message: 'Недопустимый приоритет заявки' });
    }

    let cleanApplicant = req.userLogin;
    if (req.userRole !== 'employee' && applicant && String(applicant).trim()) {
      cleanApplicant = normalizeText(applicant);
      if (!isFreeText(cleanApplicant, { max: 120, allowLogin: true })) {
        return res.status(400).json({ message: 'Заявитель: до 120 символов без недопустимых знаков' });
      }
    }

    if (equipmentId) {
      const equipment = await getEquipmentById(Number(equipmentId));
      if (!equipment) {
        return res.status(400).json({ message: 'Оборудование не найдено' });
      }
    }

    const created = await addRequest({
      type,
      title: cleanTitle,
      applicant: cleanApplicant,
      equipmentId: equipmentId ? Number(equipmentId) : null,
      priority: cleanPriority
    });

    res.status(201).json(created);
  } catch (error) {
    if (isForeignKeyError(error)) {
      return res.status(400).json({ message: 'Оборудование не найдено' });
    }
    res.status(500).json({ message: 'Ошибка при создании заявки' });
  }
});

// Смена статуса заявки.
// Сотрудник может только отменить свою заявку, руководитель проходит по графу.
requestsRouter.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};

    if (!REQUEST_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Недопустимый статус заявки' });
    }

    const request = await getRequestById(id);
    if (!request) return res.status(404).json({ message: 'Заявка не найдена' });

    if (req.userRole === 'employee') {
      if (request.applicant !== req.userLogin) {
        return res.status(403).json({ message: 'Можно изменять только свои заявки' });
      }
      if (status !== 'Отменено') {
        return res.status(403).json({ message: 'Сотрудник может только отменить свою заявку' });
      }
    }

    if (!canTransition('request', request.status, status)) {
      return res.status(409).json({
        message: `Недопустимый переход статуса: «${request.status}» → «${status}». ` +
          `Доступно: ${getNextStatuses('request', request.status).join(', ') || 'нет'}`
      });
    }

    const changes = await updateRequestStatus(id, status);
    if (!changes) {
      return res.status(404).json({ message: 'Заявка не найдена' });
    }

    res.json({ id, status });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при обновлении заявки' });
  }
});

module.exports = requestsRouter;
