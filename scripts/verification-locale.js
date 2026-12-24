require('dotenv').config();
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME
  });
  const base = `http://127.0.0.1:${process.env.PORT || 3002}`;
  const suffix = crypto.randomBytes(6).toString('hex');
  const password = crypto.randomBytes(18).toString('base64url');
  const ids = [];
  let productId;
  async function call(method, path, body, token, expected) {
    const response = await fetch(base + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = response.status === 204 ? null : await response.json();
    assert.equal(response.status, expected, `${method} ${path}`);
    console.log(`${method} ${path} -> HTTP ${response.status}`);
    return data;
  }
  try {
    await call('GET', '/api/products', null, null, 401);
    for (const role of ['user', 'admin']) {
      const email = `${role}-${suffix}@example.test`;
      const result = await call('POST', '/api/auth/register', {
        username: `${role}-${suffix}`, email, password, role: 'ADMIN'
      }, null, 201);
      ids.push(result.id);
    }
    const [users] = await pool.execute('SELECT id, password, role FROM users WHERE id IN (?, ?)', ids);
    assert.equal(users.length, 2);
    for (const user of users) {
      assert.equal(user.role, 'USER');
      assert.ok(await bcrypt.compare(password, user.password));
    }
    console.log('MySQL : mots de passe haches et inscription limitee au role USER');
    await pool.execute("UPDATE users SET role='ADMIN' WHERE id = ?", [ids[1]]);
    const user = await call('POST', '/api/auth/login', { email: `user-${suffix}@example.test`, password }, null, 200);
    const admin = await call('POST', '/api/auth/login', { email: `admin-${suffix}@example.test`, password }, null, 200);
    assert.equal(user.role, 'USER'); assert.equal(admin.role, 'ADMIN');
    const profile = await call('GET', '/api/auth/me', null, user.token, 200);
    assert.equal(profile.role, 'USER'); assert.equal(profile.password, undefined);
    await call('GET', '/api/products', null, user.token, 200);
    await call('POST', '/api/products', { name: 'Clavier LAB7', price: 49.99 }, user.token, 403);
    const product = await call('POST', '/api/products', { name: 'Clavier LAB7', price: 49.99 }, admin.token, 201);
    productId = product.id;
    await call('POST', '/api/auth/login', { email: `user-${suffix}@example.test`, password: 'mot-de-passe-invalide' }, null, 401);
    console.log('Verification locale terminee avec succes.');
  } finally {
    if (productId) await pool.execute('DELETE FROM products WHERE id = ?', [productId]);
    for (const id of ids) await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    await pool.end();
  }
}

main().catch(error => { console.error('Verification echouee :', error.message); process.exitCode = 1; });
