import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { calculateTotals } from '../../client/src/utils/pricing.js';
import { coupons, products } from '../data/mockData.js';
import { isDbConnected } from '../config/db.js';
import { Order } from '../models/Order.js';

const memoryOrders = new Map();

function generateOrderId() {
  return `OS${Date.now().toString(36).toUpperCase()}${randomBytes(3).toString('hex').toUpperCase()}`;
}

function pickAddress(address = {}) {
  return {
    fullName: String(address.fullName || '').slice(0, 120),
    line1: String(address.line1 || '').slice(0, 160),
    line2: String(address.line2 || '').slice(0, 160),
    city: String(address.city || '').slice(0, 80),
    state: String(address.state || '').slice(0, 80),
    pincode: String(address.pincode || '').slice(0, 10),
    phone: String(address.phone || '').slice(0, 15),
  };
}

function summaryOf(totals, couponCode) {
  return {
    totalMrp: totals.totalMrp,
    subtotal: totals.subtotal,
    productDiscount: totals.productDiscount,
    couponCode: couponCode || null,
    couponDiscount: totals.couponDiscount,
    deliveryFee: totals.deliveryFee,
    payable: totals.payable,
    totalSavings: totals.totalSavings,
  };
}

function toPublicOrder(order) {
  if (!order) return null;
  if (typeof order.toObject === 'function') {
    const object = order.toObject();
    return {
      ...object,
      id: object._id ? String(object._id) : object.orderId,
      _id: undefined,
      __v: undefined,
    };
  }
  return order;
}

export async function createOrder(req, res) {
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const address = pickAddress(body.address);
  const payment = {
    method: String(body.payment?.method || ''),
    label: String(body.payment?.label || '').slice(0, 120),
  };
  const requestId = body.requestId ? String(body.requestId).slice(0, 120) : null;
  const couponCode = body.totals?.couponCode || null;

  if (!rawItems.length) {
    return res.status(400).json({ success: false, message: 'An order needs at least one item.' });
  }
  if (!address.fullName || !address.line1 || !address.city || !address.pincode) {
    return res.status(400).json({ success: false, message: 'A valid delivery address is required.' });
  }
  if (!payment.method || !payment.label) {
    return res.status(400).json({ success: false, message: 'A payment method is required.' });
  }

  const cart = rawItems.map((item) => ({
    productId: item.productId,
    variant: item.variant || {},
    quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
  }));
  const totals = calculateTotals(cart, couponCode, products, coupons);

  if (totals.isEmpty) {
    return res.status(400).json({ success: false, message: 'No valid products were found in this order.' });
  }

  const orderData = {
    orderId: generateOrderId(),
    requestId,
    items: totals.items.map((item) => ({
      productId: item.productId,
      name: item.product?.name || '',
      variant: item.variant,
      quantity: item.quantity,
      price: item.unitPrice,
      mrp: item.unitMrp,
      image: item.product?.image || '',
    })),
    totals: summaryOf(totals, couponCode),
    address,
    payment,
    source: isDbConnected() ? 'mongodb' : 'memory-fallback',
  };

  if (requestId && isDbConnected()) {
    const existing = await Order.findOne({ requestId }).lean();
    if (existing) return res.status(200).json({ success: true, order: toPublicOrder(existing), reused: true });
  }
  if (requestId && memoryOrders.has(requestId)) {
    return res.status(200).json({ success: true, order: memoryOrders.get(requestId), reused: true });
  }

  if (isDbConnected()) {
    try {
      const saved = await Order.create(orderData);
      return res.status(201).json({ success: true, order: toPublicOrder(saved) });
    } catch (error) {
      if (error?.code === 11000 && requestId) {
        const existing = await Order.findOne({ requestId }).lean();
        if (existing) return res.status(200).json({ success: true, order: toPublicOrder(existing), reused: true });
      }
      console.error('[OFFSCRIPT] Could not save order:', error.message);
    }
  }

  const fallbackOrder = { ...orderData, id: orderData.orderId, createdAt: new Date().toISOString() };
  if (requestId) memoryOrders.set(requestId, fallbackOrder);
  return res.status(201).json({ success: true, order: fallbackOrder });
}

export async function getOrder(req, res) {
  const id = String(req.params.id || '');

  if (isDbConnected() && mongoose.isValidObjectId(id)) {
    const found = await Order.findById(id).lean();
    if (found) return res.status(200).json({ success: true, order: toPublicOrder(found) });
  }
  if (isDbConnected()) {
    const found = await Order.findOne({ orderId: id }).lean();
    if (found) return res.status(200).json({ success: true, order: toPublicOrder(found) });
  }

  const memoryOrder = Array.from(memoryOrders.values()).find(
    (order) => order.orderId === id || order.id === id,
  );
  if (memoryOrder) return res.status(200).json({ success: true, order: memoryOrder });

  return res.status(404).json({ success: false, message: 'Order not found.' });
}
