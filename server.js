const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname));

const db = new sqlite3.Database('./data.db', (err) => {
  if (err) console.error('Ошибка подключения к базе данных:', err.message);
  else console.log('База данных SQLite подключена');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS news (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT, body TEXT, author TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT, position TEXT, dep TEXT,
    phone TEXT, email TEXT, birth DATE, hire_date DATE, photo TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS vacations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT, emp TEXT, start DATE, "end" DATE,
    status TEXT DEFAULT 'На согласовании'
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT UNIQUE, password TEXT, role TEXT, name TEXT,
    employee_id INTEGER
  )`);

  db.all(`PRAGMA table_info(employees)`, (err, cols) => {
    if (err) return;
    if (!cols.some(c => c.name === 'hire_date')) {
      db.run(`ALTER TABLE employees ADD COLUMN hire_date DATE`);
    }
  });
  db.all(`PRAGMA table_info(users)`, (err, cols) => {
    if (err) return;
    if (!cols.some(c => c.name === 'employee_id')) {
      db.run(`ALTER TABLE users ADD COLUMN employee_id INTEGER`);
    }
  });

  db.get(`SELECT COUNT(*) AS c FROM users`, (err, row) => {
    if (err || row.c > 0) return;
    db.run(`INSERT INTO users (login, password, role, name) VALUES (?,?,?,?)`,
      ['admin', '9999', 'admin', 'Администратор']);
    db.run(`INSERT INTO users (login, password, role, name) VALUES (?,?,?,?)`,
      ['user', '1234', 'user', 'Сотрудник']);
  });
});

function isAdminReq(req) {
  return req.header('X-Role') === 'admin';
}
function currentLogin(req) {
  return req.header('X-Login') || '';
}
function resolveUserName(login, cb) {
  if (!login) return cb('');
  db.get('SELECT name FROM users WHERE login = ?', [login], (err, row) => {
    if (err || !row) return cb(login);
    cb(row.name);
  });
}
function translit(str) {
  const map = {
    'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z',
    'и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r',
    'с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sch',
    'ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'
  };
  return String(str).toLowerCase().split('').map(ch => map[ch] ?? ch).join('');
}

// гарантированно возвращает/создаёт логин-пароль для сотрудника
function ensureUserForEmployee(emp, password, cb) {
  // 1. по employee_id
  db.get(`SELECT login, password FROM users WHERE employee_id = ?`, [emp.id], (err, row) => {
    if (err) return cb(err);
    if (row) return cb(null, row);

    // 2. по имени
    db.get(`SELECT login, password FROM users WHERE name = ? AND role = 'user'`, [emp.name], (err2, row2) => {
      if (err2) return cb(err2);
      if (row2) {
        db.run(`UPDATE users SET employee_id = ? WHERE login = ?`, [emp.id, row2.login]);
        return cb(null, row2);
      }

      // 3. создаём новую запись
      const baseLogin = translit(emp.name).replace(/[^a-z0-9]/g, '') || 'emp';
      let login = `${baseLogin}${emp.id}`;
      const pass = (password && String(password).trim()) || '1234';

      // если логин занят — добавим суффикс
      db.get(`SELECT id FROM users WHERE login = ?`, [login], (errL, exists) => {
        if (errL) return cb(errL);
        if (exists) login = `${baseLogin}${emp.id}_${Date.now().toString().slice(-4)}`;

        db.run(`INSERT INTO users (login, password, role, name, employee_id) VALUES (?,?,?,?,?)`,
          [login, pass, 'user', emp.name, emp.id], function (err3) {
            if (err3) return cb(err3);
            cb(null, { login, password: pass });
          });
      });
    });
  });
}

/* ---------- AUTH ---------- */
app.post('/api/login', (req, res) => {
  const { login, password } = req.body;
  db.get(`SELECT * FROM users WHERE login = ? AND password = ?`,
    [login, password], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(401).json({ error: 'Неверный логин или пароль' });
      res.json({ id: row.id, login: row.login, role: row.role, name: row.name });
    });
});

/* ---------- NEWS ---------- */
app.get('/api/news', (req, res) => {
  db.all('SELECT * FROM news ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/news', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  const { title, body } = req.body;
  const login = currentLogin(req);
  resolveUserName(login, (name) => {
    const author = name || req.body.author || '';
    db.run('INSERT INTO news (title, body, author) VALUES (?, ?, ?)',
      [title, body, author], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, title, body, author });
      });
  });
});

app.delete('/api/news/:id', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  db.run('DELETE FROM news WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true });
  });
});

/* ---------- EMPLOYEES ---------- */
app.get('/api/employees', (req, res) => {
  db.all('SELECT * FROM employees ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/employees/:id/credentials', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  const empId = Number(req.params.id);

  db.get(`SELECT * FROM employees WHERE id = ?`, [empId], (err, emp) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!emp) return res.status(404).json({ error: 'Сотрудник не найден' });

    ensureUserForEmployee(emp, null, (err2, cred) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.json(cred);
    });
  });
});

app.post('/api/employees', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  const { name, position, dep, phone, email, birth, hire_date, photo, password } = req.body;

  db.run(`INSERT INTO employees (name, position, dep, phone, email, birth, hire_date, photo)
          VALUES (?,?,?,?,?,?,?,?)`,
    [name, position, dep, phone, email, birth, hire_date, photo],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      const empId = this.lastID;
      const emp = { id: empId, name };

      ensureUserForEmployee(emp, password, (err2, cred) => {
        if (err2) return res.status(500).json({ error: err2.message });
        res.json({ id: empId, login: cred.login, password: cred.password });
      });
    });
});

app.delete('/api/employees/:id', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  db.run('DELETE FROM employees WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    db.run('DELETE FROM users WHERE employee_id = ?', [req.params.id]);
    res.json({ ok: true });
  });
});

/* ---------- VACATIONS ---------- */
app.get('/api/vacations', (req, res) => {
  db.all('SELECT * FROM vacations ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/vacations', (req, res) => {
  const { type, start, end } = req.body;
  const save = (emp) => {
    db.run(`INSERT INTO vacations (type, emp, start, "end") VALUES (?,?,?,?)`,
      [type, emp, start, end], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID });
      });
  };
  if (isAdminReq(req)) save(req.body.emp);
  else resolveUserName(currentLogin(req), (name) => save(name || req.body.emp));
});

app.put('/api/vacations/:id/status', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  const { status } = req.body;
  db.run('UPDATE vacations SET status = ? WHERE id = ?', [status, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true });
  });
});

app.delete('/api/vacations/:id', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  db.run('DELETE FROM vacations WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true });
  });
});

/* ---------- GALLERY ---------- */
app.get('/api/gallery', (req, res) => {
  db.all('SELECT * FROM gallery ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/gallery', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'url required' });
  db.run('INSERT INTO gallery (url) VALUES (?)', [url], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, url });
  });
});

app.delete('/api/gallery/:id', (req, res) => {
  if (!isAdminReq(req)) return res.status(403).json({ error: 'Forbidden' });
  db.run('DELETE FROM gallery WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));