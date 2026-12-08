const express = require('express');
const {
  getAllEquipment,
  getEquipmentById,
  getEquipmentByInvNumber,
  addEquipment,
  updateEquipment,
  deleteEquipment
} = require('../db/equipment');
const { getCategoryById } = require('../db/categories');
const { getLocationById } = require('../db/locations');
const authMiddleware = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { EQUIPMENT_STATUSES, MANAGER_ROLES } = require('../constants');
const { isForeignKeyError } = require('../utils/dbErrors');
const {
  isFreeText,
  isInvNumber,
  isMoneyValue,
  isSerialNumber,
  normalizeInvNumber,
  normalizeText,
  normalizeUpper,
} = require('../utils/validation');
const {
  EQUIPMENT_INITIAL_STATUSES,
  getNextStatuses,
  canTransition
} = require('../stateMachine');

const equipmentRouter = express.Router();
equipmentRouter.use(authMiddleware);

function validateBody(body) {
  const source = body || {};
  const { invNumber, serialNumber, name, categoryId, locationId, status, purchaseCost, commissioningDate } = source;

  const cleanInvNumber = normalizeInvNumber(invNumber);
  if (!cleanInvNumber) {
    return { error: 'Укажите инвентарный номер' };
  }
  if (!isInvNumber(cleanInvNumber)) {
    return { error: 'Инвентарный номер: 2–6 букв, дефис, 4–8 цифр, при необходимости -А (например, ИНВ-000001)' };
  }

  const cleanName = normalizeText(name);
  if (!cleanName) {
    return { error: 'Укажите наименование оборудования' };
  }
  if (!isFreeText(cleanName, { min: 2, max: 120 })) {
    return { error: 'Наименование: 2–120 символов без эмодзи и недопустимых знаков' };
  }

  const cleanSerialNumber = serialNumber ? normalizeUpper(serialNumber) : null;
  if (cleanSerialNumber && !isSerialNumber(cleanSerialNumber)) {
    return { error: 'Серийный номер: 3–40 символов, латиница, цифры и - . /' };
  }

  if (!isMoneyValue(purchaseCost)) {
    return { error: 'Стоимость: неотрицательное число, не больше 2 знаков после запятой' };
  }

  const cleanStatus = status ? String(status) : 'Работает';
  if (!EQUIPMENT_STATUSES.includes(cleanStatus)) {
    return { error: `Недопустимый статус. Допустимо: ${EQUIPMENT_STATUSES.join(', ')}` };
  }

  // Если поле не передано, оставляем его без изменений (важно для PUT:
  // форма редактирования не отправляет дату ввода в эксплуатацию).
  const hasCommissioningDate = Object.prototype.hasOwnProperty.call(source, 'commissioningDate');

  return {
    data: {
      invNumber: cleanInvNumber,
      serialNumber: cleanSerialNumber,
      name: cleanName,
      categoryId: categoryId ? Number(categoryId) : null,
      locationId: locationId ? Number(locationId) : null,
      status: cleanStatus,
      purchaseCost: Number(String(purchaseCost ?? '').replace(',', '.')) || 0,
      commissioningDate: hasCommissioningDate ? commissioningDate || null : undefined
    }
  };
}

async function validateReferences(data) {
  if (data.categoryId) {
    const category = await getCategoryById(data.categoryId);
    if (!category) return 'Категория не найдена';
  }

  if (data.locationId) {
    const location = await getLocationById(data.locationId);
    if (!location) return 'Локация не найдена';
  }

  return null;
}

equipmentRouter.get('/', async (req, res) => {
  try {
    const items = await getAllEquipment();
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при получении оборудования' });
  }
});

equipmentRouter.get('/:id', async (req, res) => {
  try {
    const item = await getEquipmentById(Number(req.params.id));
    if (!item) return res.status(404).json({ message: 'Оборудование не найдено' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при получении карточки оборудования' });
  }
});

equipmentRouter.post('/', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { error, data } = validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const referenceError = await validateReferences(data);
    if (referenceError) return res.status(400).json({ message: referenceError });

    if (!EQUIPMENT_INITIAL_STATUSES.includes(data.status)) {
      return res.status(400).json({
        message: `Новое оборудование можно добавить только со статусом: ${EQUIPMENT_INITIAL_STATUSES.join(', ')}`
      });
    }

    const duplicate = await getEquipmentByInvNumber(data.invNumber);
    if (duplicate) {
      return res.status(409).json({ message: 'Оборудование с таким инв. номером уже существует' });
    }

    const newItem = await addEquipment(data);
    res.status(201).json(newItem);
  } catch (error) {
    if (isForeignKeyError(error)) {
      return res.status(400).json({ message: 'Категория или локация не найдены' });
    }
    res.status(500).json({ message: 'Ошибка при добавлении оборудования' });
  }
});

equipmentRouter.put('/:id', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { error, data } = validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const referenceError = await validateReferences(data);
    if (referenceError) return res.status(400).json({ message: referenceError });

    const existing = await getEquipmentById(id);
    if (!existing) return res.status(404).json({ message: 'Оборудование не найдено' });

    if (!canTransition('equipment', existing.status, data.status)) {
      return res.status(409).json({
        message: `Недопустимый переход статуса: «${existing.status}» → «${data.status}». ` +
          `Доступно: ${getNextStatuses('equipment', existing.status).join(', ') || 'нет'}`
      });
    }

    const duplicate = await getEquipmentByInvNumber(data.invNumber);
    if (duplicate && duplicate.id !== id) {
      return res.status(409).json({ message: 'Инвентарный номер уже занят другим объектом' });
    }

    // Дату ввода в эксплуатацию не затёрли, если её не передали в запросе
    const updated = {
      ...data,
      commissioningDate:
        data.commissioningDate !== undefined ? data.commissioningDate : existing.commissioningDate
    };

    await updateEquipment(id, updated);
    res.json({ id, ...updated });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return res.status(400).json({ message: 'Категория или локация не найдены' });
    }
    res.status(500).json({ message: 'Ошибка при обновлении оборудования' });
  }
});

equipmentRouter.delete('/:id', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const changes = await deleteEquipment(id);
    if (!changes) return res.status(404).json({ message: 'Оборудование не найдено' });
    res.json({ message: 'Оборудование удалено' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при удалении оборудования' });
  }
});

module.exports = equipmentRouter;