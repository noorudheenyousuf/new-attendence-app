// The class reminders' pictures. A phone notification cannot style its own text, so it is drawn.
// Used by the page, the service worker, and (for the day's rules) the server.
const NOTIF_W = 800, NOTIF_H = 400; // Android shows a 2:1 picture under an expanded notification

// A phone that shows pictures gets the words inside the picture, not a second time above it
const notifShowsPictures = () => 'Notification' in self && 'image' in self.Notification.prototype;

const notifClockParts = min => [`${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, '0')}`, min < 720 ? 'AM' : 'PM'];
const notifToday = now => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

// Where the day stands: the classes still to come and the one to show first.
// In the last ten minutes of a class the one after it is shown.
function notifState(data, now) {
  const minute = now.getHours() * 60 + now.getMinutes();
  const over = c => c.end !== null && c.end <= minute;
  const running = c => c.start !== null && c.start <= minute && !over(c);
  const left = data.classes.filter(c => !over(c));
  if (data.date !== notifToday(now) || !left.length) return null;
  const first = left[0];
  const focus = running(first) && first.end - minute <= 10 && left[1] ? left[1] : first;
  return { left, focus, index: data.classes.indexOf(focus), live: running(focus), over, running };
}

function notifCanvas(background) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(NOTIF_W, NOTIF_H) : document.createElement('canvas');
  canvas.width = NOTIF_W;
  canvas.height = NOTIF_H;
  const pen = canvas.getContext('2d');
  pen.fillStyle = background;
  pen.fillRect(0, 0, NOTIF_W, NOTIF_H);
  pen.textBaseline = 'middle';
  return { canvas, pen };
}

async function notifUrl(canvas) {
  if (canvas.toDataURL) return canvas.toDataURL('image/png');
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return `data:image/png;base64,${btoa(text)}`;
}

function notifBox(pen, x, y, w, h, radius, colour) {
  pen.fillStyle = colour;
  pen.beginPath();
  if (pen.roundRect) pen.roundRect(x, y, w, h, radius);
  else pen.rect(x, y, w, h);
  pen.fill();
}

const notifFont = (pen, size, weight = 800) => { pen.font = `${weight} ${size}px system-ui, sans-serif`; };

// Writes the text. A long one is made smaller down to `min`, then cut with an ellipsis. Returns its width.
function notifText(pen, text, x, y, size, colour, maxWidth, { min = size, weight = 800 } = {}) {
  let shown = String(text || '');
  notifFont(pen, size, weight);
  while (size > min && pen.measureText(shown).width > maxWidth) notifFont(pen, --size, weight);
  if (pen.measureText(shown).width > maxWidth) {
    while (shown && pen.measureText(shown + '…').width > maxWidth) shown = shown.slice(0, -1);
    shown += '…';
  }
  pen.fillStyle = colour;
  pen.fillText(shown, x, y);
  return pen.measureText(shown).width;
}

// The same, ending at `right`
function notifTextRight(pen, text, right, y, size, colour, maxWidth, options = {}) {
  notifFont(pen, size, options.weight || 800);
  const width = Math.min(pen.measureText(String(text || '')).width, maxWidth);
  notifText(pen, text, right - width, y, size, colour, maxWidth + 1, options);
  return width;
}

// One class, large: what is on now or what comes next
function notifDayCard(data, state) {
  const { focus, index, live } = state;
  const back = live ? '#0b3b40' : '#f3c56b';
  const ink = live ? '#ffffff' : '#0f2a2e';
  const { canvas, pen } = notifCanvas(back);

  // "Now" / "Next class" with its dot, and the class in a pill
  pen.lineWidth = 5;
  pen.strokeStyle = pen.fillStyle = live ? '#5fe0bd' : ink;
  pen.beginPath();
  pen.arc(48, 56, 10, 0, Math.PI * 2);
  if (live) pen.fill();
  pen.stroke();
  notifText(pen, live ? 'Now' : index === 0 ? 'First class' : 'Next class', 72, 58, 30, live ? '#5fe0bd' : ink, 330);
  notifFont(pen, 28);
  const pill = Math.min(pen.measureText(focus.class).width, 300) + 44;
  notifBox(pen, NOTIF_W - 36 - pill, 30, pill, 54, 18, live ? '#f3c56b' : '#0b3b40');
  notifText(pen, focus.class, NOTIF_W - 36 - pill + 22, 58, 28, live ? '#0f2a2e' : '#ffffff', 300);

  notifText(pen, focus.subject, 36, 162, 70, ink, NOTIF_W - 72, { min: 38 });
  let time = focus.label;
  if (focus.start !== null) {
    const from = notifClockParts(focus.start), to = notifClockParts(focus.end);
    time = `${from[0]}${from[1] === to[1] ? '' : ` ${from[1]}`} to ${to[0]} ${to[1]}`;
  }
  notifText(pen, time, 36, 228, 38, ink, NOTIF_W - 72, { weight: 700 });

  // One piece of the bar for each class of the day
  const gap = data.classes.length > 10 ? 4 : 10;
  const piece = (NOTIF_W - 72 - gap * (data.classes.length - 1)) / data.classes.length;
  data.classes.forEach((c, i) => {
    pen.globalAlpha = i === index ? 1 : i < index ? .6 : .22;
    notifBox(pen, 36 + i * (piece + gap), 292, piece, 12, 6, i === index && live ? '#f3c56b' : ink);
  });
  pen.globalAlpha = 1;

  const after = data.classes[index + 1];
  if (!after) {
    notifText(pen, 'Last class today', 36, 350, 29, ink, NOTIF_W - 72, { weight: 600 });
  } else {
    const then = after.start === null ? after.label : notifClockParts(after.start).join(' ');
    const width = notifText(pen, `Then ${then}`, 36, 350, 29, ink, 280, { weight: 600 });
    notifTextRight(pen, `${after.subject}, ${after.class}`, NOTIF_W - 36, 350, 29, ink, NOTIF_W - 96 - width);
  }
  return canvas;
}

// The whole day as a list, with what is done, on now and next
function notifListCard(data, state) {
  const { canvas, pen } = notifCanvas('#ffffff');
  const all = data.classes;
  // Five rows stay readable; a longer day shows four around the present one
  const size = all.length > 5 ? 4 : all.length;
  const start = Math.max(0, Math.min(state.index - 1, all.length - size));
  const shown = all.slice(start, start + size);
  const height = Math.min(90, (NOTIF_H - (all.length > size ? 60 : 12)) / size);
  const top = (NOTIF_H - (all.length > size ? 48 : 0) - height * size) / 2;

  shown.forEach((c, i) => {
    const y = top + i * height, middle = y + height / 2;
    const done = state.over(c), now = state.running(c), next = !now && c === state.focus;
    if (now) notifBox(pen, 10, y + 2, NOTIF_W - 20, height - 4, 22, '#0b3b40');
    if (next) notifBox(pen, 10, y + 2, NOTIF_W - 20, height - 4, 22, '#fbe8bf');
    if (i && !now && !next) notifBox(pen, 28, y, NOTIF_W - 56, 2, 0, '#eef3f2');
    const ink = now ? '#ffffff' : done ? '#7d9194' : '#0f2a2e';
    const soft = now ? '#a9cdc6' : done ? '#8fa1a3' : '#5f777b';
    if (c.start === null) {
      notifText(pen, c.label, 30, middle, 24, ink, 150);
    } else {
      const [time, half] = notifClockParts(c.start);
      const width = notifText(pen, time, 30, middle, 36, ink, 120);
      notifText(pen, half, 36 + width, middle + 4, 19, ink, 40);
    }
    const mark = done ? 'Done' : now ? 'Now' : next ? 'Next' : '';
    if (mark) notifTextRight(pen, mark, NOTIF_W - 30, middle, 25, now ? '#5fe0bd' : done ? '#12796f' : ink, 90);
    notifText(pen, c.subject, 200, middle - height * .17, Math.min(31, height * .4), ink, NOTIF_W - 330, { min: 22 });
    notifText(pen, c.class, 200, middle + height * .24, Math.min(23, height * .3), soft, NOTIF_W - 330, { weight: 600 });
  });
  if (all.length > size) {
    pen.textAlign = 'center';
    notifText(pen, `+${all.length - size} more classes`, NOTIF_W / 2, NOTIF_H - 24, 25, '#12796f', 700);
  }
  return canvas;
}

// A slot's written time, such as "9.45 AM - 10.30 AM", as minutes of the day
function _parseSlotTimeRange(timeStr) {
  if (!timeStr) return null;
  const parts = String(timeStr).split(/[-–—to]/i).map(p => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  const meridiems = String(timeStr).match(/(am|pm)/gi) || [];
  const defaultMeridiem = meridiems[meridiems.length - 1] ? meridiems[meridiems.length - 1].toLowerCase() : null;

  function parsePart(partStr, fallbackMeridiem) {
    if (!partStr) return null;
    let m = fallbackMeridiem;
    const directM = partStr.match(/(am|pm)/i);
    if (directM) m = directM[1].toLowerCase();

    const timeMatch = partStr.match(/(\d{1,2})[:.](\d{2})/);
    let h = 0, min = 0;
    if (timeMatch) {
      h = parseInt(timeMatch[1], 10);
      min = parseInt(timeMatch[2], 10);
    } else {
      const singleH = partStr.match(/(\d{1,2})/);
      if (!singleH) return null;
      h = parseInt(singleH[1], 10);
      min = 0;
    }
    if (m === 'pm' && h < 12) h += 12;
    if (m === 'am' && h === 12) h = 0;
    if (isNaN(h) || isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  }

  let startMin = parsePart(parts[0], meridiems.length > 1 ? meridiems[0].toLowerCase() : defaultMeridiem);
  if (startMin === null) return null;

  let endMin = null;
  if (parts.length > 1) {
    endMin = parsePart(parts[1], defaultMeridiem);
  }
  // "11:30 - 12:15 PM" starts in the morning
  if (endMin !== null && endMin <= startMin && startMin >= 720 && meridiems.length === 1 && !/(am|pm)/i.test(parts[0])) startMin -= 720;
  if (endMin === null || endMin <= startMin) {
    endMin = startMin + 50; // default period 50 mins
  }

  return { startMin, endMin };
}

// A picture that cannot be drawn must never stop the reminder itself
async function notifPicture(draw, data, state) {
  if (!notifShowsPictures()) return undefined;
  try {
    return await notifUrl(draw(data, state));
  } catch (error) {
    console.debug('[Notification card]', error);
    return undefined;
  }
}

// The day's notification as it should look at this moment, or null when no class is left.
// `view` is "card" or "list".
async function notifSchedule(data, view, now = new Date()) {
  const state = notifState(data, now);
  if (!state) return null;
  const count = state.left.length;
  const title = `${data.day}: ${count} ${count === 1 ? 'class' : 'classes'}${count === data.classes.length ? '' : ' left'}`;
  const image = await notifPicture(view === 'list' ? notifListCard : notifDayCard, data, state);
  return {
    title,
    options: {
      body: image ? '' : state.left.map(c => `${c.label} : ${c.subject} [${c.class}]`).join('\n'),
      image,
      data: { ...data, view, shown: `${state.index}-${state.live}-${count}` },
      actions: [
        image ? (view === 'list' ? { action: 'card', title: 'Back' } : { action: 'list', title: 'View all' }) : null,
        { action: 'ok', title: 'OK' }
      ].filter(Boolean)
    }
  };
}

// Draws the notification again in place, without a sound. It is removed when the day is over.
async function notifRefresh(registration, notification, view) {
  const next = await notifSchedule(notification.data, view);
  if (!next) return notification.close();
  return registration.showNotification(next.title, {
    ...next.options,
    tag: notification.tag,
    icon: '/icons/book-modern.svg',
    badge: '/icons/book-modern.svg',
    renotify: false,
    silent: true
  });
}

// The server reads the day the same way
if (typeof module !== 'undefined') module.exports = { _parseSlotTimeRange, notifState, notifToday };
