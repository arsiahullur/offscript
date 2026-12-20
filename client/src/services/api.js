import { isFirebaseConfigured } from './firebase.js';
import {
  fetchProductsFromFirestore,
  fetchCouponsFromFirestore,
  createOrderInFirestore,
  getOrderFromFirestore,
} from './firestore.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const LOCAL_ORDERS_KEY = 'offscript_orders_v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

function readLocalOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders.slice(-30)));
  } catch {
    // Storage can be unavailable in private mode; the in-memory order still works.
  }
}

function buildLocalOrder(payload, requestId) {
  const id = `OS${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return {
    id,
    orderId: id,
    requestId,
    items: payload.items,
    totals: payload.totals,
    address: payload.address,
    payment: payload.payment,
    createdAt: new Date().toISOString(),
    source: 'local-fallback',
  };
}

export async function fetchProducts() {
  if (isFirebaseConfigured) {
    try {
      const products = await fetchProductsFromFirestore();
      if (Array.isArray(products) && products.length) return products;
    } catch {
      // fall through to API/local
    }
  }
  try {
    const data = await request('/products');
    return Array.isArray(data?.products) ? data.products : [];
  } catch {
    return [];
  }
}

export async function fetchCoupons() {
  if (isFirebaseConfigured) {
    try {
      const coupons = await fetchCouponsFromFirestore();
      if (Array.isArray(coupons) && coupons.length) return coupons;
    } catch {
      // fall through to API/local
    }
  }
  try {
    const data = await request('/coupons');
    return Array.isArray(data?.coupons) ? data.coupons : [];
  } catch {
    return [];
  }
}

export async function validateCouponApi(code, subtotal) {
  return request('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}

/**
 * Creates an order. Priority: Firestore (when configured) -> local API -> local fallback.
 * No real payment is processed.
 */
export async function createOrder(payload) {
  if (isFirebaseConfigured && payload?.userId) {
    try {
      const order = await createOrderInFirestore({
        uid: payload.userId,
        requestId: payload.requestId,
        items: payload.items,
        totals: payload.totals,
        address: payload.address,
        payment: payload.payment,
      });
      return order;
    } catch (err) {
      // fall back so checkout still works in demo mode
      console.warn('Firestore order create failed, falling back:', err?.message || err);
    }
  }

  try {
    const data = await request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.order;
  } catch (error) {
    const orders = readLocalOrders();
    if (payload.requestId) {
      const existing = orders.find((order) => order.requestId === payload.requestId);
      if (existing) return existing;
    }
    const order = buildLocalOrder(payload, payload.requestId);
    orders.push(order);
    writeLocalOrders(orders);
    return order;
  }
}

export async function getOrder(id) {
  if (isFirebaseConfigured) {
    try {
      const order = await getOrderFromFirestore(id);
      if (order) return order;
    } catch {
      // fallback
    }
  }
  try {
    const data = await request(`/orders/${encodeURIComponent(id)}`);
    return data.order;
  } catch {
    return readLocalOrders().find((order) => order.id === id || order.orderId === id) || null;
  }
}
