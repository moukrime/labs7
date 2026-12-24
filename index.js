require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/config/db');

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET doit contenir au moins 32 caracteres');
  }
  const connection = await pool.getConnection();
  connection.release();
  const port = process.env.PORT || 3000;
  app.listen(port, '127.0.0.1', () => console.log(`API disponible sur http://127.0.0.1:${port}`));
}

start().catch(async (error) => {
  console.error('Impossible de demarrer :', error.message);
  await pool.end();
  process.exitCode = 1;
});
