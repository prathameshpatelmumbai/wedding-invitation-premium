// All positions use the 904 × 1600 coordinates of the engagement illustration.
function createEngagementRing(layer, getAudioContext) {
  const art = layer.querySelector('img');
  const stage = document.createElement('canvas');
  stage.width = 904;
  stage.height = 1600;
  stage.className = 't4-ring-animation';
  stage.hidden = true;
  layer.append(stage);
  const ctx = stage.getContext('2d');
  const duration = 4650;
  const impacts = [1050, 2050, 2960, 3610, 4080];
  const landingTime = impacts[impacts.length - 1];
  let soundtrack;

  function scheduleSounds() {
    const audio = getAudioContext();
    if (!audio || audio.state !== 'running') return;
    const origin = audio.currentTime;
    const volume = audio.createGain();
    volume.connect(audio.destination);
    const tones = [];

    function bell(offset, frequency, level, length) {
      const when = origin + offset / 1000;
      const osc = audio.createOscillator();
      const envelope = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, when);
      envelope.gain.linearRampToValueAtTime(level, when + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, when + length - 0.008);
      envelope.gain.linearRampToValueAtTime(0, when + length);
      osc.connect(envelope);
      envelope.connect(volume);
      osc.start(when);
      osc.stop(when + length);
      tones.push(osc);
    }

    // A short, slightly inharmonic overtone gives each impact a glassy edge.
    [1175, 1397, 1319, 1568].forEach((pitch, i) => {
      bell(impacts[i], pitch, 0.036, 0.27);
      bell(impacts[i], pitch * 2.42, 0.009, 0.12);
    });
    // The last shimmer rises through three notes and fades before the final frame.
    bell(landingTime, 1046.5, 0.038, 0.54);
    bell(landingTime + 75, 1568, 0.029, 0.46);
    bell(landingTime + 150, 2093, 0.021, 0.39);
    return { audio, origin, volume, tones };
  }

  let start;
  let played = false;
  let sprite, backdrop, heading, contact;

  function prepare() {
    // Lift the original gold band and diamond, cutting out the open centre.
    sprite = document.createElement('canvas');
    sprite.width = 132;
    sprite.height = 100;
    const brush = sprite.getContext('2d');
    brush.translate(-426, -1183);
    const contour = new Path2D(
      'M432 1214 Q436 1199 473 1203 L475 1194 Q470 1186 480 1189 L488 1187 L504 1191 Q512 1187 510 1198 L514 1204 L508 1213 Q543 1227 551 1248 Q556 1277 518 1276 Q484 1276 453 1252 Q426 1233 432 1214 Z ' +
      'M444 1217 Q449 1208 474 1214 L478 1220 L489 1224 L502 1220 Q528 1231 538 1247 Q547 1264 518 1262 Q483 1260 454 1238 Q443 1227 444 1217 Z'
    );
    brush.clip(contour, 'evenodd');
    brush.drawImage(art, 0, 0);

    // Rebuild the area behind the moving band using the neighbouring paper,
    // tray and the unobstructed left half of the stationary wedding ring.
    backdrop = document.createElement('canvas');
    backdrop.width = 144;
    backdrop.height = 106;
    const base = backdrop.getContext('2d');
    base.translate(-420, -1180);
    base.drawImage(art, 420, 1074, 144, 106, 420, 1180, 144, 106);
    base.drawImage(art, 550, 1259, 14, 27, 420, 1259, 144, 27);
    base.save();
    base.translate(836, 0);
    base.scale(-1, 1);
    base.drawImage(art, 358, 1218, 58, 65, 358, 1218, 58, 65);
    base.restore();
    // Feather the edges into the original illustration.
    base.globalCompositeOperation = 'destination-in';
    const mask = base.createLinearGradient(420, 0, 564, 0);
    mask.addColorStop(0, 'transparent');
    mask.addColorStop(0.07, '#fff');
    mask.addColorStop(0.93, '#fff');
    mask.addColorStop(1, 'transparent');
    base.fillStyle = mask;
    base.fillRect(420, 1180, 144, 106);
    const vertical = base.createLinearGradient(0, 1180, 0, 1286);
    vertical.addColorStop(0, 'transparent');
    vertical.addColorStop(0.055, '#fff');
    vertical.addColorStop(0.94, '#fff');
    vertical.addColorStop(1, 'transparent');
    base.fillStyle = vertical;
    base.fillRect(420, 1180, 144, 106);
  }

  function pose(ms) {
    // Each flight is a parabola. The shrinking hops and quick compression
    // at contact give the band a cartoon weight without moving the text.
    const beats = [
      [0, 312, -75, -115, 0],
      [impacts[0], 455, contact, 12, 0],
      [impacts[1], 792, contact + 211, 197, 292],
      [impacts[2], 492, 1190, 344, 64],
      [impacts[3], 536, 1196, 376, 118],
      [landingTime, 492, 1233, 355, 49],
      [duration, 492, 1233, 360, 11]
    ];
    const index = beats.findIndex(beat => beat[0] > ms);
    const [from, x0, y0, a0] = beats[index - 1];
    const [to, x1, y1, a1, rise] = beats[index];
    const t = (ms - from) / (to - from);
    const impact = index === 1 ? 0 : Math.max(0, 1 - (ms - from) / 125);
    const squash = impact * (index < 4 ? 0.19 : 0.09);
    const sideBounce = index === 3 ? 1 - Math.pow(1 - t, 3) : t;
    const travel = index === 3 ? Math.pow(t, 3) : t;
    return {
      x: x0 + (x1 - x0) * travel,
      y: y0 + (y1 - y0) * sideBounce - 4 * rise * t * (1 - t),
      angle: (a0 + (a1 - a0) * t) * Math.PI / 180,
      squash
    };
  }

  // The diamond is 30 artwork pixels above the sprite's pivot. Draw in the
  // same transformed coordinates so the glint follows every spin and squash.
  function sparkle(elapsed) {
    const landing = elapsed >= landingTime;
    const hit = landing ? landingTime : impacts.find(t => elapsed >= t && elapsed < t + 280);
    if (hit === undefined) return;
    const progress = (elapsed - hit) / (landing ? duration - hit : 280);
    const intensity = Math.sin(Math.PI * progress);
    const radius = (landing ? 41 : 21) * intensity;
    ctx.save();
    ctx.translate(0, -30);
    ctx.globalAlpha = intensity;
    ctx.shadowColor = '#ffbd43';
    ctx.shadowBlur = landing ? 15 : 7;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#fffef5';
    ctx.rotate(progress * 0.46);
    const star = new Path2D();
    star.moveTo(0, -radius);
    star.quadraticCurveTo(0, 0, radius * 0.76, 0);
    star.quadraticCurveTo(0, 0, 0, radius);
    star.quadraticCurveTo(0, 0, -radius * 0.76, 0);
    star.quadraticCurveTo(0, 0, 0, -radius);
    star.closePath();
    ctx.fill(star);
    if (landing) {
      ctx.rotate(Math.PI / 4);
      ctx.scale(0.48, 0.48);
      ctx.fill(star);
    }
    ctx.restore();
  }

  function finish() {
    if (soundtrack) {
      const { audio, volume, tones } = soundtrack;
      const now = audio.currentTime;
      volume.gain.setValueAtTime(1, now);
      volume.gain.linearRampToValueAtTime(0, now + 0.01);
      for (const tone of tones) tone.stop(now + 0.01);
      soundtrack = undefined;
    }
    stage.hidden = true;
    if (heading) heading.style.translate = '';
    start = undefined;
  }

  return (now, scene, settled, reduced) => {
    if (!scene || reduced) {
      if (start !== undefined) finish();
      return;
    }
    if (start === undefined) {
      if (played || !settled || !art.naturalWidth) return;
      if (!sprite) prepare();
      heading = scene.querySelector('h2');
      const bounds = layer.getBoundingClientRect();
      const scale = Math.max(bounds.width / 904, bounds.height / 1600);
      const top = heading.getBoundingClientRect().top;
      contact = (top - bounds.top + (1600 * scale - bounds.height) / 2) / scale - 43;
      start = now;
      soundtrack = scheduleSounds();
      played = true;
      stage.hidden = false;
    }
    const elapsed = soundtrack ? (soundtrack.audio.currentTime - soundtrack.origin) * 1000 : now - start;
    if (elapsed >= duration) return finish();
    const { x, y, angle, squash } = pose(elapsed);
    const tap = Math.max(0, 1 - Math.abs(elapsed - impacts[0] - 60) / 110);
    heading.style.translate = '0 ' + (tap * 4) + 'px';
    ctx.clearRect(0, 0, 904, 1600);
    ctx.drawImage(backdrop, 420, 1180);
    ctx.save();
    ctx.translate(x, y);
    const sideImpact = Math.max(0, 1 - Math.abs(elapsed - impacts[1]) / 130);
    ctx.scale(1 + squash * 0.55 - sideImpact * 0.24, 1 - squash + sideImpact * 0.1);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(100, 45, 12, 0.3)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(sprite, -66, -50);
    sparkle(elapsed);
    ctx.restore();
  };
}
