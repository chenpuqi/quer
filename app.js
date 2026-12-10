const API_URL = 'https://v2.xxapi.cn/api/meinv';
const ACCESS_KEY = 'ab93415cf7678b182c52386abeff3cfd';
const $ = (id) => document.getElementById(id);
const video = $('video');
let autoplayNext = true;
let loadingVideo = false;
let loadGeneration = 0;

function showLoading(show) {
  $('loading').hidden = !show;
  $('nextButton').disabled = show;
}

async function loadNext() {
  if (loadingVideo) return;
  loadingVideo = true;
  const generation = ++loadGeneration;
  showLoading(true);
  $('errorState').hidden = true;
  $('centerPlay').hidden = true;
  video.pause();
  try {
    const response = await fetch(API_URL, {
      headers: { Authorization: `Bearer ${ACCESS_KEY}` },
      cache: 'no-store'
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (result.code !== 200 || !result.data) throw new Error(result.msg || '接口未返回视频');
    if (generation !== loadGeneration) return;
    video.src = result.data;
    video.load();
  } catch (error) {
    console.error('视频加载失败：', error);
    if (generation === loadGeneration) {
      showLoading(false);
      $('errorState').hidden = false;
    }
  } finally {
    loadingVideo = false;
  }
}

async function togglePlay() {
  if (!video.src || !$('errorState').hidden || !$('loading').hidden) return;
  if (video.paused) {
    try { await video.play(); } catch { $('centerPlay').hidden = false; }
  } else video.pause();
}

function updatePlaybackUI() {
  const playing = !video.paused && !video.ended;
  $('playText').textContent = playing ? '暂停' : '播放';
  $('playIcon').innerHTML = playing
    ? '<path d="M8 5v14M16 5v14"/>'
    : '<path d="m9 6 9 6-9 6V6Z"/>';
  $('centerPlay').hidden = playing || video.ended || !$('loading').hidden;
}

function updateMuteUI() {
  $('topMuteButton').setAttribute('aria-label', video.muted ? '开启声音' : '静音');
  $('topMuteButton').title = video.muted ? '开启声音' : '静音';
  $('topMuteButton').querySelector('.volume-off').hidden = !video.muted;
  $('topMuteButton').querySelector('.volume-on').hidden = video.muted;
}

function toggleMute() {
  video.muted = !video.muted;
  updateMuteUI();
  if (!video.muted && video.paused && video.src) video.play().catch(() => {});
}

function toggleAuto() {
  autoplayNext = !autoplayNext;
  $('autoButton').setAttribute('aria-pressed', String(autoplayNext));
  $('autoButton').querySelector('span').textContent = autoplayNext ? '连播已开' : '连播已关';
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if ($('player').requestFullscreen) await $('player').requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  } catch {}
}

$('nextButton').addEventListener('click', loadNext);
$('retryButton').addEventListener('click', loadNext);
$('playButton').addEventListener('click', togglePlay);
$('centerPlay').addEventListener('click', togglePlay);
$('topMuteButton').addEventListener('click', toggleMute);
$('autoButton').addEventListener('click', toggleAuto);
$('fullscreenButton').addEventListener('click', toggleFullscreen);
$('aboutButton').addEventListener('click', () => $('aboutDialog').showModal());
$('closeAbout').addEventListener('click', () => $('aboutDialog').close());
$('startWatching').addEventListener('click', () => $('aboutDialog').close());
$('aboutDialog').addEventListener('click', (event) => {
  if (event.target === $('aboutDialog')) $('aboutDialog').close();
});
video.addEventListener('loadedmetadata', () => {
  video.poster = '';
});
video.addEventListener('canplay', async () => {
  showLoading(false);
  $('errorState').hidden = true;
  try { await video.play(); } catch { updatePlaybackUI(); }
});
video.addEventListener('play', updatePlaybackUI);
video.addEventListener('pause', updatePlaybackUI);
video.addEventListener('ended', () => {
  updatePlaybackUI();
  if (autoplayNext) loadNext();
});
video.addEventListener('timeupdate', () => {
  $('progress').style.width = video.duration ? `${(video.currentTime / video.duration) * 100}%` : '0%';
});
video.addEventListener('error', () => {
  if (!video.src) return;
  showLoading(false);
  $('errorState').hidden = false;
});
document.addEventListener('keydown', (event) => {
  if ($('aboutDialog').open || /INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) return;
  if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
  if (event.key.toLowerCase() === 'n') loadNext();
  if (event.key.toLowerCase() === 'm') toggleMute();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !video.paused) video.pause();
});

video.muted = true;
updateMuteUI();
loadNext();
