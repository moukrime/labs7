const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hash]
    );
    res.status(201).json({ message: 'User created successfully', id: result.insertId });
  } catch (error) { next(error); }
}

async function login(req, res, next) {
  try {
    const [users] = await pool.execute('SELECT id, password, role FROM users WHERE email = ?', [req.body.email]);
    if (!users.length || !(await bcrypt.compare(req.body.password, users[0].password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const user = users[0];
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '1h' });
    res.json({ token, role: user.role });
  } catch (error) { next(error); }
}

async function getMe(req, res, next) {
  try {
    const [users] = await pool.execute(
      'SELECT id, username, email, role, created_at FROM users WHERE id = ?', [req.user.id]
    );
    if (!users.length) return res.status(404).json({ error: 'User not found' });
    res.json(users[0]);
  } catch (error) { next(error); }
}

module.exports = { register, login, getMe };
