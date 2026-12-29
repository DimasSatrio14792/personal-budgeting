const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function toJakartaParts(input = new Date()) {
  const dateObj = input instanceof Date ? input : new Date(input);
  const valid = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
  const shifted = new Date(valid.getTime() + JAKARTA_OFFSET_MS);

  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hours = String(shifted.getUTCHours()).padStart(2, '0');
  const minutes = String(shifted.getUTCMinutes()).padStart(2, '0');
  const seconds = String(shifted.getUTCSeconds()).padStart(2, '0');

  const date = `${year}-${month}-${day}`;
  const time = `${hours}:${minutes}:${seconds}`;
  const iso = `${date}T${time}+07:00`;

  return { iso, date, time };
}

export function buildOccurredAt(dateStr, timeStr) {
  const nowParts = toJakartaParts();
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr || '') ? dateStr : nowParts.date;

  let cleanTime = nowParts.time;
  if (timeStr) {
    const trimmed = String(timeStr).trim();
    if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
      cleanTime = trimmed;
    } else if (/^\d{2}:\d{2}$/.test(trimmed)) {
      cleanTime = `${trimmed}:00`;
    }
  }

  return {
    iso: `${cleanDate}T${cleanTime}+07:00`,
    date: cleanDate,
    time: cleanTime,
  };
}

export function shiftJakartaDays(daysDelta, timeOverride) {
  const now = new Date();
  const target = new Date(now.getTime() + daysDelta * 24 * 60 * 60 * 1000);
  const parts = toJakartaParts(target);
  if (timeOverride) {
    return buildOccurredAt(parts.date, timeOverride);
  }
  return parts;
}
