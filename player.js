'use strict';

const tracks = [
  ['jingle-bells', 'Jingle Bells', '铃儿响叮当', 107, 120],
  ['we-wish-you', 'We Wish You a Merry Christmas', '祝你圣诞快乐', 80, 103],
  ['silent-night', 'Silent Night', '平安夜', 123, 84],
  ['deck-the-halls', 'Deck the Halls', '装饰大厅', 100, 129],
  ['snowfall-waltz', 'Snowfall Waltz', '落雪圆舞曲', 94, 91],
  ['joy-to-the-world', 'Joy to the World', '普世欢腾', 93, 101],
].map(([id, title, subtitle, duration, bpm], art) => ({
  id, title, subtitle, duration, bpm, art, src: 'assets/audio/' + id + '.mp3',
}));

const byId = id => document.getElementById(id);
const audio = byId('audio');
const playlist = byId('playlist');
const seek = byId('seek');
const play = byId('play');
const volume = byId('volume');
const repeat = byId('repeat');
const favorite = byId('favorite');
const shuffle = byId('shuffle');
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('noel.' + key)) ?? fallback; }
  catch { return fallback; }
}

function save(key, value) {
  try { localStorage.setItem('noel.' + key, JSON.stringify(value)); }
  catch { /* The player still works with storage disabled. */ }
}

let current = 0;
let likedOnly = false;
let randomOrder = false;
let loop = 0; // 0: stop at end, 1: repeat list, 2: repeat song
let noticeTimer;
const liked = new Set(read('liked', []));
const historyStack = [];
let upcoming = [];

function icon(button, name, label) {
  button.querySelector('use').setAttribute('href', '#i-' + name);
  button.title = label;
  button.setAttribute('aria-label', label);
}

function notify(message) {
  clearTimeout(noticeTimer);
  const box = byId(playlist.open ? 'playlist-notice' : 'notice');
  byId('notice').textContent = byId('playlist-notice').textContent = '';
  box.textContent = message;
  noticeTimer = setTimeout(() => { box.textContent = ''; }, 2400);
}

function time(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function fill(input) {
  input.style.setProperty('--progress', (input.value / input.max * 100) + '%');
}

function artwork(cover, track) {
  cover.classList.toggle('local', track.local === true);
  cover.style.backgroundPosition = track.local ? 'center' :
    (track.art % 3) * 50 + '% ' + Math.floor(track.art / 3) * 100 + '%';
}

function markHeart(button, track) {
  const active = liked.has(track.id);
  button.setAttribute('aria-pressed', active);
  button.title = active ? '取消喜欢' : '喜欢';
  button.setAttribute('aria-label', button.title + '《' + track.title + '》');
}

function toggleHeart(index) {
  const id = tracks[index].id;
  if (liked.has(id)) liked.delete(id);
  else liked.add(id);
  save('liked', tracks.filter(t => !t.local && liked.has(t.id)).map(t => t.id));
  markHeart(favorite, tracks[current]);
  if (playlist.open) {
    const row = byId('songs').querySelector('[data-index="' + index + '"]');
    if (likedOnly) {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      (next?.querySelector('.favorite') || byId('liked')).focus();
      byId('empty').hidden = liked.size > 0;
    } else {
      markHeart(row.querySelector('.favorite'), tracks[index]);
    }
    byId('like-count').textContent = liked.size;
  }
}

// The range also works with the keyboard. Use the track length until metadata is loaded.
function renderTime(seconds = audio.currentTime) {
  const length = Number.isFinite(audio.duration) ? audio.duration : tracks[current].duration;
  seek.max = length || 1;
  seek.disabled = !length;
  seek.value = seconds;
  byId('elapsed').textContent = time(seconds);
  byId('duration').textContent = length ? time(Math.round(length)) : '–:––';
  seek.setAttribute('aria-valuetext', time(seconds) + ' / ' + byId('duration').textContent);
  fill(seek);
}

function renderPlayback() {
  const playing = !audio.paused && !audio.ended;
  document.body.classList.toggle('playing', playing);
  icon(play, playing ? 'pause' : 'play', playing ? '暂停' : '播放');
  document.title = playing ? tracks[current].title + ' · Noël Music' : 'Noël Music · 圣诞音乐盒';
}

async function listen() {
  const index = current;
  try {
    await audio.play();
  } catch (error) {
    if (error.name === 'AbortError' || index !== current) return;
    renderPlayback();
    notify(error.name === 'NotAllowedError' ? '请点击播放按钮开始聆听' : '暂时无法播放这首音乐，请重试或换一首');
  }
}

function select(index, start = true) {
  current = index;
  const track = tracks[current];
  audio.src = track.src;
  document.body.style.setProperty('--beat', (60 / (track.bpm || 90)) + 's');
  byId('current-title').textContent = track.title;
  byId('current-title').title = track.title;
  byId('current-subtitle').textContent = track.subtitle;
  artwork(byId('cover'), track);
  markHeart(favorite, track);
  renderTime(0);
  if (playlist.open) renderList();
  if (start) listen();
}

function togglePlay() {
  if (audio.paused) {
    if (audio.error) audio.load();
    listen();
  } else audio.pause();
}

function resetShuffle() {
  historyStack.length = 0;
  upcoming = tracks.map((_, i) => i).filter(i => i !== current);
  for (let i = upcoming.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [upcoming[i], upcoming[j]] = [upcoming[j], upcoming[i]];
  }
}

function advance(direction, automatic = false) {
  if (automatic && loop === 2) {
    audio.currentTime = 0;
    listen();
    return;
  }
  if (randomOrder) {
    if (direction < 0 && historyStack.length) {
      upcoming.push(current);
      select(historyStack.pop());
      return;
    }
    if (!upcoming.length) {
      if (automatic && !loop) return;
      resetShuffle();
    }
    historyStack.push(current);
    select(upcoming.pop());
  } else {
    if (automatic && current === tracks.length - 1 && !loop) return;
    select((current + direction + tracks.length) % tracks.length);
  }
}

audio.addEventListener('play', renderPlayback);
audio.addEventListener('pause', renderPlayback);
audio.addEventListener('ended', () => advance(1, true));
audio.addEventListener('timeupdate', () => renderTime());
audio.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(audio.duration)) tracks[current].duration = Math.round(audio.duration);
  renderTime();
});
audio.addEventListener('error', () => {
  renderPlayback();
  notify('无法加载音频，请检查网络或更换曲目');
});
seek.addEventListener('input', () => {
  const seconds = Number(seek.value);
  audio.currentTime = seconds;
  renderTime(seconds);
});
play.addEventListener('click', togglePlay);
byId('prev').addEventListener('click', () => advance(-1));
byId('next').addEventListener('click', () => advance(1));
favorite.addEventListener('click', () => toggleHeart(current));
shuffle.addEventListener('click', () => {
  randomOrder = !randomOrder;
  resetShuffle();
  shuffle.setAttribute('aria-pressed', randomOrder);
  notify(randomOrder ? '随机播放已开启' : '已恢复顺序播放');
});
repeat.addEventListener('click', () => {
  loop = (loop + 1) % 3;
  const mode = ['循环已关闭', '列表循环', '单曲循环'][loop];
  icon(repeat, loop === 2 ? 'repeat-one' : 'repeat', mode + '，点击切换');
  repeat.classList.toggle('active', loop !== 0);
  notify(mode);
});

function renderVolume() {
  const silent = audio.muted || audio.volume === 0;
  icon(byId('mute'), silent ? 'muted' : 'volume', silent ? '取消静音' : '静音');
  volume.value = audio.muted ? 0 : Math.round(audio.volume * 100);
  volume.setAttribute('aria-valuetext', volume.value + '%');
  fill(volume);
}

audio.volume = Math.min(1, Math.max(0, read('volume', .72)));
renderVolume();
audio.addEventListener('volumechange', renderVolume);
volume.addEventListener('input', () => {
  audio.volume = Number(volume.value) / 100;
  audio.muted = false;
  save('volume', audio.volume);
  renderVolume();
});
byId('mute').addEventListener('click', () => {
  if (!audio.volume) {
    audio.volume = .72;
    audio.muted = false;
    save('volume', audio.volume);
  } else audio.muted = !audio.muted;
  renderVolume();
});

// The liked view is a filter. The full list remains the playback queue.
function renderList() {
  byId('count').textContent = tracks.length;
  byId('like-count').textContent = liked.size;
  byId('all').setAttribute('aria-pressed', !likedOnly);
  byId('liked').setAttribute('aria-pressed', likedOnly);
  byId('empty').hidden = !likedOnly || liked.size > 0;
  const list = byId('songs');
  list.replaceChildren();
  tracks.forEach((track, index) => {
    if (likedOnly && !liked.has(track.id)) return;
    const item = byId('row').content.cloneNode(true);
    const row = item.querySelector('li');
    const song = row.querySelector('.song');
    const heart = row.querySelector('.favorite');
    row.dataset.index = index;
    row.classList.toggle('current', index === current);
    song.setAttribute('aria-current', index === current);
    song.title = track.title;
    artwork(song.querySelector('.cover'), track);
    song.querySelector('.song-name').textContent = track.title;
    song.querySelector('.subtitle').textContent = track.subtitle;
    song.querySelector('.length').textContent = track.duration ? time(track.duration) : '';
    markHeart(heart, track);
    heart.addEventListener('click', () => toggleHeart(index));
    song.addEventListener('click', () => {
      playlist.close();
      if (index !== current) {
        select(index);
        resetShuffle();
      } else if (audio.paused) listen();
    });
    list.append(item);
  });
}

byId('queue').addEventListener('click', () => {
  renderList();
  playlist.showModal();
  byId('queue').setAttribute('aria-expanded', 'true');
  playlist.querySelector('.current')?.scrollIntoView({block: 'nearest'});
});
byId('close').addEventListener('click', () => playlist.close());
playlist.addEventListener('close', () => byId('queue').setAttribute('aria-expanded', 'false'));
playlist.addEventListener('click', e => {
  if (e.target === playlist) playlist.close();
});
for (const id of ['all', 'liked']) {
  byId(id).addEventListener('click', () => {
    likedOnly = id === 'liked';
    renderList();
  });
}

byId('add').addEventListener('click', () => byId('files').click());
byId('files').addEventListener('change', e => {
  const files = Array.from(e.target.files);
  e.target.value = '';
  const first = tracks.length;
  for (const file of files) {
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|flac|aac|ogg)$/i.test(file.name)) continue;
    // A blob URL refers to the user's selection in this tab. No file data leaves the device.
    const src = URL.createObjectURL(file);
    tracks.push({id: src, src, title: file.name.replace(/\.[^.]+$/, ''), subtitle: '本地音乐', local: true});
  }
  if (first === tracks.length) {
    if (files.length) notify('请选择音频文件');
    return;
  }
  playlist.close();
  likedOnly = false;
  select(first);
  resetShuffle();
});

// Handle these keys outside of controls that already use them.
document.addEventListener('keydown', event => {
  if (playlist.open || event.altKey || event.metaKey || event.ctrlKey || event.target.tagName === 'INPUT') return;
  if (event.code === 'Space' && !event.repeat && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    togglePlay();
  }
  if (event.code === 'ArrowRight' || event.code === 'ArrowLeft') {
    event.preventDefault();
    advance(event.code === 'ArrowRight' ? 1 : -1);
  }
});

const fullscreen = byId('fullscreen');
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { notify('当前窗口无法切换全屏'); }
});
document.addEventListener('fullscreenchange', () => {
  const active = Boolean(document.fullscreenElement);
  icon(fullscreen, active ? 'collapse' : 'expand', active ? '退出全屏' : '进入全屏');
});

select(0, false);

// Render in CSS coordinates so high-DPI phones only need a small number of flakes.
function winterSky() {
  const button = byId('snow-switch');
  const canvas = byId('snow');
  const context = canvas.getContext('2d');
  if (!context) {
    button.hidden = true;
    return;
  }
  let enabled = read('snow', !prefersStill.matches);
  let width, height, frame, previous;
  let flakes = [];

  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    flakes = Array.from({length: Math.min(210, Math.floor(width * height / 8500))}, () => {
      const depth = Math.random() ** 2;
      return {
        x: Math.random() * width, y: Math.random() * height, r: .65 + depth * 1.95,
        speed: 13 + 43 * depth, phase: Math.random() * Math.PI * 2, light: .28 + Math.random() * .46,
      };
    });
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - previous < 30) return;
    const dt = Math.min((now - previous) / 1000, .08);
    previous = now;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#fff';
    for (const flake of flakes) {
      flake.y += flake.speed * dt;
      flake.x += (Math.cos(now * .00085 + flake.phase) * 12 - 6) * dt;
      if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width; }
      if (flake.x < -4) flake.x = width + 4;
      context.globalAlpha = flake.light * (.84 + .16 * Math.cos(now * .0016 + flake.phase));
      context.beginPath();
      context.arc(flake.x, flake.y, flake.r, 0, 2 * Math.PI);
      context.fill();
    }
  }

  function sync() {
    cancelAnimationFrame(frame);
    button.setAttribute('aria-checked', enabled);
    context.clearRect(0, 0, width, height);
    if (enabled && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  button.addEventListener('click', () => {
    enabled = !enabled;
    save('snow', enabled);
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', size);
  size();
  sync();
}
winterSky();
