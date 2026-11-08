import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, enum: ['Buduras Maala', 'LED Bulbs', 'Digital Pahan', 'Other'], default: 'Other' },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, default: 0, min: 0 },
  image: { type: String, default: '' },
  featured: { type: Boolean, default: false }
}, { timestamps: true });

const orderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  items: [{ productId: String, name: String, price: Number, quantity: Number, image: String }],
  total: { type: Number, required: true },
  status: { type: String, enum: ['New', 'Processing', 'Shipped', 'Delivered', 'Cancelled'], default: 'New' },
  note: { type: String, default: '' }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'customer'], default: 'customer' }
}, { timestamps: true });

export const Product = mongoose.model('Product', productSchema);
export const Order = mongoose.model('Order', orderSchema);
export const User = mongoose.model('User', userSchema);
