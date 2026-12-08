const express = require('express');
const requireRole = require('../../middleware/requireRole');
const suppliersDb = require('../../db/suppliers');
const { MANAGER_ROLES } = require('../../constants');
const { isUniqueError, uniqueMessage } = require('../../utils/dbErrors');
const {
  isEmail,
  isFreeText,
  isInn,
  isPerson,
  isPhone,
  normalizeEmail,
  normalizePhone,
  normalizeText,
} = require('../../utils/validation');

const router = express.Router();

function validateBody(body) {
  const { name, inn, contactPerson, phone, email } = body || {};

  const cleanName = normalizeText(name);
  if (!cleanName) return { error: 'Укажите название организации' };
  if (!isFreeText(cleanName, { min: 2, max: 120 })) {
    return { error: 'Название: 2–120 символов без эмодзи и недопустимых знаков' };
  }

  const cleanInn = inn ? normalizeText(inn) : null;
  if (cleanInn && !isInn(cleanInn)) {
    return { error: 'ИНН: 10 или 12 цифр с корректной контрольной суммой' };
  }

  const cleanContactPerson = contactPerson ? normalizeText(contactPerson) : null;
  if (cleanContactPerson && !isPerson(cleanContactPerson)) {
    return { error: 'Контактное лицо: 2–120 букв одного алфавита, пробел, дефис, точка' };
  }

  const cleanPhone = phone ? normalizePhone(phone) : null;
  if (cleanPhone && !isPhone(cleanPhone)) {
    return { error: 'Телефон в формате +7 (XXX) XXX-XX-XX' };
  }

  const cleanEmail = email ? normalizeEmail(email) : null;
  if (cleanEmail && !isEmail(cleanEmail)) {
    return { error: 'Укажите корректный email' };
  }

  return {
    data: {
      name: cleanName,
      inn: cleanInn,
      contactPerson: cleanContactPerson,
      phone: cleanPhone,
      email: cleanEmail,
    },
  };
}

router.get('/', async (req, res) => {
  try {
    const list = await suppliersDb.getAllSuppliers();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при получении поставщиков' });
  }
});

router.post('/', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { error, data } = validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const item = await suppliersDb.addSupplier(data);

    res.status(201).json(item);
  } catch (err) {
    if (isUniqueError(err)) {
      return res.status(409).json({ message: uniqueMessage(err, 'Поставщик') });
    }
    res.status(500).json({ message: 'Ошибка при добавлении поставщика' });
  }
});

router.put('/:id', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Некорректный id' });
    }

    const { error, data } = validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const item = await suppliersDb.updateSupplier(id, data);
    if (!item) return res.status(404).json({ message: 'Поставщик не найден' });

    res.json(item);
  } catch (err) {
    if (isUniqueError(err)) {
      return res.status(409).json({ message: uniqueMessage(err, 'Поставщик') });
    }
    res.status(500).json({ message: 'Ошибка при обновлении поставщика' });
  }
});

router.delete('/:id', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Некорректный id' });
    }

    const changes = await suppliersDb.deleteSupplier(id);
    if (!changes) return res.status(404).json({ message: 'Поставщик не найден' });

    res.json({ message: 'Поставщик удалён' });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при удалении поставщика' });
  }
});

module.exports = router;
