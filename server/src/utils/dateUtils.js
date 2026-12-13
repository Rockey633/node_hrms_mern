const DATE_REGEX = /^([12]\d{3})-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])$/;

export function todayIsoDate() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

/**
 * Validates strictly YYYY-MM-DD (4-digit year 1900-2099, valid calendar day).
 * Blocks scripts, emojis, letters, and overflow dates like Feb 30.
 */
export function parseAndValidateDate(dateStr, defaultDateStr = null) {
  const fallback = defaultDateStr || todayIsoDate();
  if (dateStr === undefined || dateStr === null || String(dateStr).trim() === '') {
    return { dateStr: fallback, isValid: true };
  }
  if (typeof dateStr !== 'string') {
    return { dateStr: fallback, isValid: false };
  }
  const clean = dateStr.trim();
  const match = DATE_REGEX.exec(clean);
  if (!match) {
    return { dateStr: fallback, isValid: false };
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (year < 1900 || year > 2099) {
    return { dateStr: fallback, isValid: false };
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() + 1 !== month ||
    d.getUTCDate() !== day
  ) {
    return { dateStr: fallback, isValid: false };
  }

  const padded = `${String(year).padStart(4, '0')}-${String(month).padStart(
    2,
    '0'
  )}-${String(day).padStart(2, '0')}`;
  return { dateStr: padded, isValid: true };
}

export function sanitizeYearMonth(yearStr, monthStr) {
  const now = new Date();
  const defYear = now.getUTCFullYear();
  const defMonth = now.getUTCMonth() + 1;
  let isValid = true;
  let year = defYear;
  let month = defMonth;

  if (yearStr !== undefined && yearStr !== null && String(yearStr).trim() !== '') {
    const yc = String(yearStr).trim();
    if (/^[12]\d{3}$/.test(yc)) {
      const y = parseInt(yc, 10);
      if (y >= 1900 && y <= 2099) year = y;
      else isValid = false;
    } else {
      isValid = false;
    }
  }

  if (monthStr !== undefined && monthStr !== null && String(monthStr).trim() !== '') {
    const mc = String(monthStr).trim();
    if (/^(0?[1-9]|1[0-2])$/.test(mc)) {
      const m = parseInt(mc, 10);
      if (m >= 1 && m <= 12) month = m;
      else isValid = false;
    } else {
      isValid = false;
    }
  }

  return { year, month, isValid };
}

export function daysBetweenInclusive(startStr, endStr) {
  const s = new Date(`${startStr}T00:00:00Z`);
  const e = new Date(`${endStr}T00:00:00Z`);
  return Math.floor((e.getTime() - s.getTime()) / 86_400_000) + 1;
}

export function eachDateInclusive(startStr, endStr) {
  const dates = [];
  let cur = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}
