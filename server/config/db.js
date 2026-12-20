import mongoose from 'mongoose';

let memoryOrders = [];

export async function connectDb(uri) {
  if (!uri) {
    return { connected: false, mode: 'mock' };
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    return { connected: true, mode: 'mongo' };
  } catch (error) {
    console.warn('[offscript] MongoDB unavailable, using in-memory mock orders:', error.message);
    return { connected: false, mode: 'mock' };
  }
}

export function dbMode() {
  return mongoose.connection.readyState === 1 ? 'mongo' : 'mock';
}

export function saveMemoryOrder(order) {
  const existing = memoryOrders.find((entry) => entry.requestId && entry.requestId === order.requestId);
  if (existing) return existing;
  memoryOrders.push(order);
  if (memoryOrders.length > 200) memoryOrders = memoryOrders.slice(-200);
  return order;
}

export function findMemoryOrder(id) {
  return memoryOrders.find((entry) => entry.id === id || entry.orderId === id) || null;
}
