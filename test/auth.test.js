const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const request = require('supertest');
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';
const app = require('../src/app');
const pool = require('../src/config/db');
after(() => pool.end());

test('validation ne renvoie jamais le mot de passe', async () => {
  const response = await request(app).post('/api/auth/register')
    .send({ username: 'x', email: 'bad', password: 'secret' }).expect(400);
  assert.ok(!JSON.stringify(response.body).includes('secret'));
});

test('inscription hache le mot de passe et ignore le role fourni', async (t) => {
  t.mock.method(pool, 'execute', async (sql, params) => {
    assert.match(sql, /INSERT INTO users/);
    assert.equal(params.length, 3);
    assert.equal(await bcrypt.compare('password123', params[2]), true);
    return [{ insertId: 7 }];
  });
  const result = await request(app).post('/api/auth/register')
    .send({ username: 'alice', email: 'alice@example.com', password: 'password123', role: 'ADMIN' }).expect(201);
  assert.equal(result.body.id, 7);
});

test('connexion et profil', async (t) => {
  const hash = await bcrypt.hash('password123', 10);
  t.mock.method(pool, 'execute', async (sql) => {
    if (sql.includes('password, role')) return [[{ id: 7, password: hash, role: 'USER' }]];
    return [[{ id: 7, username: 'alice', email: 'alice@example.com', role: 'USER' }]];
  });
  await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrongpass' }).expect(401);
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'alice@example.com', password: 'password123' }).expect(200);
  const claims = jwt.verify(login.body.token, process.env.JWT_SECRET);
  assert.equal(claims.exp - claims.iat, 3600);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`).expect(200);
  assert.equal(me.body.username, 'alice');
  assert.equal(me.body.password, undefined);
});

test('authentification, expiration et controle des roles', async (t) => {
  const user = jwt.sign({ id: 1, role: 'USER' }, process.env.JWT_SECRET);
  const admin = jwt.sign({ id: 2, role: 'ADMIN' }, process.env.JWT_SECRET);
  const expired = jwt.sign({ id: 1, role: 'USER' }, process.env.JWT_SECRET, { expiresIn: -1 });
  await request(app).get('/api/products').expect(401);
  await request(app).get('/api/products').set('Authorization', `Bearer ${expired}`).expect(403);
  await request(app).post('/api/products').set('Authorization', `Bearer ${user}`)
    .send({ name: 'Clavier', price: 20 }).expect(403);
  await request(app).post('/api/products/with-category').set('Authorization', `Bearer ${user}`)
    .send({ name: 'Clavier', price: 20, categoryName: 'Audio' }).expect(403);
  await request(app).delete('/api/categories/1').set('Authorization', `Bearer ${user}`).expect(403);
  t.mock.method(pool, 'execute', async (sql) => {
    if (sql.startsWith('INSERT INTO products')) return [{ insertId: 5 }];
    return [[]];
  });
  await request(app).post('/api/products').set('Authorization', `Bearer ${admin}`)
    .send({ name: 'Clavier', price: 20 }).expect(201);
});
