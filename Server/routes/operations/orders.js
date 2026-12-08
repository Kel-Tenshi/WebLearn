const express = require('express');
const requireRole = require('../../middleware/requireRole');
const ordersDb = require('../../db/orders');
const { getSupplierById } = require('../../db/suppliers');
const { ORDER_STATUSES, MANAGER_ROLES } = require('../../constants');
const { getNextStatuses, canTransition } = require('../../stateMachine');
const { isUniqueError, isForeignKeyError } = require('../../utils/dbErrors');
const {
  isFreeText,
  isMoneyValue,
  isOrderNumber,
  normalizeOrderNumber,
  normalizeText,
} = require('../../utils/validation');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const list = await ordersDb.getAllOrders();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при получении заказов' });
  }
});

router.post('/', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { orderNumber, supplierId, title, totalAmount } = req.body || {};

    const cleanOrderNumber = normalizeOrderNumber(orderNumber);
    if (!cleanOrderNumber) {
      return res.status(400).json({ message: 'Укажите номер заказа' });
    }
    if (!isOrderNumber(cleanOrderNumber)) {
      return res.status(400).json({ message: 'Номер заказа: 3–30 символов, буквы одного алфавита, цифры, - /' });
    }

    const cleanTitle = normalizeText(title);
    if (!cleanTitle) {
      return res.status(400).json({ message: 'Укажите назначение заказа' });
    }
    if (!isFreeText(cleanTitle, { min: 3, max: 200 })) {
      return res.status(400).json({ message: 'Назначение: 3–200 символов без эмодзи и недопустимых знаков' });
    }

    if (!isMoneyValue(totalAmount)) {
      return res.status(400).json({ message: 'Сумма: неотрицательное число, не больше 2 знаков после запятой' });
    }

    const duplicate = await ordersDb.getOrderByNumber(cleanOrderNumber);
    if (duplicate) {
      return res.status(409).json({ message: 'Заказ с таким номером уже существует' });
    }

    if (supplierId) {
      const supplier = await getSupplierById(Number(supplierId));
      if (!supplier) {
        return res.status(400).json({ message: 'Поставщик не найден' });
      }
    }

    const item = await ordersDb.addOrder({
      orderNumber: cleanOrderNumber,
      supplierId: supplierId ? Number(supplierId) : null,
      title: cleanTitle,
      totalAmount: Number(String(totalAmount ?? '').replace(',', '.')) || 0,
      status: 'Черновик',
      createdBy: req.userLogin
    });

    res.status(201).json(item);
  } catch (err) {
    if (isUniqueError(err)) {
      return res.status(409).json({ message: 'Заказ с таким номером уже существует' });
    }
    if (isForeignKeyError(err)) {
      return res.status(400).json({ message: 'Поставщик не найден' });
    }
    res.status(500).json({ message: 'Ошибка при создании заказа' });
  }
});

router.patch('/:id/status', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Недопустимый статус заказа' });
    }

    const order = await ordersDb.getOrderById(Number(req.params.id));
    if (!order) {
      return res.status(404).json({ message: 'Заказ не найден' });
    }

    if (!canTransition('order', order.status, status)) {
      return res.status(409).json({
        message: `Недопустимый переход статуса: «${order.status}» → «${status}». ` +
          `Доступно: ${getNextStatuses('order', order.status).join(', ') || 'нет'}`
      });
    }

    await ordersDb.updateOrderStatus(Number(req.params.id), status);

    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при обновлении статуса заказа' });
  }
});

module.exports = router;
