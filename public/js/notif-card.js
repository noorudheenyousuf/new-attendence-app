// A phone notification cannot style its own text, so the schedule is drawn as a picture.
// Android shows it in the 2:1 space under the notification when it is expanded.
const NOTIF_W = 800, NOTIF_H = 400;

function notifCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = NOTIF_W;
  canvas.height = NOTIF_H;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#eef4f2';
  pen.fillRect(0, 0, NOTIF_W, NOTIF_H);
  pen.textBaseline = 'middle';
  return { canvas, pen };
}

function notifBox(pen, x, y, w, h, radius, colour) {
  pen.fillStyle = colour;
  pen.beginPath();
  if (pen.roundRect) pen.roundRect(x, y, w, h, radius);
  else pen.rect(x, y, w, h);
  pen.fill();
}

// Writes the text, cut short with an ellipsis when it does not fit. Returns its width.
function notifText(pen, text, x, y, size, colour, maxWidth) {
  pen.font = `800 ${size}px system-ui, sans-serif`;
  pen.fillStyle = colour;
  let shown = String(text || '');
  if (pen.measureText(shown).width > maxWidth) {
    while (shown && pen.measureText(shown + '…').width > maxWidth) shown = shown.slice(0, -1);
    shown += '…';
  }
  pen.fillText(shown, x, y);
  return pen.measureText(shown).width;
}

// The class name in a pill that ends at the right edge. Returns the pill's width.
function notifBadge(pen, text, right, middle, size, maxWidth) {
  pen.font = `800 ${size}px system-ui, sans-serif`;
  const w = Math.min(pen.measureText(text).width, maxWidth) + size * 1.5, h = size * 1.75;
  notifBox(pen, right - w, middle - h / 2, w, h, h / 2, '#fde9bd');
  notifText(pen, text, right - w + size * .75, middle + 1, size, '#7a4a06', maxWidth);
  return w;
}

// "8:00 AM" as its two parts, or the slot's own words when they are not a time
function notifTime(slot) {
  const range = _parseSlotTimeRange(slot.timeSlot || slot.time);
  return range ? timetableClock(range.startMin).split(' ') : [slot.timeSlot || slot.time || 'Period', ''];
}

// Today's classes, one row each
function notifDayCard(slots) {
  const { canvas, pen } = notifCanvas();
  // Five rows stay readable; a longer day shows the first four and how many more there are
  const shown = slots.length > 5 ? slots.slice(0, 4) : slots;
  const rows = shown.length + (slots.length > shown.length ? 1 : 0);
  const height = Math.min(96, (NOTIF_H - 16) / rows);
  const top = (NOTIF_H - height * rows) / 2;
  shown.forEach((slot, i) => {
    const y = top + i * height + 4, h = height - 8, middle = y + h / 2;
    const [time, half] = notifTime(slot);
    notifBox(pen, 12, y, NOTIF_W - 24, h, 20, '#ffffff');
    notifBox(pen, 20, y + 6, 158, h - 12, 15, '#0b3b40');
    notifText(pen, time, 32, middle + 1, 30, '#ffffff', half ? 94 : 136);
    notifText(pen, half, 128, middle + 2, 19, '#5fe0bd', 40);
    const badge = notifBadge(pen, slot.class || '', NOTIF_W - 26, middle, 22, 190);
    notifText(pen, slot.subject, 196, middle + 1, 30, '#0f2a2e', NOTIF_W - 26 - badge - 14 - 196);
  });
  if (slots.length > shown.length) {
    pen.textAlign = 'center';
    notifText(pen, `+${slots.length - shown.length} more classes`, NOTIF_W / 2, top + shown.length * height + height / 2, 26, '#12796f', 700);
  }
  return canvas.toDataURL('image/png');
}

// The class that is about to begin
function notifNextCard(slot) {
  const { canvas, pen } = notifCanvas();
  const [time, half] = notifTime(slot);
  notifBox(pen, 20, 20, NOTIF_W - 40, NOTIF_H - 40, 34, '#0b3b40');
  notifText(pen, 'NEXT CLASS', 56, 72, 28, '#5fe0bd', 300);
  const width = notifText(pen, time, 56, 148, 82, '#ffffff', 560);
  notifText(pen, half, 56 + width + 16, 160, 34, '#5fe0bd', 90);
  notifText(pen, slot.subject, 56, 248, 58, '#ffffff', NOTIF_W - 112);
  const badge = notifBadge(pen, slot.class || '', NOTIF_W - 56, 328, 30, 400);
  if (slot.room) notifText(pen, `Room ${slot.room}`, 56, 328, 30, '#cfe5e0', NOTIF_W - 112 - badge - 20);
  return canvas.toDataURL('image/png');
}

// A picture that cannot be drawn must never stop the reminder itself
function notifPicture(draw, value) {
  try {
    return draw(value);
  } catch (error) {
    console.debug('[Notification card]', error);
    return undefined;
  }
}
