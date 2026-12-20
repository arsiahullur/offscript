import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  addDoc,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase.js';
import { PRODUCTS } from '../data/products.js';
import { COUPONS } from '../data/coupons.js';

function requireDb() {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  return db;
}

export async function fetchProductsFromFirestore() {
  const database = requireDb();
  const snap = await getDocs(collection(database, 'products'));
  if (snap.empty) return PRODUCTS;
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchCouponsFromFirestore() {
  const database = requireDb();
  const snap = await getDocs(collection(database, 'coupons'));
  if (snap.empty) return COUPONS;
  return snap.docs.map((d) => ({ code: d.id, ...d.data() }));
}

export async function loadUserCart(uid) {
  const database = requireDb();
  const ref = doc(database, 'carts', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data();
}

export async function saveUserCart(uid, cart, appliedCoupon) {
  const database = requireDb();
  const ref = doc(database, 'carts', uid);
  await setDoc(ref, {
    uid,
    items: cart,
    appliedCoupon: appliedCoupon || null,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function createOrderInFirestore({ uid, requestId, items, totals, address, payment }) {
  const database = requireDb();
  // idempotency by requestId per user
  if (requestId) {
    const q = query(collection(database, 'orders'), where('requestId', '==', requestId), where('userId', '==', uid || null), limit(1));
    const existing = await getDocs(q);
    if (!existing.empty) {
      const d = existing.docs[0];
      return { id: d.id, ...d.data() };
    }
  }

  const orderId = `OS${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const payload = {
    orderId,
    requestId: requestId || null,
    userId: uid || null,
    items,
    totals,
    address,
    payment,
    status: 'confirmed',
    createdAt: serverTimestamp(),
    createdAtClient: new Date().toISOString(),
  };
  const ref = await addDoc(collection(database, 'orders'), payload);
  return { id: ref.id, ...payload, createdAt: payload.createdAtClient };
}

export async function getOrderFromFirestore(orderId) {
  const database = requireDb();
  // try by orderId field
  const q = query(collection(database, 'orders'), where('orderId', '==', orderId), limit(1));
  const snap = await getDocs(q);
  if (!snap.empty) {
    const d = snap.docs[0];
    const data = d.data();
    return { id: d.id, ...data, createdAt: data.createdAtClient || data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString() };
  }
  // fallback by doc id
  const ref = doc(database, 'orders', orderId);
  const direct = await getDoc(ref);
  if (!direct.exists()) return null;
  const data = direct.data();
  return { id: direct.id, ...data, createdAt: data.createdAtClient || data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString() };
}
