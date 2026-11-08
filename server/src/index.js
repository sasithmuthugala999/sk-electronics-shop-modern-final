import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Product, Order, User } from './models.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true); else cb(new Error('Please upload an image file.'));
} });

function auth(requiredRole = null) {
  return (req, res, next) => {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'development_only_secret');
      if (requiredRole && req.user.role !== requiredRole) return res.status(403).json({ message: 'Admin access required.' });
      next();
    } catch { return res.status(401).json({ message: 'Session expired. Please sign in again.' }); }
  };
}
const makeToken = user => jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET || 'development_only_secret', { expiresIn: '7d' });

app.get('/api/health', (_req, res) => res.json({ ok: true, message: 'Buduras Maala Shop API is running.' }));

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) return res.status(400).json({ message: 'Name, email and a password of at least 6 characters are required.' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'customer' });
    res.status(201).json({ token: makeToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { res.status(500).json({ message: e.message || 'Could not create account.' }); }
});
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Incorrect email or password.' });
    res.json({ token: makeToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.get('/api/products', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    if (req.query.search) filter.name = { $regex: String(req.query.search), $options: 'i' };
    if (req.query.featured === 'true') filter.featured = true;
    res.json(await Product.find(filter).sort({ createdAt: -1 }));
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.get('/api/products/:id', async (req, res) => {
  try { const item = await Product.findById(req.params.id); if (!item) return res.status(404).json({ message: 'Product not found.' }); res.json(item); }
  catch { res.status(400).json({ message: 'Invalid product ID.' }); }
});
app.post('/api/products', auth('admin'), upload.single('image'), async (req, res) => {
  try {
    const data = { ...req.body, price: Number(req.body.price), stock: Number(req.body.stock || 0), featured: req.body.featured === 'true' };
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const product = await Product.create(data); res.status(201).json(product);
  } catch (e) { res.status(400).json({ message: e.message || 'Could not add product.' }); }
});
app.put('/api/products/:id', auth('admin'), upload.single('image'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.price !== undefined) data.price = Number(data.price);
    if (data.stock !== undefined) data.stock = Number(data.stock);
    if (data.featured !== undefined) data.featured = data.featured === 'true';
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found.' }); res.json(product);
  } catch (e) { res.status(400).json({ message: e.message || 'Could not update product.' }); }
});
app.delete('/api/products/:id', auth('admin'), async (req, res) => {
  try { const product = await Product.findByIdAndDelete(req.params.id); if (!product) return res.status(404).json({ message: 'Product not found.' }); res.json({ message: 'Product deleted.' }); }
  catch { res.status(400).json({ message: 'Invalid product ID.' }); }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, phone, address, items, note } = req.body;
    if (!customerName || !phone || !address || !Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Please complete your contact details and add at least one item.' });
    let total = 0; const safeItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      const quantity = Math.max(1, Number(item.quantity || 1));
      if (!product) return res.status(400).json({ message: 'One of the selected products is no longer available.' });
      if (product.stock < quantity) return res.status(400).json({ message: `Not enough stock for ${product.name}. Available: ${product.stock}.` });
      total += product.price * quantity;
      safeItems.push({ productId: String(product._id), name: product.name, price: product.price, quantity, image: product.image });
    }
    for (const item of safeItems) await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
    const order = await Order.create({ customerName, phone, address, items: safeItems, total, note: note || '' });
    res.status(201).json({ message: 'Order placed successfully!', orderId: order._id, order });
  } catch (e) { res.status(500).json({ message: e.message || 'Could not place order.' }); }
});
app.get('/api/orders', auth('admin'), async (_req, res) => {
  try { res.json(await Order.find().sort({ createdAt: -1 })); } catch (e) { res.status(500).json({ message: e.message }); }
});
app.patch('/api/orders/:id/status', auth('admin'), async (req, res) => {
  try {
    const allowed = ['New', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid order status.' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found.' }); res.json(order);
  } catch { res.status(400).json({ message: 'Invalid order ID.' }); }
});
app.get('/api/admin/stats', auth('admin'), async (_req, res) => {
  try {
    const [products, orders, customers, revenue, recentOrders, categoryCounts] = await Promise.all([
      Product.countDocuments(), Order.countDocuments(), User.countDocuments({ role: 'customer' }),
      Order.aggregate([{ $match: { status: { $ne: 'Cancelled' } }, $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.find().sort({ createdAt: -1 }).limit(6),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
    ]);
    res.json({ products, orders, customers, revenue: revenue[0]?.total || 0, recentOrders, categoryCounts });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.use((err, _req, res, _next) => res.status(400).json({ message: err.message || 'Request failed.' }));

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/buduras_maala_shop');
    const email = (process.env.ADMIN_EMAIL || 'admin@budurasmaala.lk').toLowerCase();
    const existing = await User.findOne({ email });
    if (!existing) await User.create({ name: process.env.ADMIN_NAME || 'Shop Admin', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123!', 10), role: 'admin' });
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  } catch (error) {
    console.error('Could not connect to MongoDB. Start MongoDB and check server/.env. Details:', error.message);
    process.exit(1);
  }
}
start();
