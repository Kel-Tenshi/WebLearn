const express = require('express');
const requireRole = require('../../middleware/requireRole');
const maintenanceDb = require('../../db/maintenance');
const { getEquipmentById } = require('../../db/equipment');
const { MAINTENANCE_TYPES, MAINTENANCE_STATUSES, MANAGER_ROLES } = require('../../constants');
const { getNextStatuses, canTransition } = require('../../stateMachine');
const { isForeignKeyError } = require('../../utils/dbErrors');
const {
  isFreeText,
  isMoneyValue,
  normalizeText,
} = require('../../utils/validation');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const list = await maintenanceDb.getAllMaintenanceLogs();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при получении журнала ТО' });
  }
});

router.post('/', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { equipmentId, maintenanceType, performer, cost, description } = req.body || {};

    if (!equipmentId) {
      return res.status(400).json({ message: 'Выберите оборудование' });
    }

    if (!MAINTENANCE_TYPES.includes(maintenanceType)) {
      return res.status(400).json({ message: 'Недопустимый вид обслуживания' });
    }

    const cleanPerformer = performer ? normalizeText(performer) : req.userLogin;
    if (!isFreeText(cleanPerformer, { min: 2, max: 120, allowLogin: true })) {
      return res.status(400).json({ message: 'Исполнитель: 2–120 символов без недопустимых знаков' });
    }

    const cleanDescription = description ? normalizeText(description) : null;
    if (cleanDescription && !isFreeText(cleanDescription, { min: 3, max: 1000 })) {
      return res.status(400).json({ message: 'Описание: 3–1000 символов без эмодзи и недопустимых знаков' });
    }

    if (!isMoneyValue(cost)) {
      return res.status(400).json({ message: 'Стоимость: неотрицательное число, не больше 2 знаков после запятой' });
    }

    const equipment = await getEquipmentById(Number(equipmentId));
    if (!equipment) {
      return res.status(404).json({ message: 'Оборудование не найдено' });
    }

    const item = await maintenanceDb.addMaintenanceLog({
      equipmentId: Number(equipmentId),
      maintenanceType,
      performer: cleanPerformer,
      cost: Number(String(cost ?? '').replace(',', '.')) || 0,
      description: cleanDescription,
      status: 'Запланировано'
    });

    res.status(201).json(item);
  } catch (err) {
    if (isForeignKeyError(err)) {
      return res.status(400).json({ message: 'Оборудование не найдено' });
    }
    res.status(500).json({ message: 'Ошибка при добавлении записи ТО' });
  }
});

router.patch('/:id/status', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { status, endDate } = req.body || {};

    if (!MAINTENANCE_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Недопустимый статус ТО' });
    }

    const log = await maintenanceDb.getMaintenanceById(Number(req.params.id));
    if (!log) {
      return res.status(404).json({ message: 'Запись ТО не найдена' });
    }

    if (!canTransition('maintenance', log.status, status)) {
      return res.status(409).json({
        message: `Недопустимый переход статуса: «${log.status}» → «${status}». ` +
          `Доступно: ${getNextStatuses('maintenance', log.status).join(', ') || 'нет'}`
      });
    }

    await maintenanceDb.updateMaintenanceStatus(Number(req.params.id), status, endDate);

    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при изменении статуса ТО' });
  }
});

module.exports = router;
