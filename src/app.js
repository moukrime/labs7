const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const { authenticate } = require('./middlewares/auth');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());
app.get('/', (req, res) => res.json({ message: 'API produits MySQL' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', authenticate, productRoutes);
app.use('/api/categories', authenticate, categoryRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));
app.use(errorHandler);
module.exports = app;
