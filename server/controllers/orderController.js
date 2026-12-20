import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { dbMode, findMemoryOrder, saveMemoryOrder } from '../config/db.js';
import { seedProducts } from '../data/catalogue.js';
import { evaluateCoupon } from './couponController.js';

const productsById = Object.fromEntries(seedProducts.map((p) => [p.id, p]));

function makeOrderId() {
  return `OS${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function sanitizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const cleaned = [];
  for (const item of items) {
    const product = productsById[item?.productId];
    const qty = Math.max(1, Math.floor(Number(item?.quantity) || 1));
    if (!product) continue;
    // basic variant sanity: require keys that product defines
    const variant = item?.variant && typeof item.variant === 'object' ? item.variant : {};
    const hasAll = product.variants.every((group) => Boolean(variant[group.key]));
    if (!hasAll) continue;
    cleaned.push({
      productId: product.id,
      name: product.name,
      variant,
      quantity: Math.min(99, qty),
      price: product.price,
      mrp: product.mrp,
      image: product.image,
      imageFit: product.imageFit || 'cover',
    });
  }
  return cleaned.length ? cleaned : null;
}

function computeTotals(items, couponCode) {
  const totalMrp = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const productDiscount = Math.max(0, totalMrp - subtotal);
  const coupon = couponCode ? evaluateCoupon(couponCode, subtotal) : { eligible: false, discount: 0, code: null };
  const couponDiscount = coupon.eligible ? coupon.discount : 0;
  const deliveryFee = subtotal > 999 ? 0 : 49;
  const payable = Math.max(0, subtotal - couponDiscount + deliveryFee);
  const totalSavings = productDiscount + couponDiscount;
  return {
    totalMrp,
    subtotal,
    productDiscount,
    couponCode: coupon.eligible ? coupon.code : (couponCode || null),
    couponDiscount,
    deliveryFee,
    payable,
    totalSavings,
  };
}

function isValidAddress(address) {
  if (!address || typeof address !== 'object') return false;
  const required = ['fullName', 'line1', 'city', 'state', 'pincode'];
  return required.every((k) => String(address[k] || '').trim());
}

export async function createOrder(req, res) {
  try {
    const requestId = String(req.body?.requestId || '').trim() || null;
    const payment = req.body?.payment || {};
    const method = String(payment.method || '').trim();
    const label = String(payment.label || '').trim();
    const allowed = ['upi', 'card', 'netbanking', 'cod'];
    if (!allowed.includes(method)) {
      return res.status(400).json({ message: 'Select a valid payment method.' });
    }

    const items = sanitizeItems(req.body?.items);
    if (!items) return res.status(400).json({ message: 'Your bag is empty or contains invalid items.' });

    const address = req.body?.address;
    if (!isValidAddress(address)) {
      return res.status(400).json({ message: 'A valid delivery address is required.' });
    }

    const totals = computeTotals(items, req.body?.totals?.couponCode || req.body?.couponCode);
    if (method === 'cod' && totals.payable >= 5000) {
      return res.status(400).json({ message: 'Cash on Delivery is unavailable for orders of ₹5,000 or more.' });
    }

    // idempotency by requestId
    if (requestId) {
      if (dbMode() === 'mongo') {
        const existing = await Order.findOne({ requestId }).lean();
        if (existing) return res.status(200).json({ order: { ...existing, id: existing.orderId } });
      } else {
        const existing = findMemoryOrder(requestId) || null;
        if (existing) return res.status(200).json({ order: existing });
      }
    }

    const baseOrder = {
      orderId: makeOrderId(),
      requestId,
      items,
      totals,
      address: {
        fullName: String(address.fullName).trim(),
        line1: String(address.line1).trim(),
        line2: String(address.line2 || '').trim(),
        city: String(address.city).trim(),
        state: String(address.state).trim(),
        pincode: String(address.pincode).trim(),
        phone: String(address.phone || '').trim(),
      },
      payment: { method, label: label || method.toUpperCase() },
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    if (dbMode() === 'mongo') {
      const doc = await Order.create(baseOrder);
      const order = doc.toObject();
      return res.status(201).json({ order: { ...order, id: order.orderId } });
    }

    const order = saveMemoryOrder({ ...baseOrder, id: baseOrder.orderId });
    return res.status(201).json({ order, mode: 'mock' });
  } catch (error) {
    // handle duplicate requestId race in mongo
    if (error?.code === 11000 && req.body?.requestId) {
      const existing = await Order.findOne({ requestId: req.body.requestId }).lean();
      if (existing) return res.status(200).json({ order: { ...existing, id: existing.orderId } });
    }
    console.error('[offscript] createOrder error', error);
    return res.status(500).json({ message: 'Could not place the order. Please try again.' });
  }
}

export async function getOrderById(req, res) {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ message: 'Order ID is required.' });

    if (dbMode() === 'mongo') {
      const order = await Order.findOne({ $or: [{ orderId: id }, { _id: mongoose.isValidObjectId(id) ? id : null }] }).lean();
      if (!order) return res.status(404).json({ message: 'Order not found.' });
      return res.json({ order: { ...order, id: order.orderId } });
    }

    const order = findMemoryOrder(id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    return res.json({ order, mode: 'mock' });
  } catch (error) {
    console.error('[offscript] getOrder error', error);
    return res.status(500).json({ message: 'Could not fetch the order.' });
  }
}
