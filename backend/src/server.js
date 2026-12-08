require('dotenv').config();
const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await db.query('SELECT NOW()');
    console.log('Connected to PostgreSQL database.');
    app.listen(PORT, () => {
      console.log(`MediCare Backend API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
}

start();
