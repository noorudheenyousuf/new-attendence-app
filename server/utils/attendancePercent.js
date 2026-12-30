// A student's attendance percentage. Leave days are left out, so approved leave never lowers it.
// Returns null when the student was never marked present or absent.
function attendancePercent(present, absent) {
  const counted = present + absent;
  return counted > 0 ? Number(((present / counted) * 100).toFixed(1)) : null;
}

module.exports = { attendancePercent };
