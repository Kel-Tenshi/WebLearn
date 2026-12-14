/**
 * Форматирование дат для интерфейса: сервер отдаёт ISO-подобные строки
 * (`2024-04-15`, `2026-12-08 22:41:05`). Парсим вручную, без Date и часового
 * пояса, чтобы дата не «съезжала» на день назад/вперёд.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/;

interface Parts {
  day: string;
  month: string;
  year: string;
  hours?: string;
  minutes?: string;
}

const parse = (value?: string | null): Parts | null => {
  const match = ISO_DATE.exec((value || '').trim());
  if (!match) return null;

  return {
    year: match[1],
    month: match[2],
    day: match[3],
    hours: match[4],
    minutes: match[5],
  };
};

/** `2024-04-15` → `15.04.2024`. Невалидное значение возвращаем как есть. */
export const formatDate = (value?: string | null): string => {
  const parts = parse(value);
  if (!parts) return (value || '').trim() || '—';
  return `${parts.day}.${parts.month}.${parts.year}`;
};

/** `2026-12-08 22:41:05` → `08.12.2026, 22:41`; без времени — только дата. */
export const formatDateTime = (value?: string | null): string => {
  const parts = parse(value);
  if (!parts) return (value || '').trim() || '—';

  const date = `${parts.day}.${parts.month}.${parts.year}`;
  if (parts.hours === undefined || parts.minutes === undefined) return date;
  return `${date}, ${parts.hours}:${parts.minutes}`;
};
