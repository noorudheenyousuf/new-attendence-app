// A school year is written like 2026-27. It runs June to May unless the Admin chose its last day;
// the next year always starts the day after, so no date is left out or counted twice.
const yearLabel = start => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

// The first year of a label such as '2026-27', or null
const startOfLabel = label => {
  const found = String(label || '').trim().match(/^(\d{4})-\d{2}$/);
  return found ? Number(found[1]) : null;
};

const shiftDay = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

// ends: the saved [{ start, end }] of AppSettings.yearEnds
const yearEnd = (start, ends = []) => (ends.find(e => e.start === start) || {}).end || `${start + 1}-05-31`;
const yearPeriod = (start, ends) => ({ from: shiftDay(yearEnd(start - 1, ends), 1), to: yearEnd(start, ends) });

// The year a 'YYYY-MM-DD' date belongs to
const yearStartOf = (date, ends) => {
  let start = Number(String(date).slice(0, 4));
  while (date > yearEnd(start, ends)) start++;
  while (date <= yearEnd(start - 1, ends)) start--;
  return start;
};

const yearRange = (start, ends) => {
  const { from, to } = yearPeriod(start, ends);
  return { $gte: from, $lte: to };
};

module.exports = { yearLabel, yearStartOf, startOfLabel, yearRange, yearPeriod, shiftDay };
