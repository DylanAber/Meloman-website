/* =============================================
   МЕЛОМАН+ — script.js
   ============================================= */

'use strict';

// ============================================================
// DATA
// ============================================================

const tracks = [
  { id: 1, name: 'Летний вечер',  artist: 'Кирюша',   genre: 'Поп',         icon: '🎤' },
  { id: 2, name: 'Крейзи',        artist: 'Данила',   genre: 'Рок',         icon: '🎸' },
  { id: 3, name: 'Лолла',         artist: 'Веник',    genre: 'Хип-Хоп',     icon: '🎧' },
  { id: 4, name: 'Баскетбол',     artist: 'Бананы',   genre: 'Джаз',        icon: '🎷' },
  { id: 5, name: 'Холод',         artist: 'Скриликс', genre: 'Электронная', icon: '🌐' },
  { id: 6, name: '4 сезона',      artist: 'Вивальди', genre: 'Классика',    icon: '🎻' },
];

// ============================================================
// STATE
// ============================================================

let currentFilter   = 'Все';
let currentSearch   = '';
let currentTrackIdx = -1;
let isPlaying       = false;
let progressInterval = null;
let fakeProgress    = 0;
let fakeDuration    = 210;

// ============================================================
// NAVIGATION
// ============================================================

/**
 * Show a page by its id suffix.
 * Works on index.html (SPA mode) or via URL hash on multi-page builds.
 */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => a.classList.remove('active'));

  const page = document.getElementById('page-' + id);
  if (page) page.classList.add('active');

  const navLink = document.getElementById('nav-' + id);
  if (navLink) navLink.classList.add('active');

  const mobileLink = document.getElementById('mnav-' + id);
  if (mobileLink) mobileLink.classList.add('active');

  // Close mobile menu on navigation
  closeMobileMenu();

  if (id === 'catalog') renderTracks();
}

/** Navigate to catalog with a pre-selected genre filter. */
function goToCatalog(genre) {
  currentFilter = genre;
  showPage('catalog');
  document.querySelectorAll('.filter-pill').forEach(p => {
    p.classList.toggle('active', p.textContent.trim() === genre);
  });
  renderTracks();
}

// ============================================================
// MOBILE MENU
// ============================================================

function toggleMobileMenu() {
  const menu   = document.getElementById('mobile-menu');
  const burger = document.getElementById('burger-btn');
  if (!menu || !burger) return;
  const isOpen = menu.classList.toggle('open');
  burger.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', isOpen);
}

function closeMobileMenu() {
  const menu   = document.getElementById('mobile-menu');
  const burger = document.getElementById('burger-btn');
  if (!menu || !burger) return;
  menu.classList.remove('open');
  burger.classList.remove('open');
  burger.setAttribute('aria-expanded', false);
}

// ============================================================
// CATALOG — FILTER & SEARCH
// ============================================================

/** Set the active genre filter. */
function setFilter(genre, el) {
  currentFilter = genre;
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  renderTracks();
}

/** Called on every keystroke in the search box. */
function filterTracks() {
  const input = document.getElementById('search-input');
  if (input) currentSearch = input.value.toLowerCase();
  renderTracks();
}

/** Build and inject track cards into the grid. */
function renderTracks() {
  const grid = document.getElementById('tracks-grid');
  if (!grid) return;

  const filtered = tracks.filter(t => {
    const matchGenre  = currentFilter === 'Все' || t.genre === currentFilter;
    const matchSearch = t.name.toLowerCase().includes(currentSearch)
                     || t.artist.toLowerCase().includes(currentSearch);
    return matchGenre && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="no-results">Ничего не найдено</p>';
    return;
  }

  grid.innerHTML = filtered.map(t => {
    const idx      = tracks.indexOf(t);
    const playing  = currentTrackIdx !== -1 && tracks[currentTrackIdx]?.id === t.id;
    return `
      <div class="track-card${playing ? ' playing' : ''}"
           role="button"
           tabindex="0"
           aria-label="Воспроизвести: ${t.name} — ${t.artist}"
           onclick="playTrack(${idx})"
           onkeydown="if(event.key==='Enter') playTrack(${idx})">
        <span class="track-icon" aria-hidden="true">${t.icon}</span>
        <div class="track-name">${t.name}</div>
        <div class="track-artist">${t.artist}</div>
        <div class="track-genre">${t.genre}</div>
      </div>`;
  }).join('');
}

// ============================================================
// PLAYER
// ============================================================

/** Start playing a track by its index in the tracks array. */
function playTrack(idx) {
  if (idx < 0 || idx >= tracks.length) return;

  currentTrackIdx = idx;
  const t = tracks[idx];

  document.getElementById('player-track-name').textContent = t.name;
  document.getElementById('player-artist').textContent     = t.artist;
  document.getElementById('player').classList.add('visible');

  fakeProgress  = 0;
  fakeDuration  = 180 + Math.floor(Math.random() * 60);
  document.getElementById('time-total').textContent = formatTime(fakeDuration);

  isPlaying = true;
  document.getElementById('play-btn').textContent = '⏸';

  startProgress();
  renderTracks();
}

/** Toggle play / pause. */
function togglePlay() {
  if (currentTrackIdx === -1) return;
  isPlaying = !isPlaying;
  document.getElementById('play-btn').textContent = isPlaying ? '⏸' : '▶';
  if (isPlaying) startProgress(); else stopProgress();
}

/** Begin the fake progress ticker. */
function startProgress() {
  stopProgress();
  progressInterval = setInterval(() => {
    if (fakeProgress < fakeDuration) {
      fakeProgress++;
      updateProgress();
    } else {
      nextTrack();
    }
  }, 1000);
}

/** Clear the progress ticker. */
function stopProgress() {
  if (progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
}

/** Refresh the progress bar and time counter. */
function updateProgress() {
  const pct = (fakeProgress / fakeDuration) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('time-current').textContent  = formatTime(fakeProgress);
}

/** Seek to a position by clicking on the progress bar. */
function seekTo(e) {
  const bar  = document.getElementById('progress-bar');
  const rect = bar.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  fakeProgress = Math.floor(ratio * fakeDuration);
  updateProgress();
}

/** Skip to the previous track. */
function prevTrack() {
  const idx = currentTrackIdx > 0 ? currentTrackIdx - 1 : tracks.length - 1;
  playTrack(idx);
}

/** Skip to the next track. */
function nextTrack() {
  const idx = currentTrackIdx < tracks.length - 1 ? currentTrackIdx + 1 : 0;
  playTrack(idx);
}

/** Volume slider handler (visual only — no real audio). */
function setVolume(v) { /* visual-only demo; no Web Audio API in this build */ }

/** Close and reset the player. */
function closePlayer() {
  stopProgress();
  isPlaying       = false;
  currentTrackIdx = -1;
  document.getElementById('player').classList.remove('visible');
  renderTracks();
}

/** Format seconds as m:ss. */
function formatTime(s) {
  const m   = Math.floor(s / 60);
  const sec = s % 60;
  return m + ':' + String(sec).padStart(2, '0');
}

// ============================================================
// PLAYLISTS
// ============================================================

/** Open a playlist — jump to catalog and auto-play a random track. */
function openPlaylist(name) {
  showPage('catalog');
  const idx = Math.floor(Math.random() * tracks.length);
  playTrack(idx);
}

// ============================================================
// REGISTRATION FORM VALIDATION
// ============================================================

/** Run on form submit. Returns true if valid. */
function handleRegister() {
  let valid = true;

  const name     = document.getElementById('reg-name');
  const email    = document.getElementById('reg-email');
  const password = document.getElementById('reg-password');
  const confirm  = document.getElementById('reg-confirm');
  const agree    = document.getElementById('agree');

  // Clear previous errors
  document.querySelectorAll('.form-input').forEach(i => i.classList.remove('error'));
  document.querySelectorAll('.form-error').forEach(e => e.classList.remove('visible'));

  // Name
  if (!name.value.trim()) {
    showError(name, 'err-name', 'Введите имя');
    valid = false;
  }

  // Email
  if (!name.value.trim()) {
    showError(name, 'err-name', 'Введите имя');
    valid = false;
  }
  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRx.test(email.value.trim())) {
    showError(email, 'err-email', 'Введите корректный email');
    valid = false;
  }

  // Password length
  if (password.value.length < 6) {
    showError(password, 'err-password', 'Пароль должен содержать минимум 6 символов');
    valid = false;
  }

  // Passwords match
  if (password.value !== confirm.value) {
    showError(confirm, 'err-confirm', 'Пароли не совпадают');
    valid = false;
  }

  // Checkbox
  if (!agree.checked) {
    document.getElementById('err-agree').classList.add('visible');
    valid = false;
  }

  if (valid) {
    openModal(
      '🎉 Готово!',
      `Добро пожаловать, ${name.value.trim()}! Ваш аккаунт в Меломан+ создан.`
    );
    // Reset form
    document.getElementById('reg-form').reset();
  }
}

/** Mark a field as invalid and show its error message. */
function showError(inputEl, errorId, message) {
  inputEl.classList.add('error');
  const errEl = document.getElementById(errorId);
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.add('visible');
  }
}

// ============================================================
// MODAL
// ============================================================

/** Open the shared modal with a custom title and body. */
function openModal(title, body) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').textContent  = body;
  document.getElementById('modal-overlay').classList.add('open');
}

/** Close the shared modal. */
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

// Close modal when clicking the dark overlay
document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal();
    });
  }

  // Keyboard: Escape closes modal or mobile menu
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      closeMobileMenu();
    }
  });

  // Init catalog grid on load
  renderTracks();
});
