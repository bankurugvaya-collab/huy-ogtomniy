const API = window.location.origin;
const $ = (sel) => document.querySelector(sel);

const USERS = {
  admin: { role: 'admin', name: 'Администратор', password: '9999' },
  user: { role: 'user', name: 'Сотрудник', password: '1234' }
};

const HOLIDAYS = {
  '01-01': 'Новый год', '01-07': 'Рождество', '02-23': 'День защитника Отечества',
  '03-08': 'Международный женский день', '05-01': 'Праздник Весны и Труда',
  '05-09': 'День Победы', '06-12': 'День России', '11-04': 'День народного единства'
};

function getRole() { return localStorage.getItem('role') || ''; }
function getUserName() { return localStorage.getItem('userName') || ''; }
function getLogin() { return localStorage.getItem('login') || ''; }
function isAdmin() { return getRole() === 'admin'; }

async function apiGet(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`GET ${path}: ${res.status}`);
  return res.json();
}
async function apiPost(path, data) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Role': getRole(), 'X-Login': getLogin() },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    if (res.status === 403) throw new Error('Недостаточно прав');
    throw new Error(`POST ${path}: ${res.status}`);
  }
  return res.json();
}
async function apiPut(path, data) {
  const res = await fetch(`${API}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Role': getRole(), 'X-Login': getLogin() },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    if (res.status === 403) throw new Error('Недостаточно прав');
    throw new Error(`PUT ${path}: ${res.status}`);
  }
  return res.json();
}
async function apiDelete(path) {
  const res = await fetch(`${API}${path}`, {
    method: 'DELETE',
    headers: { 'X-Role': getRole(), 'X-Login': getLogin() }
  });
  if (!res.ok) {
    if (res.status === 403) throw new Error('Недостаточно прав');
    throw new Error(`DELETE ${path}: ${res.status}`);
  }
  return res.json();
}

function guard() {
  if (localStorage.getItem('auth') !== '1' || !localStorage.getItem('login')) {
    localStorage.removeItem('auth');
    localStorage.removeItem('role');
    localStorage.removeItem('userName');
    localStorage.removeItem('login');
    location.href = 'login.html';
  }
}

/* ---------- ЛОГИН ---------- */
function initLogin() {
  const loginInput = $('#login-login');
  const passInput = $('#login-pass');
  const err = $('#login-error');

  async function tryLogin() {
    const login = (loginInput?.value || '').trim();
    const password = (passInput?.value || '').trim();
    if (!login || !password) return;

    try {
      const res = await fetch(`${API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password })
      });
      if (res.ok) {
        const user = await res.json();
        localStorage.setItem('auth', '1');
        localStorage.setItem('role', user.role);
        localStorage.setItem('userName', user.name);
        localStorage.setItem('login', user.login);
        location.href = 'index.html';
        return;
      }
    } catch {}

    const u = USERS[login];
    if (u && u.password === password) {
      localStorage.setItem('auth', '1');
      localStorage.setItem('role', u.role);
      localStorage.setItem('userName', u.name);
      localStorage.setItem('login', login);
      location.href = 'index.html';
    } else {
      err.textContent = 'Неверный логин или пароль';
      passInput.value = '';
      passInput.focus();
    }
  }
  loginInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') passInput.focus(); });
  passInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });
}

function logout() {
  localStorage.removeItem('auth');
  localStorage.removeItem('role');
  localStorage.removeItem('userName');
  localStorage.removeItem('login');
  location.href = 'login.html';
}

/* ---------- ТЕМА / ЦВЕТ (как в первом файле) ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
}
function applyColor(color) {
  if (color) document.documentElement.setAttribute('data-color', color);
  else document.documentElement.removeAttribute('data-color');
  localStorage.setItem('color', color || '');
}
function restoreAppearance() {
  const theme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const color = localStorage.getItem('color');
  if (color) document.documentElement.setAttribute('data-color', color);
  else document.documentElement.removeAttribute('data-color');
}

/* ---------- ШАПКА ---------- */
function renderHeader() {
  restoreAppearance();
  const header = $('#site-header');
  if (!header) return;

  const page = location.pathname.split('/').pop() || 'index.html';
  const links = [
    ['index.html', 'Главная'],
    ['news.html', 'Новости'],
    ['directory.html', 'Сотрудники'],
    ['vacations.html', 'Отпуска'],
    ['birthdays.html', 'Дни рождения']
  ];

  const theme = localStorage.getItem('theme') || 'light';
  const color = localStorage.getItem('color') || '';
  const colors = [
    ['', 'По умолчанию'], ['pink', 'Розовый'], ['purple', 'Фиолетовый'],
    ['blue', 'Синий'], ['red', 'Красный'], ['silver', 'Серебристый'], ['myata', 'Мята']
  ];

  header.innerHTML = `
    <h1>Внутренний портал</h1>
    <nav>
      ${links.map(([href, text]) =>
        `<a href="${href}" class="${href === page ? 'active' : ''}">${text}</a>`
      ).join('')}
    </nav>
    <div class="user-info">
      <span style="opacity:.85">${escapeHtml(getUserName())}</span>
      <select id="theme-select" title="Тема">
        <option value="light" ${theme === 'light' ? 'selected' : ''}>Светлая</option>
        <option value="dark" ${theme === 'dark' ? 'selected' : ''}>Тёмная</option>
      </select>
      <select id="color-select" title="Цвет">
        ${colors.map(([v, t]) =>
          `<option value="${v}" ${color === v ? 'selected' : ''}>${t}</option>`
        ).join('')}
      </select>
      <button onclick="logout()">Выйти</button>
    </div>
  `;

  $('#theme-select').addEventListener('change', (e) => applyTheme(e.target.value));
  $('#color-select').addEventListener('change', (e) => applyColor(e.target.value));
}

function applyRoleVisibility() {
  document.querySelectorAll('[data-admin-only]').forEach(el => {
    if (!isAdmin()) el.style.display = 'none';
  });
}

/* ---------- ГЛАВНАЯ ---------- */
async function renderHome() {
  const newsBox = $('#home-news');
  if (newsBox) {
    try {
      const news = await apiGet('/api/news');
      newsBox.innerHTML = news.length
        ? news.slice(0, 5).map(n => `
            <div style="margin-bottom:10px">
              <b>${escapeHtml(n.title)}</b>
              <div class="muted">${escapeHtml(n.author || '')} · ${(n.created_at || '').slice(0, 10)}</div>
              <div>${escapeHtml(n.body || '')}</div>
            </div>`).join('')
        : '<p class="muted">Пока нет новостей</p>';
    } catch (e) {
      newsBox.innerHTML = `<p class="muted">Ошибка загрузки новостей: ${e.message}</p>`;
    }
  }
  const bdBox = $('#home-birthdays');
  if (bdBox) {
    try {
      const emps = await apiGet('/api/employees');
      const upcoming = emps
        .filter(e => e.birth)
        .map(e => ({ ...e, days: daysUntilBirthday(e.birth) }))
        .filter(e => e.days <= 30)
        .sort((a, b) => a.days - b.days)
        .slice(0, 5);
      bdBox.innerHTML = upcoming.length
        ? upcoming.map(e => `
            <div style="margin-bottom:6px">
              <b>${escapeHtml(e.name)}</b> — через ${e.days} дн.
              <span class="muted">(${(e.birth || '').slice(5)})</span>
            </div>`).join('')
        : '<p class="muted">Ближайших дней рождения нет</p>';
    } catch (e) {
      bdBox.innerHTML = `<p class="muted">Ошибка загрузки: ${e.message}</p>`;
    }
  }
}

/* ---------- КАЛЕНДАРЬ ---------- */
let calDate = new Date();
function calPrev() { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); }
function calNext() { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); }

async function renderCalendar() {
  const title = $('#cal-title');
  const grid = $('#cal-days');
  if (!title || !grid) return;

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь',
                      'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  title.textContent = `${monthNames[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const isToday = (d) => today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

  let vacations = [], news = [], emps = [];
  try { vacations = await apiGet('/api/vacations'); } catch {}
  try { news = await apiGet('/api/news'); } catch {}
  try { emps = await apiGet('/api/employees'); } catch {}

  const newsByDay = {};
  news.forEach(n => {
    const d = (n.created_at || '').slice(0, 10);
    if (!d) return;
    (newsByDay[d] = newsByDay[d] || []).push(n);
  });

  const bdByMD = {};
  emps.forEach(e => {
    if (!e.birth) return;
    const md = (e.birth || '').slice(5, 10);
    if (!md) return;
    (bdByMD[md] = bdByMD[md] || []).push(e.name);
  });

  const vacDays = new Set();
  vacations.forEach(v => {
    if (!v.start || !v['end']) return;
    const s = new Date(v.start), e = new Date(v['end']);
    for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
      vacDays.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    }
  });

  const dows = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  let html = dows.map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) html += '<div></div>';

  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month, d).getDay();
    const weekend = dow === 0 || dow === 6;
    const mmdd = `${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const iso = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const holiday = HOLIDAYS[mmdd];
    const bdNames = bdByMD[mmdd] || [];
    const vac = vacDays.has(`${year}-${month}-${d}`);
    const dayNews = newsByDay[iso] || [];

    const cls = ['day'];
    if (weekend) cls.push('weekend');
    if (holiday) cls.push('holiday');
    if (bdNames.length) cls.push('bd');
    if (vac) cls.push('vac');
    if (dayNews.length) cls.push('has-news');
    if (isToday(d)) cls.push('today');

    let tipLines = '';
    if (holiday) tipLines += `<div class="cal-tip-line cal-tip-holiday">🎉 ${escapeHtml(holiday)}</div>`;
    if (bdNames.length) tipLines += `<div class="cal-tip-line cal-tip-bd">🎂 ${escapeHtml(bdNames.join(', '))}</div>`;
    dayNews.forEach(n => {
      tipLines += `<div class="cal-tip-line cal-tip-news" data-news-id="${n.id}">📰 ${escapeHtml(n.title)}</div>`;
    });
    if (vac) tipLines += `<div class="cal-tip-line cal-tip-vac">🏖 Отпуск / больничный</div>`;

    const tipHtml = tipLines ? `<div class="cal-tip">${tipLines}</div>` : '';
    html += `<div class="${cls.join(' ')}" tabindex="0">${d}${tipHtml}</div>`;
  }

  grid.innerHTML = html;

  grid.querySelectorAll('.cal-tip-news').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = el.getAttribute('data-news-id');
      if (id) location.href = `news.html#news-${id}`;
    });
  });

  const legendVac = $('#legend-vac');
  if (legendVac) legendVac.style.display = vacDays.size ? '' : 'none';
}

/* ---------- ГАЛЕРЕЯ (5 фото, автопрокрутка) ---------- */
let stripIndex = 0;
let stripPhotos = [];
let stripTimer = null;

async function renderGallery() {
  const track = $('#strip-track');
  if (!track) return;
  try { stripPhotos = await apiGet('/api/gallery'); }
  catch (e) {
    stripPhotos = [];
    track.innerHTML = `<div class="strip-empty">Не удалось загрузить фото: ${escapeHtml(e.message)}</div>`;
    return;
  }
  stripIndex = 0;
  drawStrip();
  startStripAuto();
}

function drawStrip() {
  const track = $('#strip-track');
  if (!track) return;
  if (!stripPhotos.length) {
    track.innerHTML = `<div class="strip-empty">Фотографий пока нет</div>`;
    return;
  }
  track.innerHTML = stripPhotos.map(p => `
    <div class="strip-item">
      <img src="${p.url}" alt="">
      ${isAdmin() ? `<button class="strip-del" onclick="deletePhoto(${p.id})">×</button>` : ''}
    </div>`).join('');
  updateStripTransform();
}

function getStripMetrics() {
  const track = $('#strip-track');
  if (!track) return null;
  const item = track.querySelector('.strip-item');
  if (!item) return null;
  const viewport = track.parentElement;
  const itemW = item.getBoundingClientRect().width + 10;
  const perView = Math.max(1, Math.round(viewport.clientWidth / itemW));
  const maxIndex = Math.max(0, stripPhotos.length - perView);
  return { track, itemW, perView, maxIndex };
}

function updateStripTransform() {
  const m = getStripMetrics();
  if (!m) return;
  if (stripIndex > m.maxIndex) stripIndex = 0;
  m.track.style.transform = `translateX(${-stripIndex * m.itemW}px)`;
}
function stripNext() {
  const m = getStripMetrics(); if (!m) return;
  stripIndex = stripIndex >= m.maxIndex ? 0 : stripIndex + 1;
  updateStripTransform();
}
function stripPrev() {
  const m = getStripMetrics(); if (!m) return;
  stripIndex = stripIndex <= 0 ? m.maxIndex : stripIndex - 1;
  updateStripTransform();
}
function startStripAuto() {
  if (stripTimer) clearInterval(stripTimer);
  stripTimer = null;
  if (stripPhotos.length <= 1) return;
  stripTimer = setInterval(() => stripNext(), 3000);
}
document.addEventListener('mouseover', (e) => {
  if (e.target.closest('.top-strip') && stripTimer) { clearInterval(stripTimer); stripTimer = null; }
});
document.addEventListener('mouseout', (e) => {
  if (e.target.closest('.top-strip') && !stripTimer) startStripAuto();
});

async function addPhoto() {
  const input = $('#photo-input');
  const files = input.files;
  if (!files || !files.length) { alert('Выберите файл'); return; }
  try {
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) {
        alert(`Файл "${file.name}" слишком большой (>15 МБ).`);
        continue;
      }
      const url = await fileToDataUrl(file);
      await apiPost('/api/gallery', { url });
    }
    input.value = '';
    document.getElementById('photoModal').close();
    await renderGallery();
  } catch (e) { alert('Ошибка загрузки: ' + e.message); }
}

async function deletePhoto(id) {
  try { await apiDelete(`/api/gallery/${id}`); await renderGallery(); }
  catch (e) { alert(e.message); }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/* ---------- НОВОСТИ ---------- */
async function renderNews() {
  const list = $('#news-list');
  if (!list) return;
  const q = ($('#news-search')?.value || '').toLowerCase();
  try {
    let news = await apiGet('/api/news');
    if (q) {
      news = news.filter(n =>
        (n.title || '').toLowerCase().includes(q) ||
        (n.body || '').toLowerCase().includes(q) ||
        (n.author || '').toLowerCase().includes(q)
      );
    }
    list.innerHTML = news.length
      ? news.map(n => `
          <div class="card" id="news-${n.id}">
            <h3>${escapeHtml(n.title)}</h3>
            <div class="muted">${escapeHtml(n.author || '')} · ${(n.created_at || '').slice(0, 10)}</div>
            <p>${escapeHtml(n.body || '')}</p>
            ${isAdmin() ? `<button class="del-btn" onclick="deleteNews(${n.id})">×</button>` : ''}
          </div>`).join('')
      : '<p class="muted">Новостей нет</p>';

    const hash = location.hash;
    if (hash && hash.startsWith('#news-')) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.outline = '3px solid #7c3aed';
        el.style.outlineOffset = '4px';
      }
    }
  } catch (e) {
    list.innerHTML = `<p class="muted">Ошибка загрузки: ${e.message}</p>`;
  }
}

async function addNews() {
  const title = $('#news-title').value.trim();
  const body = $('#news-body').value.trim();
  if (!title) return;
  try {
    await apiPost('/api/news', { title, body, author: getUserName() });
    $('#news-title').value = '';
    $('#news-body').value = '';
    document.getElementById('newsModal').close();
    await renderNews();
  } catch (e) { alert(e.message); }
}

async function deleteNews(id) {
  if (!confirm('Удалить новость?')) return;
  try { await apiDelete(`/api/news/${id}`); await renderNews(); }
  catch (e) { alert(e.message); }
}

/* ---------- СОТРУДНИКИ ---------- */
async function renderDirectory() {
  const list = $('#dir-list');
  if (!list) return;
  const q = ($('#dir-search')?.value || '').toLowerCase();
  const dep = $('#dir-dep')?.value || '';

  let emps = [];
  try { emps = await apiGet('/api/employees'); }
  catch (e) { list.innerHTML = `<p class="muted">Ошибка загрузки: ${e.message}</p>`; return; }

  const depSelect = $('#dir-dep');
  if (depSelect) {
    const deps = [...new Set(emps.map(e => e.dep).filter(Boolean))];
    const current = depSelect.value;
    depSelect.innerHTML = `<option value="">Все отделы</option>` +
      deps.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    if (current) depSelect.value = current;
  }
  const depList = document.getElementById('dep-list');
  if (depList) {
    const deps = [...new Set(emps.map(e => e.dep).filter(Boolean))];
    depList.innerHTML = deps.map(d => `<option value="${escapeHtml(d)}"></option>`).join('');
  }

  const filtered = emps.filter(e => {
    const hay = `${e.name} ${e.position} ${e.phone} ${e.email}`.toLowerCase();
    return (!q || hay.includes(q)) && (!dep || e.dep === dep);
  });

  list.innerHTML = filtered.map(e => `
    <div class="card" style="text-align:center;${isAdmin() ? 'cursor:pointer' : ''}"
         ${isAdmin() ? `onclick="showCredentials(${e.id}, '${escapeHtml(e.name)}')"` : ''}>
      ${e.photo ? `<img class="avatar" src="${e.photo}" alt="">` : `<div class="avatar"></div>`}
      <h4>${escapeHtml(e.name)}</h4>
      <div class="muted">${escapeHtml(e.position || '')}</div>
      <div class="muted">${escapeHtml(e.dep || '')}</div>
      ${e.phone ? `<div>📞 ${escapeHtml(e.phone)}</div>` : ''}
      ${e.email ? `<div>✉ ${escapeHtml(e.email)}</div>` : ''}
      ${e.birth ? `<div class="muted">🎂 ДР: ${escapeHtml(e.birth)}</div>` : ''}
      ${e.hire_date ? `<div class="muted">Принят: ${escapeHtml(e.hire_date)}</div>` : ''}
      ${isAdmin() ? `<button class="del-btn" onclick="event.stopPropagation();deleteEmployee(${e.id})">×</button>` : ''}
    </div>`).join('') || '<p class="muted">Никого не найдено</p>';
}

async function showCredentials(id, name) {
  if (!isAdmin()) return;
  try {
    const res = await fetch(`${API}/api/employees/${id}/credentials`, {
      headers: { 'X-Role': getRole(), 'X-Login': getLogin() }
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${txt}`);
    }
    const cred = await res.json();
    alert(`Сотрудник: ${name}\nЛогин: ${cred.login}\nПароль: ${cred.password}`);
  } catch (e) {
    alert(`Ошибка получения логина/пароля для «${name}»:\n${e.message}`);
  }
}

async function addEmployee() {
  const name = $('#emp-name').value.trim();
  if (!name) return;
  const file = $('#emp-photo').files[0];
  const photo = file ? await fileToDataUrl(file) : null;
  const password = $('#emp-password')?.value.trim() || '1234';

  try {
    const res = await apiPost('/api/employees', {
      name,
      position: $('#emp-position').value.trim(),
      dep: $('#emp-dep').value.trim(),
      phone: $('#emp-phone').value.trim(),
      email: $('#emp-email').value.trim(),
      birth: $('#emp-birth').value || null,
      hire_date: $('#emp-hire').value || null,
      photo,
      password
    });
    alert(`Сотрудник добавлен.\nЛогин: ${res.login}\nПароль: ${res.password}`);
    ['emp-name','emp-position','emp-dep','emp-phone','emp-email','emp-birth','emp-hire','emp-photo','emp-password']
      .forEach(id => { const el = $('#' + id); if (el) el.value = ''; });
    document.getElementById('empModal').close();
    await renderDirectory();
  } catch (e) { alert(e.message); }
}

async function deleteEmployee(id) {
  if (!confirm('Удалить сотрудника?')) return;
  try { await apiDelete(`/api/employees/${id}`); await renderDirectory(); }
  catch (e) { alert(e.message); }
}

/* ---------- ОТПУСКА ---------- */
async function renderVacations() {
  const tbody = $('#vacations-body');
  if (!tbody) return;

  let vacs = [], emps = [];
  try {
    [vacs, emps] = await Promise.all([apiGet('/api/vacations'), apiGet('/api/employees')]);
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">Ошибка загрузки: ${e.message}</td></tr>`;
    return;
  }

  const empSelect = $('#vac-emp');
  if (empSelect && empSelect.options.length === 0) {
    if (isAdmin()) {
      empSelect.innerHTML = emps.map(e =>
        `<option value="${escapeHtml(e.name)}">${escapeHtml(e.name)}</option>`).join('');
    } else {
      empSelect.innerHTML = `<option value="${escapeHtml(getUserName())}">${escapeHtml(getUserName())}</option>`;
      empSelect.disabled = true;
    }
  }

  const statusOptions = ['На согласовании', 'иди нахуй', 'крестик', 'галочка'];

  tbody.innerHTML = vacs.map(v => {
    const days = countDays(v.start, v['end']);
    const tagCls = v.type === 'Больничный' ? 'sick' : v.type === 'Прогул' ? 'truancy' : 'vac';

    let statusCell;
    if (isAdmin()) {
      statusCell = `
        <select class="status-select" onchange="changeVacationStatus(${v.id}, this.value)">
          ${statusOptions.map(s =>
            `<option value="${escapeHtml(s)}" ${v.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`
          ).join('')}
        </select>`;
    } else {
      statusCell = escapeHtml(v.status || '');
    }

    return `
      <tr>
        <td>${escapeHtml(v.emp || '')}</td>
        <td><span class="tag ${tagCls}">${escapeHtml(v.type)}</span></td>
        <td>${v.start || ''} — ${v['end'] || ''}</td>
        <td>${days}</td>
        <td>${statusCell}</td>
        <td>${isAdmin() ? `<button class="del-btn" onclick="deleteVacation(${v.id})">×</button>` : ''}</td>
      </tr>`;
  }).join('') || '<tr><td colspan="6" class="muted">Заявок нет</td></tr>';
}

async function changeVacationStatus(id, status) {
  try {
    await apiPut(`/api/vacations/${id}/status`, { status });
    await renderVacations();
  } catch (e) {
    alert(e.message);
  }
}

async function addVacation() {
  const type = $('#vac-type').value;
  const emp = $('#vac-emp').value;
  const start = $('#vac-start').value;
  const end = $('#vac-end').value;
  if (!emp || !start || !end) return;
  try {
    await apiPost('/api/vacations', { type, emp, start, end });
    $('#vac-start').value = '';
    $('#vac-end').value = '';
    document.getElementById('vacModal').close();
    await renderVacations();
  } catch (e) { alert(e.message); }
}

async function deleteVacation(id) {
  if (!confirm('Удалить заявку?')) return;
  try { await apiDelete(`/api/vacations/${id}`); await renderVacations(); }
  catch (e) { alert(e.message); }
}

/* ---------- ДНИ РОЖДЕНИЯ ---------- */
async function renderBirthdays() {
  const tbody = $('#birthdays-body');
  if (!tbody) return;
  let emps = [];
  try { emps = await apiGet('/api/employees'); }
  catch (e) { tbody.innerHTML = `<tr><td colspan="5" class="muted">Ошибка загрузки: ${e.message}</td></tr>`; return; }

  const list = emps.filter(e => e.birth)
    .map(e => ({ ...e, days: daysUntilBirthday(e.birth) }))
    .sort((a, b) => a.days - b.days);

  tbody.innerHTML = list.map(e => `
    <tr>
      <td>${escapeHtml(e.name)}</td>
      <td>${escapeHtml(e.dep || '')}</td>
      <td>${e.birth}</td>
      <td>${e.days === 0 ? 'Сегодня!' : e.days}</td>
      <td></td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">Нет данных</td></tr>';
}

/* ---------- УТИЛИТЫ ---------- */
function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function daysUntilBirthday(birthStr) {
  const b = new Date(birthStr);
  const now = new Date();
  const next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
  if (next < now) next.setFullYear(now.getFullYear() + 1);
  return Math.ceil((next - now) / 86400000);
}
function countDays(start, end) {
  if (!start || !end) return 0;
  const s = new Date(start), e = new Date(end);
  return Math.round((e - s) / 86400000) + 1;
}

/* ---------- ЗАКРЫТИЕ МОДАЛОК ПО ФОНУ ---------- */
document.addEventListener('click', (e) => {
  const dlg = e.target.closest('dialog');
  if (!dlg) return;
  const r = dlg.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right &&
                 e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) dlg.close();
});