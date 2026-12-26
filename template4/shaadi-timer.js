function setupShaadiTimer(getEvents, onToggle) {
  const dialog = document.getElementById('shaadi-timer');
  const button = document.getElementById('t4-live');
  const status = document.getElementById('live-status');
  const title = document.getElementById('live-title');
  const caption = document.getElementById('live-caption');
  const clock = dialog.querySelector('.live-clock');
  const digits = clock.querySelectorAll('strong');
  const next = dialog.querySelector('.live-next');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const dateFormat = new Intl.DateTimeFormat('mr-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long'
  });
  let schedule, timer, deadline, celebration;
  const celebrated = new Set();

  function toIST(date, time) {
    const value = String(time || '').replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966));
    const match = value.match(/(\d{1,2})[:.](\d{2})/);
    if (!match || !date) return NaN;
    let hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) return NaN;
    if (/दुपारी|संध्याकाळी|सायं|रात्री|pm/i.test(value) && hour < 12) hour += 12;
    if (/सकाळी|पहाटे|am/i.test(value) && hour === 12) hour = 0;
    return Date.parse(date + 'T' + String(hour).padStart(2, '0') + ':' + match[2] + ':00+05:30');
  }

  function getSchedule() {
    return getEvents().filter(event => event.enabled).map(event => {
      const start = toIST(event.date, event.time);
      let end = toIST(event.date, event.endTime);
      if (!Number.isFinite(end)) end = start + (event.kind === 'wedding' ? 4 : 2) * 3600000;
      else if (end <= start) end += 86400000;
      return { name: event.heading, time: event.time, start, end };
    }).filter(event => Number.isFinite(event.start)).sort((a,b) => a.start - b.start);
  }

  // Two faces roll around a shared axis. Reuse the current value on every tick
  // so a delayed frame or a reopened dialog never shows an outdated number.
  function setNumber(digit, value, roll) {
    const text = String(value).padStart(2, '0');
    if (digit.dataset.value === text) return;
    const previous = digit.dataset.value;
    digit.dataset.value = text;
    digit.setAttribute('aria-label', text);
    digit.classList.toggle('live-long-value', text.length > 2);
    const face = document.createElement('span');
    face.textContent = text;
    face.setAttribute('aria-hidden', 'true');
    digit.replaceChildren(face);
    if (!roll || !previous || motion.matches || !face.animate) return;

    const outgoing = face.cloneNode();
    outgoing.textContent = previous;
    digit.append(outgoing);
    const options = { duration: 510, easing: 'cubic-bezier(.22,.72,.28,1)' };
    const rotate = angle => 'rotateX(' + angle + 'deg)';
    face.animate([
      { transform: rotate(90), opacity: 0 },
      { transform: rotate(0), opacity: 1 }
    ], options);
    const exit = outgoing.animate([
      { transform: rotate(0), opacity: 1 },
      { transform: rotate(-90), opacity: 0 }
    ], options);
    exit.onfinish = () => outgoing.remove();
  }

  function update() {
    const now = Date.now();
    if (deadline && now >= deadline && !celebrated.has(deadline)) {
      celebrated.add(deadline);
      digits.forEach(digit => setNumber(digit, 0, true));
      celebration?.();
      if (!motion.matches) celebration = celebrateShaadi();
      timer = setTimeout(update, 950);
      return;
    }
    const current = schedule.find(event => event.start <= now && event.end > now);
    const upcoming = schedule.find(event => event.start > now);
    const event = current || upcoming;
    const target = current ? current.end : upcoming?.start;
    const roll = target === deadline && deadline !== undefined;
    if (!roll) {
      deadline = target;
      status.textContent = current ? 'Happening Now' : upcoming ? 'Coming Up' : 'Shaadi Timer';
      title.textContent = event?.name || (schedule.length ? 'शुभमंगल!' : 'वेळ उपलब्ध नाही');
      caption.textContent = current ? 'सोहळा संपण्यास उर्वरित वेळ' : upcoming ? 'सोहळा सुरू होण्यास उर्वरित वेळ' :
        schedule.length ? 'सर्व सोहळे संपन्न झाले. मनःपूर्वक धन्यवाद!' : 'सोहळ्याची तारीख आणि वेळ तपासा.';
      clock.hidden = !event;
      next.hidden = !upcoming;
      if (upcoming) {
        next.querySelector('p').textContent = current ? 'पुढील सोहळा' : 'सोहळ्याची वेळ';
        next.querySelector('h3').textContent = current ? upcoming.name : '';
        next.querySelector('time').textContent = dateFormat.format(upcoming.start) + ' · ' + upcoming.time + ' · IST';
      }
    }
    if (!event) return;
    const seconds = Math.ceil((target - now) / 1000);
    const days = Math.floor(seconds / 86400);
    document.getElementById('live-days').hidden = !days;
    [days, Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      .forEach((value, i) => setNumber(digits[i], value, roll));
    timer = setTimeout(update, Math.min(1000, (target - now) % 1000 || 1000));
  }

  button.addEventListener('click', () => {
    schedule = getSchedule();
    deadline = undefined;
    onToggle(true);
    dialog.showModal();
    update();
  });
  dialog.querySelector('.live-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    celebration?.();
    onToggle(false);
  });
}

function celebrateShaadi() {
  const canvas = document.getElementById('live-party');
  const ctx = canvas.getContext('2d');
  const w = canvas.width = window.innerWidth;
  const h = canvas.height = window.innerHeight;
  const colors = ['#ffdf79', '#ed416c', '#f7b3aa', '#fff7db', '#d48d22'];
  const sparks = [];
  const start = performance.now();
  let frame;
  canvas.hidden = false;
  for (let burst = 0; burst < 8; burst++) {
    const x = w * (burst % 2 ? 0.78 : 0.22);
    const y = h * (0.15 + Math.random() * 0.24);
    for (let i = 0; i < 46; i++) {
      const angle = i * Math.PI / 23;
      const speed = 45 + Math.random() * 135;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        delay: burst * 0.35, life: 1.1, color: colors[i % colors.length] });
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 55; i++) {
      sparks.push({ x: side < 0 ? 0 : w, y: h * 0.86, vx: -side * (70 + Math.random() * w * 0.6),
        vy: -h * (0.45 + Math.random() * 0.65), delay: Math.random() * 0.65, life: 2.6,
        color: colors[i % colors.length], icon: i < 3 ? '🎁' : i < 5 ? '🎉' : '' });
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  }
  function draw(now) {
    const elapsed = (now - start) / 1000;
    if (elapsed > 4) return stop();
    ctx.clearRect(0, 0, w, h);
    for (const spark of sparks) {
      const t = elapsed - spark.delay;
      if (t < 0 || t > spark.life) continue;
      const x = spark.x + spark.vx * t;
      const y = spark.y + spark.vy * t + 0.42 * h * t * t;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (spark.life - t) * 2);
      ctx.translate(x, y);
      ctx.rotate(spark.icon ? Math.sin(t * 6) * 0.4 : t * 5);
      ctx.fillStyle = spark.color;
      if (spark.icon) {
        ctx.font = '32px sans-serif';
        ctx.fillText(spark.icon, -16, 0);
      } else if (spark.life === 1.1) {
        ctx.rotate(Math.atan2(spark.vy + 0.84 * h * t, spark.vx) - t * 5);
        ctx.shadowColor = spark.color;
        ctx.shadowBlur = 5;
        ctx.fillRect(-10, -1.5, 12, 3);
      } else {
        ctx.fillRect(-2, -4, 4, 8);
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return stop;
}
