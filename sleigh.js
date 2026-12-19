'use strict';

// A side-view rig, measured in local drawing units. Each animal follows its
// own tangent to the flight path. Arc-length spacing keeps the traces taut.
function createSleigh(canvas) {
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const paths = new Map();
  const tau = Math.PI * 2;
  const night = '#201a2a', gold = '#ffd486', white = '#fff5d7';
  const rand = (a, b) => a + Math.random() * (b - a);

  function spline(a, b, c, d, u) {
    return b + .5 * u * (c - a + u * (2*a - 5*b + 4*c - d + u * (3*(b - c) - a + d)));
  }

  function shape(d, fill, stroke, weight = 1) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) {
      pen.fillStyle = fill;
      pen.fill(path);
    }
    if (stroke) {
      pen.lineWidth = weight;
      pen.strokeStyle = stroke;
      pen.stroke(path);
    }
  }

  function dot(x, y, radius, color) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, radius, 0, tau);
    pen.fill();
  }

  function line(x, y, endX, endY, width, color) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(endX, endY);
    pen.stroke();
  }

  function pose(x, y, angle, paint) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    paint();
    pen.restore();
  }

  // Joint angles through reach, support, push and tuck.
  const fore = [
    [1.07, 1.30, 1.25], [.66, .99, 1.03], [.22, .28, .31], [-.54, -.42, -.39],
    [-.92, -1.1, -1.07], [-.32, -1.71, -1.65], [.57, -1.64, -1.87], [1.20, -.39, -1.04],
  ];
  const hind = [
    [-.82, -1.39, -1.34], [.04, -1.43, -.94], [.96, -.93, .36], [1.32, -.13, .95],
    [.87, -.31, .53], [.31, -.74, -.18], [-.35, -1.08, -.93], [-.86, -1.43, -1.36],
  ];

  function leg(front, far, phase) {
    const cycle = front ? fore : hind;
    const step = ((phase / tau + (far ? .17 : 0)) % 1) * cycle.length;
    const key = Math.floor(step);
    const prev = cycle[(key + cycle.length - 1) % cycle.length];
    const next = cycle[(key + 1) % cycle.length], end = cycle[(key + 2) % cycle.length];
    const lengths = front ? [12, 12, 5] : [10, 10, 12];
    const coat = far ? '#442333' : '#915038';
    const shin = far ? '#372434' : '#67342b';
    let x = front ? 13 : -16, y = 1;
    for (let i = 0; i < 3; i++) {
      const theta = spline(prev[i], cycle[key][i], next[i], end[i], step - key);
      const x2 = x + lengths[i] * Math.sin(theta);
      const y2 = y + lengths[i] * Math.cos(theta);
      const width = i === 0 ? (front ? 5.6 : 7.6) : i === 1 ? 3.8 : 2.8;
      line(x, y, x2, y2, width + 1.25, far ? '#c89562' : '#ffe2a0');
      line(x, y, x2, y2, width, i === 0 ? coat : shin);
      if (i === 2) line(x2, y2, x2 + Math.sin(theta) * 3.4, y2 + Math.cos(theta) * 3.4, 4, night);
      x = x2;
      y = y2;
    }
  }

  function reindeer(phase, lead) {
    leg(false, true, phase);
    leg(true, true, phase);
    pose(-21, -3, .19 * Math.sin(phase + .7), () => {
      shape('M0 4 Q-8 4-13-5 Q-5-4 1-2Z', white, '#e6b77b');
    });
    shape('M-23 4 C-30-10 -17-15 -5-11 Q7-9 14-13 L23-22 29-17 Q25-8 24-1 Q22 11 12 10 C2 9-3 4-12 10 Q-21 13-23 4Z',
      '#91462d', gold, 1.6);
    shape('M-23-4 Q-20-12-6-10 Q8-8 15-12 Q10-3-3-4 Q-16-7-23-4Z', '#cb7642');
    shape('M-22 2 Q-24 12-12 9 L8 5 Q14 14 21 5 Q12 10 3 3 Q-8 0-14 5Z', '#f2c694');
    leg(false, false, phase);
    leg(true, false, phase);
    pose(15, -7, .058 * Math.sin(phase - .7), () => {
      shape('M-9 3 Q1-6 5-15 L12-22 18-15 Q11-3 10 2 L6 0 6 6-4 2Z', '#a85c35');
      shape('M16-16 Q12-7 13-2 L10-3 9 4 6 1 3 6 Q6-2 9-13Z', white);
      shape('M11-19 Q0-22-2-32 L-3-41 M-1-31 Q-12-33-12-39 M3-25 Q-9-23-14-30 M-2-34 L4-38 M10-20 Q9-31 14-35 M10-28 L6-33',
        null, '#ffda94', 2.15);
      shape('M10-19 Q7-30-2-25 Q0-18 8-16 M10-18 Q16-26 20-20 L28-17 Q32-15 28-11 Q24-8 16-10 L11-8 5-13Z',
        '#a55833', gold, 1.35);
      shape('M19-11 Q26-9 29-14 L28-10 Q21-7 15-10Z', white);
      dot(17, -17, 1.95, night);
      dot(17.5, -17.5, .63, white);
      dot(29, -14.5, lead ? 3.15 : 2.1, lead ? '#ff5236' : night);
      if (lead) dot(30, -15, 1.22, '#ffdf96');
      shape('M-2-4 Q4 1 11 0', null, '#9a1023', 5.3);
      shape('M-1-6 Q7-1 11-2', null, gold, 1.5);
      dot(9, 2, 2.6, '#ffdb65');
    });
    shape('M-7-10 Q-12 0-5 6', null, '#391d23', 3.9);
    shape('M-7-10 Q-12 0-5 6', null, '#feae53', 1.45);
  }

  function sleigh(t) {
    shape('M-46 14 L-38 29 M-17 14 L-24 29 M16 14 L22 29 M44 10 L35 29', null, '#f3b364', 3.6);
    shape('M-63 27 Q-56 30-47 30 L35 30 C68 30 68 10 59 10 Q51 11 56 18', null, gold, 3.8);
    shape('M-53 3 Q-69-18-44-29 L-51-39-41-36-34-41-35-28 Q-15-28-13-5 L-26 8Z', '#ae2333', '#ffc777', 1.65);
    shape('M-50-34 L-35-29 M-47-29 L-33-33', null, gold, 2.5);
    shape('M-42-17 L-34-30-14-26-17-8Z', '#24614d', '#ffdc84', 1.7);
    shape('M-26-28 L-30-12 M-37-24 L-15-20', null, gold, 2.4);
    shape('M-27-20 L-9-22 1-6-23 2Z', '#c62829', gold, 1.6);
    // Santa rocks with the runners. The soft cap trails the motion.
    pose(0, -1, .032 * Math.sin(t * 4.4), () => {
      pen.scale(1.06, 1.12);
      shape('M-19 5 Q-23-14-9-25 Q9-32 23-8 L31 4Z', '#c8232c', '#ffb96e', 1.6);
      shape('M-18-3 L22-7 24-1-16 4Z', night);
      shape('M-13-27 Q-10-43 4-39 Q15-39 18-30 L22-29 20-25 Q14-22 7-23L-4-18Z', '#ffb47f', '#71343a', 1.35);
      shape('M-12-31 Q-24-25-12-21 Q-18-17-9-17 Q-7-8 7-13 Q12-8 21-18 Q25-24 20-28 Q17-29 12-25 Q4-26 1-31Z', white, '#f7d8b2', 1);
      dot(13, -32, 1.8, night);
      dot(19.5, -28.4, 2.4, '#f67654');
      shape('M-15-32 Q-20-36-26-35 C-17-47-4-55 8-48 Q13-45 14-37Z', '#e8322c', '#ffb27b', 1.5);
      shape('M-13-34 Q-2-40 14-37', null, white, 6.5);
      pose(-17, -43, .22 * Math.sin(t * 4.4), () => {
        shape('M4 0 Q-5 5-14 5 L-12 8 3 6Z', '#df3031');
        dot(-15, 7, 4.4, white);
      });
      shape('M-4-16 Q8-10 16-12 L29-17', null, '#9f1527', 10);
      shape('M-3-18 Q10-11 29-18', null, '#ef3c36', 6.8);
      shape('M24-20 L27-13', null, white, 4);
      dot(32, -19, 4.8, '#46202a');
      dot(33, -21, 2, '#df9956');
      shape('M2-26 Q6-24 12-27 Q18-28 23-24 L18-24 Q18-18 11-15 L12-18 Q5-14 1-21Z', white);
    });
    shape('M-64-16 C-39-26-40 1-9 1 H24 Q42 0 45-10 Q52-18 61-12 Q50-8 50 2 C48 14 34 19 15 19 H-23 Q-47 18-51-3 Q-53-13-64-16Z',
      '#b9212e', gold, 2.8);
    shape('M-51-8 Q-45 11-23 13 H21 Q40 11 45 5 Q34 18 14 17 H-26 Q-45 16-51-8Z', '#7d132d');
    shape('M-42 0 Q-29 11-10 8 M10 8 Q30 11 43 2', null, '#ffad40', 1.65);
    shape('M0 3 L2 8 9 9 3 11 0 16-3 11-9 9-2 8Z', gold);
  }

  // Heights along each skyline, followed by the near edge of the upper fir.
  // The notch keeps the team behind the lit branches, including the tree topper.
  const views = {
    'village.webp': {
      heights: [.205, .178, .145, .13, .158, .185, .146, .222, .195, .219, .246],
      wide: true,
      width: .2,
      fir: [[.6,.38],[.626,.31],[.659,.271],[.638,.263],[.673,.222],[.658,.216],
        [.688,.188],[.68,.179],[.711,.15],[.71,.12],[.74,.12],[.741,.154],
        [.763,.176],[.758,.18],[.782,.214],[.771,.216],[.798,.264],[.79,.28],[.83,.39]],
    },
    'village-portrait.webp': {
      heights: [.461, .449, .427, .4, .398, .427, .446, .422, .374, .338, .309],
      width: .41,
      fir: [[.27,.64],[.31,.555],[.38,.522],[.331,.518],[.406,.49],[.38,.488],
        [.439,.462],[.412,.458],[.486,.431],[.467,.43],[.542,.405],[.545,.386],
        [.585,.386],[.59,.406],[.637,.42],[.617,.424],[.678,.45],[.653,.451],
        [.726,.479],[.686,.48],[.759,.511],[.736,.52],[.855,.585]],
    },
    'village-tablet.webp': {
      heights: [.441, .429, .41, .392, .364, .38, .417, .405, .374, .348, .311],
      width: .302,
      fir: [[.39,.69],[.446,.565],[.513,.515],[.48,.515],[.537,.479],[.511,.474],
        [.566,.442],[.542,.438],[.583,.411],[.56,.406],[.604,.384],[.592,.378],
        [.618,.353],[.617,.334],[.64,.334],[.647,.362],[.672,.381],[.656,.383],
        [.701,.407],[.688,.414],[.731,.45],[.709,.453],[.751,.49],[.724,.498],[.813,.564]],
    },
  };

  let w, h, moon, route, view, mask, distance, group, ratio;
  let departure = .18, trip = 0, duration = 0, crossing = true, direction = 1;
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
      const y = h * spline(a, b, c, d, u);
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
    view = views[name] || views['village.webp'];
    const wide = view.wide;
    const band = h * (wide ? .39 : .58);
    ratio = Math.min(2, Math.sqrt(2400000 / (w * band)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(band * ratio);
    canvas.style.height = band + 'px';
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.lineJoin = pen.lineCap = 'round';
    group = Math.min(w * view.width, h * .365);
    if (!duration) duration = wide ? 12.4 : 10.6;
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
    buildRoute();
  }

  function clear() {
    if (visible) pen.clearRect(0, 0, w, h);
    visible = false;
  }

  function actor(s, size, bob, pitch) {
    const p = pointAt(s);
    const a = pointAt(s - 44 * size), b = pointAt(s + 44 * size);
    p.y += size * bob;
    p.angle = Math.atan2(b.y - a.y, b.x - a.x) * .75 + pitch * direction;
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
    pen.strokeStyle = '#efba6e';
    pen.lineWidth = Math.max(.57, size * 1.65);
    pen.stroke();
  }

  function draw(t) {
    if (t < departure) return;
    clear();
    const progress = (t - departure) / duration;
    if (progress >= 1) {
      trip++;
      direction *= -1;
      crossing = trip % 3 === 0 || trip % 3 === 2 && Math.random() < .38;
      altitude = trip % 2 === 0 ? 1.36 : -1.6;
      departure = t + rand(10, 17);
      duration = (view.wide ? 12 : 10) + rand(-.6, 1.9);
      buildRoute();
      return;
    }
    visible = true;
    const span = distance + group * 1.44;
    const along = (direction > 0 ? progress : 1 - progress) * span - .72 * group;
    const depth = crossing ? 1 : .78;
    const size = depth * group / 436 * (.82 + .18 * Math.sin(progress * Math.PI));
    const back = along - direction * size * 151;
    const coach = actor(back, size, 3 * Math.sin(t * 3.3) + 1, .036 * Math.sin(t * 3.5));
    const team = [-21, 73, 167].map((offset, i) => {
      const phase = tau * (t * 1.36 + i * .208 + .047 * Math.sin(t * 2.25 + i));
      const stag = actor(along + offset * direction * size, size, -3.9 * Math.cos(phase), .065 * Math.sin(phase));
      stag.phase = phase;
      return stag;
    });

    pen.save();
    pen.clip(mask, 'evenodd');
    for (let i = 0; i < team.length; i++) {
      const from = i ? team[i - 1].anchor(19, -7) : coach.anchor(34, -22);
      trace(from, team[i].anchor(19, -7), (i ? 12 : 22) + 3 * Math.sin(t * 5 + i), size);
    }

    for (const [i, p] of [coach, ...team].entries()) {
      pose(p.x, p.y, p.angle, () => {
        pen.scale(direction * size, size);
        if (!i) sleigh(t);
        else reindeer(p.phase, i === team.length);
      });
    }

    // Moonlight turns just the passing parts into silhouettes, without a tint
    // on the disk itself. Leave a narrow warm rim at the limb.
    const {x, y, radius} = moon;
    const shade = pen.createRadialGradient(x, y, radius * .67, x, y, radius * 1.42);
    shade.addColorStop(0, 'rgba(12,21,45,.95)');
    shade.addColorStop(.4, 'rgba(18,22,42,.85)');
    shade.addColorStop(1, 'rgba(23,26,47,0)');
    pen.globalCompositeOperation = 'source-atop';
    pen.fillStyle = shade;
    pen.fillRect(x - 1.5 * radius, y - 1.5 * radius, 3 * radius, 3 * radius);
    pen.globalCompositeOperation = 'source-over';
    for (const spark of sparks) {
      const age = (t * .94 + spark.phase) % 1;
      const p = pointAt(back - direction * (58 * size + age * span / duration));
      pen.globalAlpha = .85 * (1 - age) ** 1.35;
      dot(p.x, p.y + size * (25 + age * spark.scatter + 21 * age * age),
        Math.max(.47, spark.size * size), '#ffdc8a');
    }
    pen.restore();
  }
  // Start in view when someone explicitly asks to see the lights and sleigh.
  function replay(t) {
    trip = 0;
    crossing = true;
    direction = 1;
    duration = view.wide ? 12.4 : 10.6;
    departure = t - (view.wide ? 3.2 : 1.8);
    buildRoute();
  }

  return { resize, draw, clear, replay };
}
