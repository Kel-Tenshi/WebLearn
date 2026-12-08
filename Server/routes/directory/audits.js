const express = require('express');
const requireRole = require('../../middleware/requireRole');
const auditsDb = require('../../db/audits');
const { getLocationById } = require('../../db/locations');
const { AUDIT_STATUSES, MANAGER_ROLES } = require('../../constants');
const { getNextStatuses, canTransition } = require('../../stateMachine');
const { isForeignKeyError } = require('../../utils/dbErrors');
const { isFreeText, normalizeText } = require('../../utils/validation');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const list = await auditsDb.getAllAudits();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при получении инвентаризаций' });
  }
});

router.post('/', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { locationId, auditor, notes } = req.body || {};

    if (!locationId) {
      return res.status(400).json({ message: 'Выберите локацию для инвентаризации' });
    }

    const location = await getLocationById(Number(locationId));
    if (!location) {
      return res.status(404).json({ message: 'Локация не найдена' });
    }

    const cleanAuditor = auditor ? normalizeText(auditor) : req.userLogin;
    if (!isFreeText(cleanAuditor, { min: 2, max: 120, allowLogin: true })) {
      return res.status(400).json({ message: 'Аудитор: 2–120 символов без недопустимых знаков' });
    }

    const cleanNotes = notes ? normalizeText(notes) : null;
    if (cleanNotes && !isFreeText(cleanNotes, { min: 3, max: 1000 })) {
      return res.status(400).json({ message: 'Примечание: 3–1000 символов без эмодзи и недопустимых знаков' });
    }

    const item = await auditsDb.addAudit({
      locationId: Number(locationId),
      auditor: cleanAuditor,
      notes: cleanNotes
    });

    res.status(201).json(item);
  } catch (err) {
    if (isForeignKeyError(err)) {
      return res.status(400).json({ message: 'Локация не найдена' });
    }
    res.status(500).json({ message: 'Ошибка при создании акта инвентаризации' });
  }
});

router.patch('/:id', requireRole(...MANAGER_ROLES), async (req, res) => {
  try {
    const { status, notes } = req.body || {};

    if (!AUDIT_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Недопустимый статус инвентаризации' });
    }

    const cleanNotes = notes ? normalizeText(notes) : null;
    if (cleanNotes && !isFreeText(cleanNotes, { min: 3, max: 1000 })) {
      return res.status(400).json({ message: 'Примечание: 3–1000 символов без эмодзи и недопустимых знаков' });
    }

    const audit = await auditsDb.getAuditById(Number(req.params.id));
    if (!audit) {
      return res.status(404).json({ message: 'Акт не найден' });
    }

    if (!canTransition('audit', audit.status, status)) {
      return res.status(409).json({
        message: `Недопустимый переход статуса: «${audit.status}» → «${status}». ` +
          `Доступно: ${getNextStatuses('audit', audit.status).join(', ') || 'нет'}`
      });
    }

    await auditsDb.updateAuditStatus(Number(req.params.id), status, cleanNotes);

    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ message: 'Ошибка при обновлении статуса аудита' });
  }
});

module.exports = router;
