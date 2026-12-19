'use strict';

// All distances along the track are in CSS pixels. The two painted figures
// have independent local coordinate systems for their articulated parts.
function createSleigh(canvas) {
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const santa = new Image(), deer = new Image();
  santa.src = 'assets/images/santa.webp';
  deer.src = 'assets/images/reindeer.webp';
  const tau = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  function spline(a, b, c, d, u) {
    return b + .5 * u * (c - a + u * (2*a - 5*b + 4*c - d + u * (3*(b - c) + d - a)));
  }

  function dot(x, y, radius, color) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, radius, 0, tau);
    pen.fill();
  }

  function glow(x, y, radius) {
    const light = pen.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, '#ffffd9');
    light.addColorStop(.12, '#ffdc80db');
    light.addColorStop(.39, '#ffa22c50');
    light.addColorStop(1, '#ff670000');
    pen.fillStyle = light;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Rigid pieces overlap at the pivots. Keep the driver's seat and the lamp
  // on the chassis while his upper body follows the sleigh with a slight lag.
  const carriage = new Path2D('M0 200H346L460 379Q557 375 556 518L760 532L800 472L971 484L1040 464H1536V1024H0Z');
  const driver = new Path2D('M429 0H1536V410L1158 449L990 466L954 519L555 541Q525 396 450 416L402 338L305 277L295 185L437 159Z');
  const cap = new Path2D('M0 0H470L459 160L373 180L315 209H0Z');
  function sleigh(t, lean) {
    pen.save();
    pen.scale(156 / 1536, 156 / 1536);
    pen.translate(-768, -512);
    pen.save();
    pen.translate(790, 525);
    pen.rotate(lean);
    pen.translate(-790, -525);
    pen.save();
    pen.translate(445, 110);
    pen.rotate(.068 * Math.sin(5.1 * t) + .038 * Math.sin(8.6 * t - .5));
    pen.translate(-445, -110);
    pen.clip(cap);
    pen.drawImage(santa, 0, 0, 1536, 1024);
    pen.restore();
    pen.clip(driver);
    pen.drawImage(santa, 0, 0, 1536, 1024);
    pen.restore();
    pen.save();
    pen.clip(carriage);
    pen.drawImage(santa, 0, 0, 1536, 1024);
    pen.restore();
    glow(1324, 514, 178 + 12 * Math.sin(t * 6));
    pen.restore();
  }

  // Absolute joint directions from the vertical in radians. The wrist folds
  // back while the elbow reaches forward. The hock folds the other way.
  // A suspended gallop spends longer in extension than on the return stroke.
  const fore = [
    [ .60, 1.33, 1.24, 1.27], [ .39, 1.25, 1.19, 1.13],
    [-.24,  .89,  .64,  .53], [-.55,  .39, -.12, -.32],
    [-.67,  .24,-1.12,-1.58], [-.51,  .71,-1.66,-2.15],
    [-.11, 1.32,-1.09,-1.60], [ .22, 1.45,  .52,  .21],
  ];
  const hind = [
    [-.46,-1.55,-1.27,-1.48], [-.20,-1.52,-1.16,-1.31],
    [ .58,-1.31, -.87,-1.04], [1.08, -.76, -.23, -.49],
    [1.23, -.56,  .28,  .08], [1.20, -.54,  .44,  .27],
    [ .74,-1.02, -.10, -.33], [ .04,-1.43, -.88, -1.07],
  ];
  const lengths = [[153, 186, 154, 72], [136, 183, 153, 70]];
  const thigh = new Path2D('M-113-16 Q-99-98-9-91 Q85-90 106-24 Q99 52 59 119 Q49 178-28 187 Q-81 141-89 75Z');
  const upperArm = new Path2D('M-68 5 Q-34-81 60-33 Q89 21 59 78 L39 145 Q9 177-39 145 Q-74 94-68 5Z');
  const shank = new Path2D('M-49-7 Q-7-39 50-8 Q56 39 38 84 L24 180 Q12 216-25 193 L-29 128 Q-57 77-49-7Z');
  const cannon = new Path2D('M-26-2 Q0-30 28-6 C33 15 17 45 17 102 L25 148 Q8 179-24 159 L-19 114 Q-16 62-26 36Z');
  const hoof = new Path2D('M-21 0 Q4-25 26-5 L24 23 Q34 53 58 68 Q54 83-14 77 L-28 59Z');
  const sock = new Path2D('M-22 2 Q2-25 25-7 L28 29 L10 20 L2 32 L-3 22 L-26 48Z');
  const parts = [[thigh, shank, cannon, hoof], [upperArm, shank, cannon, hoof]];

  // Cache each limb segment with the matching patch of the animal's coat.
  // Feathering the overlap lets the joint turn without a hard circular seam.
  const limbCache = [];
  const coatOrigins = [
    [[356,515], [352,571], [298,819], [302,979]],
    [[830,566], [834,586], [821,819], [823,979]],
  ];
  function limb(index, i, far) {
    const key = index * 8 + Number(far) * 4 + i;
    if (limbCache[key]) return limbCache[key];
    const [x,y] = coatOrigins[index][i];
    const tile = document.createElement('canvas');
    tile.width = 124;
    tile.height = 162;
    const ctx = tile.getContext('2d');
    ctx.setTransform(.5, 0, 0, .5, 62, 54);
    ctx.clip(parts[index][i]);
    ctx.fillStyle = i < 2 ? '#523629' : '#302528';
    ctx.fillRect(-124,-108,248,324);
    ctx.drawImage(deer, -x, -y, 1455, 1081);
    if (i === 3) {
      ctx.fillStyle = '#d2ae80';
      ctx.fill(sock);
    }
    if (far) {
      ctx.fillStyle = '#17193280';
      ctx.fillRect(-124,-108,248,324);
    } else {
      const blend = ctx.createLinearGradient(0, i ? -25 : -55, 0, i ? 12 : 67);
      blend.addColorStop(0, '#0000');
      blend.addColorStop(1, '#000');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = blend;
      ctx.fillRect(-124,-108,248,324);
    }
    limbCache[key] = tile;
    return tile;
  }

  function leg(front, far, phase) {
    const cycle = front ? fore : hind;
    const step = ((phase / tau + (far ? .135 : 0)) % 1) * cycle.length;
    const k = Math.floor(step);
    const a = cycle[(k + 7) % 8], b = cycle[k], c = cycle[(k + 1) % 8], d = cycle[(k + 2) % 8];
    const index = front ? 1 : 0;
    let x = (front ? 830 : 356) - (far ? 38 : 0), y = front ? 566 : 515;
    for (let i = 0; i < 4; i++) {
      const angle = spline(a[i], b[i], c[i], d[i], step - k);
      pen.save();
      pen.translate(x, y);
      pen.rotate(-angle);
      pen.drawImage(limb(index, i, far), -124, -108, 248, 324);
      pen.restore();
      x += lengths[index][i] * Math.sin(angle);
      y += lengths[index][i] * Math.cos(angle);
    }
  }

  // Separate the shoulder and head from the stationary legs in the painting.
  const barrel = new Path2D('M0 318H942L1010 310L1080 375L1146 438L1290 520V800H934L875 649L823 631L750 681V748H439L390 638L295 627L240 603H0Z');
  const head = new Path2D('M630 0H1455V469H1106L1050 420L940 366L809 322H630Z');
  function reindeer(phase) {
    pen.scale(.076, .076);
    pen.translate(-705, -528);
    leg(false, true, phase);
    leg(true, true, phase);
    pen.save();
    pen.clip(barrel);
    pen.drawImage(deer, 0, 0, 1455, 1081);
    pen.restore();
    leg(false, false, phase);
    leg(true, false, phase);
    pen.save();
    pen.translate(1005, 385);
    pen.rotate(-.085 + .074 * Math.sin(phase - 1.15));
    pen.translate(-1005, -385);
    pen.clip(head);
    pen.drawImage(deer, 0, 0, 1455, 1081);
    pen.restore();
  }

  // Heights along each skyline, followed by the near edge of the upper fir.
  // The notch keeps the team behind the lit branches, including the tree topper.
  const views = {
    'village.webp': {
      heights: [.205, .179, .148, .13, .15, .185, .146, .222, .195, .219, .246],
      wide: true,
      width: .285, opening: .3,
      fir: [[.6,.38],[.626,.31],[.659,.271],[.638,.263],[.673,.222],[.658,.216],
        [.688,.188],[.68,.179],[.711,.15],[.71,.12],[.74,.12],[.741,.154],
        [.763,.176],[.758,.18],[.782,.214],[.771,.216],[.798,.264],[.79,.28],[.83,.39]],
    },
    'village-portrait.webp': {
      heights: [.402, .423, .428, .39, .353, .332, .328, .334, .353, .361, .341],
      width: .51, opening: .695, fromRight: true,
      fir: [[.27,.64],[.31,.555],[.38,.522],[.331,.518],[.406,.49],[.38,.488],
        [.439,.462],[.412,.458],[.486,.431],[.467,.43],[.542,.405],[.545,.386],
        [.585,.386],[.59,.406],[.637,.42],[.617,.424],[.678,.45],[.653,.451],
        [.726,.479],[.686,.48],[.759,.511],[.736,.52],[.855,.585]],
    },
    'village-tablet.webp': {
      heights: [.441, .429, .41, .392, .364, .38, .417, .405, .374, .348, .311],
      width: .39, opening: .234,
      fir: [[.39,.69],[.446,.565],[.513,.515],[.48,.515],[.537,.479],[.511,.474],
        [.566,.442],[.542,.438],[.583,.411],[.56,.406],[.604,.384],[.592,.378],
        [.618,.353],[.617,.334],[.64,.334],[.647,.362],[.672,.381],[.656,.383],
        [.701,.407],[.688,.414],[.731,.45],[.709,.453],[.751,.49],[.724,.498],[.813,.564]],
    },
  };

  let w, h, moon, route, view, mask, distance, group;
  let departure = null, trip = 0, duration, crossing = true, direction;
  let altitude = 0, visible = false;
  const sparks = Array.from({length: 33}, () => ({
    phase: Math.random(), scatter: rand(-16, 16), size: rand(.62, 2.25),
  }));

  function buildRoute() {
    // Sample a Catmull-Rom spline once per flight. Travel by arc length, so
    // the team doesn't accelerate on slopes or stretch apart near the moon.
    const ys = view.heights;
    route = [];
    distance = 0;
    for (let i = 0; i <= 180; i++) {
      const k = Math.min(9, Math.floor(i / 18));
      const u = i / 18 - k, s = i / 180;
      const a = ys[Math.max(0, k - 1)], b = ys[k], c = ys[k + 1], d = ys[Math.min(k + 2, 10)];
      // Pass below the wordmark on short landscape screens.
      const clearance = view.wide ? Math.max(0, 61 - .115 * h) * Math.exp(-(((s - .18) / .13) ** 2)) : 0;
      const y = h * spline(a, b, c, d, u) + clearance;
      // The portrait routes climb earlier to clear the near edge of the moon.
      const peak = moon.x / w - (view.wide ? 0 : .045);
      const offset = view.wide ? altitude : -1.73;
      const dy = (crossing ? 0 : moon.radius * offset) * Math.exp(-(((s - peak) / .17) ** 2));
      const point = {x: w * s, y: y + dy};
      if (i) distance += Math.hypot(point.x - route[i-1].x, point.y - route[i-1].y);
      point.s = distance;
      route.push(point);
    }
  }

  function pointAt(s) {
    let lo = 0, hi = route.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (route[mid].s < s) lo = mid;
      else hi = mid;
    }
    const a = route[lo], b = route[hi];
    const u = (s - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }

  function resize(name, width, height, disk) {
    w = width;
    h = height;
    moon = disk;
    const previousView = view;
    view = views[name] || views['village.webp'];
    const wide = view.wide;
    const band = h * (wide ? .39 : .58);
    const ratio = Math.min(2, Math.sqrt(2400000 / (w * band)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(band * ratio);
    canvas.style.height = band + 'px';
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.lineJoin = pen.lineCap = 'round';
    group = Math.min(w * view.width, h * .53);
    mask = new Path2D();
    mask.rect(0, 0, w, h);
    view.fir.forEach(([x, y], i) => i ? mask.lineTo(x * w, y * h) : mask.moveTo(x * w, y * h));
    mask.closePath();
    if (wide) {
      mask.moveTo(0, 0);
      for (const [x, y] of [[.18,0],[.168,.088],[.087,.085],[.113,.181],[.071,.162],
        [.1,.244],[.043,.225],[.054,.325],[0,.28]]) mask.lineTo(x*w,y*h);
      mask.closePath();
      // Keep the last part of the flight below the controls and behind the chimney.
      mask.moveTo(.847*w, .33*h);
      for (const [x, y] of [[.888,.249],[.888,.171],[.883,.168],[.886,.152],
        [.904,.143],[.907,.136],[.913,.138],[.915,.147],[.929,.154],[.929,.18],
        [.966,.106],[1,.149],[1,.34]]) mask.lineTo(x*w,y*h);
      mask.closePath();
    }
    if (view !== previousView) replay();
    else buildRoute();
  }

  function clear() {
    if (visible) pen.clearRect(0, 0, w, h);
    visible = false;
  }

  function actor(s, size, bob, pitch) {
    const p = pointAt(s);
    const a = pointAt(s - 44 * size), b = pointAt(s + 44 * size);
    p.y += size * bob;
    p.scale = size;
    p.angle = Math.atan2(b.y - a.y, b.x - a.x) * .63 + pitch * direction;
    p.anchor = (x, y) => {
      const dx = direction * size * x, dy = size * y;
      return [p.x + dx * Math.cos(p.angle) - dy * Math.sin(p.angle),
              p.y + dx * Math.sin(p.angle) + dy * Math.cos(p.angle)];
    };
    return p;
  }

  function trace(from, to, drop, size) {
    const [x, y] = from, [x2, y2] = to;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(.5 * (x + x2), .5 * (y + y2) + drop * size, x2, y2);
    pen.strokeStyle = '#70412d';
    pen.lineWidth = Math.max(.92, size * 2.1);
    pen.stroke();
    pen.strokeStyle = '#e0b36e';
    pen.lineWidth = Math.max(.46, size * .95);
    pen.stroke();
  }

  function draw(t) {
    // Hold the first crossing until both paintings load, even on a slow link.
    if (!santa.naturalWidth || !deer.naturalWidth) return;
    const span = distance + group * 1.44;
    if (departure === null) {
      direction = view.fromRight ? -1 : 1;
      duration = view.wide ? 15.6 : 16.8;
      // On narrow screens the village extends past the edge of the window.
      const crop = Math.max(0, -canvas.getBoundingClientRect().left / w);
      const opening = view.opening + direction * .62 * crop;
      const progress = (route[Math.round(opening * 180)].s + .72 * group) / span;
      departure = t - duration * (direction === 1 ? progress : 1 - progress);
    }
    if (t < departure) return;
    clear();
    const progress = (t - departure) / duration;
    if (progress >= 1) {
      trip++;
      direction *= -1;
      crossing = trip % 3 === 0 || trip % 3 === 2 && Math.random() < .38;
      altitude = trip % 2 === 0 ? 1.36 : -1.6;
      departure = t + rand(7, 12);
      duration = (view.wide ? 14.5 : 12.2) + rand(-.6, 1.9);
      buildRoute();
      return;
    }
    visible = true;
    const along = (direction > 0 ? progress : 1 - progress) * span - .72 * group;
    const depth = crossing ? 1 : .8;
    const size = depth * group / 506 * (.81 + .19 * Math.sin(progress * Math.PI));
    const back = along - direction * size * 177;
    const coach = actor(back, size, 3.2 * Math.sin(t * 3.12) + 1, .023 * Math.sin(t * 3.12 - .5));
    const team = [-23, 90, 203].map((offset, i) => {
      const phase = tau * (t * 1.04 + i * .185 + .06 * Math.sin(t * 1.57 + i));
      const stag = actor(along + offset * direction * size, size * [1, .94, 1.03][i],
        -5.5 * Math.cos(phase) - 2 * i, .066 * Math.sin(phase - 1.4) - .035);
      stag.phase = phase;
      return stag;
    });

    pen.save();
    pen.clip(mask, 'evenodd');
    // The lower traces carry the load. The lighter reins run from the gloves
    // and follow the collar as each animal rises or tucks.
    const lean = .027 * Math.sin(t * 3.12 - 1.2) + .012 * Math.sin(t * 6.4);
    const glove = coach.anchor(38 + 16 * lean, -14 + 36 * lean);
    trace(glove, team[0].anchor(17, -8), 13 + 3 * Math.sin(t * 4.7), size);
    for (const p of [coach, ...team]) {
      pen.save();
      pen.translate(p.x, p.y);
      pen.rotate(p.angle);
      pen.scale(direction * p.scale, p.scale);
      if (p === coach) sleigh(t, lean);
      else reindeer(p.phase);
      pen.restore();
    }

    for (let i = 0; i < team.length; i++) {
      const from = i ? team[i - 1].anchor(18, 1) : coach.anchor(51, 5);
      const buckle = team[i].anchor(-3, 1);
      trace(from, buckle, 7 + 2 * Math.sin(t * 4.7 - i), size);
      dot(...buckle, 1.8 * size, '#f2c576');
    }

    // Cool, soft backlight intensifies gradually near the lunar disk.
    const {x, y, radius} = moon;
    const shade = pen.createRadialGradient(x, y, radius * .65, x, y, radius * 1.46);
    shade.addColorStop(0, 'rgba(10,20,43,.94)');
    shade.addColorStop(.4, 'rgba(15,24,48,.82)');
    shade.addColorStop(1, 'rgba(24,37,63,0)');
    pen.globalCompositeOperation = 'source-atop';
    pen.fillStyle = shade;
    pen.fillRect(x - 1.5 * radius, y - 1.5 * radius, 3 * radius, 3 * radius);
    pen.globalCompositeOperation = 'source-over';
    for (const spark of sparks) {
      const age = (t * .94 + spark.phase) % 1;
      const p = pointAt(back - direction * (68 * size + age * span / duration));
      pen.globalAlpha = (.63 + .35 * Math.cos(age * 12 + spark.scatter)) * (1 - age) ** 1.25;
      const sy = p.y + size * (41 + age * spark.scatter + 21 * age * age);
      const r = Math.max(.47, spark.size * size);
      if (spark.size > 1.75) glow(p.x, sy, 4 * r);
      dot(p.x, sy, r, '#ffdc8a');
    }
    pen.restore();
  }

  function replay() {
    trip = 0;
    crossing = true;
    departure = null;
    buildRoute();
  }

  return { resize, draw, clear, replay };
}
