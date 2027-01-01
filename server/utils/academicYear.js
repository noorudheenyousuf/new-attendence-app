// The school year runs June to May, and is written like 2026-27
const yearLabel = start => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

// The year a 'YYYY-MM-DD' date belongs to
const yearStartOf = date => {
  const [y, m] = String(date).split('-').map(Number);
  return m >= 6 ? y : y - 1;
};

// The first year of a label such as '2026-27', or null
const startOfLabel = label => {
  const found = String(label || '').trim().match(/^(\d{4})-\d{2}$/);
  return found ? Number(found[1]) : null;
};

const yearRange = start => ({ $gte: `${start}-06-01`, $lte: `${start + 1}-05-31` });

module.exports = { yearLabel, yearStartOf, startOfLabel, yearRange };
