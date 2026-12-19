'use strict';

// The illustration is stationary. Smoke, starlight and window light belong to the
// picture's coordinates, while the falling snow extends to the edge of the viewport.
function startWinterScene(savedSnow, onChange) {
  const button = document.getElementById('snow-switch');
  const snow = document.getElementById('snow').getContext('2d');
  const air = document.getElementById('air').getContext('2d');
  const picture = document.querySelector('.village');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!snow || !air) {
    button.hidden = true;
    return;
  }

  const tau = 2 * Math.PI;
  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = n => Math.max(0, Math.min(1, n));
  const scenes = {
    'village.webp': {
      // Tree center, top, foot, half-width. Roof eave x, y, ridge y.
      tree: [.723, .119, .807, .19], roof: [.82, .38, .098],
      chimney: [.906, .142, .091, .175], moon: [.495, .186],
      stars: [[.588, .10], [.847, .098], [.38, .124], [.21, .16]],
      lights: [[.971, .34, 1.1], [.972, .537, 1.25], [.874, .5, .77],
        [.501, .552, .63], [.467, .63, .39], [.543, .568, .48], [.429, .6, .34]],
      meteor: [.446, .006, -.227, .178],
    },
    'village-portrait.webp': {
      tree: [.56, .394, .704, .35], roof: [.707, .493, .377],
      chimney: [.842, .398, .19, .097], moon: [.192, .428],
      stars: [[.363, .4], [.746, .403], [.18, .336], [.765, .081]],
      lights: [[.947, .476, 1.26], [.946, .564, 1.45], [.797, .547, .85],
        [.187, .588, .7], [.084, .61, .48], [.257, .594, .51]],
      meteor: [.43, .307, -.34, .092],
    },
    'village-tablet.webp': {
      tree: [.626, .343, .722, .24], roof: [.765, .531, .436],
      chimney: [.89, .417, .132, .133], moon: [.271, .397],
      stars: [[.421, .376], [.774, .38], [.182, .165], [.822, .217]],
      lights: [[.921, .524, 1.19], [.92, .606, 1.34], [.821, .589, .73],
        [.115, .617, .5], [.243, .553, .72], [.2, .649, .48], [.337, .561, .47]],
      meteor: [.323, .216, -.288, .117],
    },
  };

  // Paint a small set of soft particles once. No per-flake gradients, shadows or filters.
  function texture(paint) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    paint(tile.getContext('2d'));
    return tile;
  }

  function spot(ctx, x, y, r, color, core = 0, opacity = 1) {
    const ink = ctx.createRadialGradient(x, y, r * core, x, y, r);
    ink.addColorStop(0, 'rgba(' + color + ',' + opacity + ')');
    ink.addColorStop(.48, 'rgba(' + color + ',' + opacity * .43 + ')');
    ink.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = ink;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function flakeSprites(color) {
    const shapes = [
      texture(ctx => spot(ctx, 32, 32, 31, color, .34)),
      ...[0, 1, 2].map(() => texture(ctx => {
        // A tight, irregular aggregate catches the light as it tumbles.
        spot(ctx, 32, 32, 19, color, .42);
        for (let i = 0; i < 7; i++) {
          const a = i * tau / 7;
          const r = rand(9, 17);
          spot(ctx, 32 + r * Math.cos(a), 32 + r * Math.sin(a), rand(7, 14), color, .24);
        }
      })),
      texture(ctx => spot(ctx, 32, 32, 32, color, .12)),
      texture(ctx => spot(ctx, 32, 32, 32, color, 0, .85)),
    ];
    // Pre-filter the small specks so they stay visible between screen pixels.
    return shapes.map((shape, index) => {
      const tile = document.createElement('canvas');
      const side = [4, 6, 6, 6, 14, 28][index];
      tile.width = tile.height = side + 2;
      const ctx = tile.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(shape, 1, 1, side, side);
      return tile;
    });
  }
  const ice = flakeSprites('234,246,255');
  const gold = flakeSprites('255,239,202');
  const windowLight = texture(ctx => spot(ctx, 32, 32, 32, '255,165,49'));
  const moonlight = texture(ctx => spot(ctx, 32, 32, 32, '159,199,255'));
  const vapor = texture(ctx => {
    for (let i = 0; i < 35; i++) {
      const a = rand(0, tau);
      const r = rand(0, 20);
      spot(ctx, 32 + r * Math.cos(a), 32 + r * Math.sin(a), rand(6, 12), '185,204,234', 0, .32);
    }
  });
  const sparkle = texture(ctx => {
    spot(ctx, 32, 32, 32, '221,232,255', 0, .29);
    ctx.translate(32, 32);
    ctx.scale(.083, 1);
    spot(ctx, 0, 0, 32, '255,252,232', .12);
    ctx.scale(12, .083);
    spot(ctx, 0, 0, 32, '255,252,232', .12);
  });

  let reduced = still.matches;
  let enabled = savedSnow && !reduced;
  let scene, box, width, height, scale, pixelRatio;
  let frame, previous, clock = 0, lastSky = -1;
  let nextMeteor = 2.3;
  const flakes = [];

  function makeFlake() {
    // Inverse distance determines both angular size and apparent velocity.
    const zoom = 1 / rand(.112, 1);
    const focus = zoom < 1.55 ? 0 : zoom < 3.6 ? 1 + Math.floor(rand(0, 3)) : zoom < 6.7 ? 4 : 5;
    const size = zoom * rand(1.61, 2.7) * [1.55, 1.43, 1.43, 1.43, 1.15, 1.66][focus];
    const floor = Math.min(1.06, .59 + .121 * zoom + rand(-.05, .05));
    return {
      x: Math.random(), y: Math.random() * floor, zoom, size, focus, floor,
      fall: rand(13, 25) * zoom,
      drift: 0, flutter: rand(.7, 2.1), phase: rand(0, tau), spin: rand(-2.8, 2.8),
      opacity: rand(.68, 1) * [.83, 1, 1, 1, .83, .43][focus],
    };
  }

  function fit(context, dpr, budget) {
    const { clientWidth: w, clientHeight: h } = context.canvas;
    const ratio = Math.min(dpr, Math.sqrt(budget / (w * h)));
    context.canvas.width = Math.round(w * ratio);
    context.canvas.height = Math.round(h * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ratio;
  }

  function size() {
    width = snow.canvas.clientWidth;
    height = snow.canvas.clientHeight;
    scale = Math.max(.71, Math.min(1.55, Math.min(width / 1040, height / 820)));
    pixelRatio = fit(snow, Math.min(devicePixelRatio, 2), 3000000);
    fit(air, 1, 1550000);
    scene = scenes[(picture.currentSrc || picture.src).split('/').pop()] || scenes['village.webp'];
    box = air.canvas.getBoundingClientRect();
    const count = Math.min(1250, Math.round(width * height / (1900 * scale ** 1.35)));
    while (flakes.length < count) flakes.push(makeFlake());
    flakes.length = count;
    lastSky = -1;
  }

  function meteor(t, w, h) {
    if (t < nextMeteor) return;
    const age = (t - nextMeteor) / 1.28;
    if (age > 1) {
      nextMeteor = t + rand(15, 31);
      return;
    }
    const [x, y, dx, dy] = scene.meteor;
    const headX = (x + dx * age) * w, headY = (y + dy * age) * h;
    const tail = Math.min(age, .38, (1 - age) * 1.6);
    const tailX = headX - dx * w * tail, tailY = headY - dy * h * tail;
    const streak = air.createLinearGradient(tailX, tailY, headX, headY);
    streak.addColorStop(0, '#c5e5ff00');
    streak.addColorStop(1, '#fffcee');
    air.globalAlpha = Math.sin(age * Math.PI) * .86;
    air.strokeStyle = streak;
    air.lineWidth = 1.4 * scale;
    air.beginPath();
    air.moveTo(tailX, tailY);
    air.lineTo(headX, headY);
    air.stroke();
    air.drawImage(sparkle, headX - 7, headY - 7, 14, 14);
  }

  function paintSky(t, wind) {
    const { width: w, height: h } = box;
    const unit = Math.min(w, h);
    air.clearRect(0, 0, w, h);
    air.globalCompositeOperation = 'lighter';
    const [mx, my] = scene.moon;
    const radius = unit * .18;
    air.globalAlpha = .12 + .052 * Math.sin(t * .61);
    air.drawImage(moonlight, mx * w - radius, my * h - radius, radius * 2, radius * 2);
    scene.stars.forEach(([x, y], i) => {
      const glint = Math.max(0, Math.sin(t * (1.32 + i * .23) + i * 7.6)) ** 5;
      const r = (i < 2 ? 24 : 12) * scale * (.65 + glint);
      air.globalAlpha = .12 + .79 * glint;
      air.drawImage(sparkle, x * w - r, y * h - r, r * 2, r * 2);
    });
    meteor(t, w, h);
    scene.lights.forEach(([x, y, size], i) => {
      const pulse = Math.sin(2.47 * t + i * 3.6) * .07 + Math.sin(4.7 * t + i) * .05;
      const r = unit * .071 * size;
      air.globalAlpha = .21 + .112 * Math.sin(t * 1.27 + i * 5) + pulse;
      air.drawImage(windowLight, x * w - r, y * h - r, 2 * r, 2 * r);
    });

    // Small overlapping puffs expand and disperse on their way out of the chimney.
    air.globalCompositeOperation = 'source-over';
    const [sx, sy, dx, dy] = scene.chimney;
    for (let i = 0; i < 30; i++) {
      const age = (t / 6.5 + i / 30) % 1;
      const bend = Math.sin(age * 13 - t * .85) * .15 + Math.sin(i * 21) * .09;
      const x = sx + dx * (age ** 1.42 + (bend + wind * .15) * age);
      const y = sy - dy * age;
      const r = unit * (.012 + age * .064);
      air.globalAlpha = Math.sin(age * Math.PI) ** .75 * .115;
      air.drawImage(vapor, x * w - r, y * h - r, 2 * r, 2 * r);
    }
    air.globalAlpha = 1;
  }

  function paintSnow(t, dt, wind) {
    const [trunk, tip, base, half] = scene.tree;
    const [eave, edge, ridge] = scene.roof;
    snow.setTransform(1, 0, 0, 1, 0, 0);
    snow.clearRect(0, 0, snow.canvas.width, snow.canvas.height);
    for (const f of flakes) {
      // Broad gusts carry adjacent flakes together. Smaller eddies and each
      // flake's drag and tumble keep their paths from becoming parallel.
      const flutter = f.phase + t * f.flutter;
      const eddy = Math.sin(f.x * 9 - t * .69 + f.y * 4.2);
      const sway = .36 * Math.sin(flutter) + .16 * Math.sin(flutter * 2.73 + f.phase);
      const target = f.fall * (wind + eddy * .28 + sway);
      f.drift += (target - f.drift) * Math.min(1, dt * (2.2 + f.flutter));
      const vy = f.fall * (1 + .12 * Math.cos(flutter * 1.4) - .095 * eddy);
      f.x += f.drift * dt * scale / width;
      f.y += vy * dt * scale / height;
      const margin = (f.size + 1) * scale;
      if (f.x * width < -margin) f.x += 1 + 2 * margin / width;
      if (f.x * width > width + margin) f.x -= 1 + 2 * margin / width;
      if (f.y > f.floor) {
        f.x = Math.random();
        f.y = -margin / height;
      }

      const px = f.x * width, py = f.y * height;
      const x = (px - box.left) / box.width, y = (py - box.top) / box.height;
      const branch = half * (.11 + .89 * clamp((y - tip) / (base - tip)));
      const toTree = Math.abs(x - trunk) - branch;
      const roof = edge - (edge - ridge) * clamp((x - eave) / (1 - eave));
      let visibility = clamp((f.floor - f.y) * 20);
      if (f.zoom < 1.95) {
        // Distant snow disappears behind the fir and the sloping roof.
        if (y > tip) visibility *= clamp((toTree + .012) * 43);
        if (x > eave) visibility *= clamp((roof - y) * 48);
      }
      if (visibility === 0) continue;
      const nearLights = (y > tip && y < base && toTree < .024) || (x > eave && y > edge && y < base);
      const sprite = (nearLights ? gold : ice)[f.focus];
      const angle = f.phase + f.spin * t;
      const roll = Math.abs(Math.sin(angle));
      const inFocus = f.focus > 0 && f.focus < 4;
      const diameter = f.size * scale;
      const a = inFocus ? angle : -Math.atan2(f.drift, vy);
      const c = Math.cos(a) * pixelRatio, s = Math.sin(a) * pixelRatio;
      const across = diameter * (inFocus ? .71 + .29 * roll : .93);
      const along = diameter + (inFocus ? 0 : .014 * vy * scale);
      snow.globalAlpha = visibility * f.opacity * (inFocus ? .72 + .28 * roll : 1);
      snow.setTransform(c, s, -s, c, px * pixelRatio, py * pixelRatio);
      snow.drawImage(sprite, -.5 * across, -.5 * along, across, along);
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - previous;
    if (delta < (enabled ? 15 : 42)) return;
    previous = now;
    const dt = Math.min(.075, delta / 1000);
    clock += dt;
    const gust = Math.max(0, Math.sin(clock * .49 - 1.2)) ** 4;
    const wind = .17 + .28 * Math.sin(clock * .32) + .16 * Math.sin(clock * .82) + .41 * gust;
    if (!reduced && clock - lastSky >= .04) {
      paintSky(clock, wind);
      lastSky = clock;
    }
    if (enabled) paintSnow(clock, dt, wind);
  }

  function sync() {
    cancelAnimationFrame(frame);
    button.setAttribute('aria-checked', enabled);
    button.title = enabled ? '关闭飘雪' : '开启飘雪';
    snow.setTransform(1, 0, 0, 1, 0, 0);
    snow.clearRect(0, 0, snow.canvas.width, snow.canvas.height);
    if (reduced) air.clearRect(0, 0, box.width, box.height);
    if (document.hidden || (!enabled && reduced)) return;
    previous = performance.now();
    lastSky = -1;
    frame = requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => {
    enabled = savedSnow = !enabled;
    onChange(enabled);
    sync();
  });
  still.addEventListener('change', event => {
    reduced = event.matches;
    enabled = !reduced && savedSnow;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  picture.addEventListener('load', size);
  window.addEventListener('resize', size);
  size();
  sync();
}
