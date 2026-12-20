import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { PRODUCTS, PRODUCTS_BY_ID } from '../data/products.js';
import { COUPONS } from '../data/coupons.js';
import { calculateTotals, getCartItemKey, normalizeCouponCode } from '../utils/pricing.js';
import { isPaymentFailureTrigger, validateAddress } from '../utils/validation.js';
import { createOrder, fetchCoupons, fetchProducts } from '../services/api.js';
import { isFirebaseConfigured } from '../services/firebase.js';
import { loadUserCart, saveUserCart } from '../services/firestore.js';
import { useAuth } from './AuthContext.jsx';

const CART_KEY = 'offscript_cart_v1';
const COUPON_KEY = 'offscript_coupon_v1';
const ORDER_KEY = 'offscript_last_order_v1';

const MOCK_ADDRESS = {
  id: 'mock-riya',
  fullName: 'Riya Shah',
  line1: '24 Palm Grove Road',
  line2: 'Bandra West',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400050',
  phone: '9876543210',
  isMock: true,
};

const EMPTY_PAYMENT = {
  method: '',
  upiApp: '',
  upiId: '',
  bank: '',
};

const ShopContext = createContext(null);

function isValidVariant(product, variant) {
  if (!product) return false;
  return product.variants.every((group) => Boolean(variant?.[group.key]));
}

function normalizeVariant(product, variant = {}) {
  if (!product) return {};
  return product.variants.reduce((result, group) => {
    if (variant[group.key]) result[group.key] = variant[group.key];
    return result;
  }, {});
}

function sanitizeCart(rawCart, catalogue = PRODUCTS) {
  if (!Array.isArray(rawCart)) return [];
  const byId = Object.fromEntries((catalogue || PRODUCTS).map((p) => [p.id, p]));
  const merged = new Map();

  rawCart.forEach((item) => {
    const product = byId[item?.productId] || PRODUCTS_BY_ID[item?.productId];
    if (!product) return;
    const variant = normalizeVariant(product, item.variant);
    if (!isValidVariant(product, variant)) return;
    const quantity = Math.min(99, Math.max(1, Math.floor(Number(item.quantity) || 1)));
    const normalizedItem = { productId: product.id, variant, quantity };
    const key = getCartItemKey(normalizedItem);
    const existing = merged.get(key);
    if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
    else merged.set(key, normalizedItem);
  });

  return Array.from(merged.values());
}

function readPersisted(catalogue = PRODUCTS) {
  if (typeof window === 'undefined') return { cart: [], coupon: null, order: null };

  let cart = [];
  let coupon = null;
  let order = null;

  try {
    cart = sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY) || '[]'), catalogue);
  } catch {
    cart = [];
  }

  try {
    const storedCode = localStorage.getItem(COUPON_KEY);
    if (storedCode) {
      const code = normalizeCouponCode(storedCode);
      const result = calculateTotals(cart, code, catalogue, COUPONS);
      if (result.couponStatus?.eligible) coupon = code;
    }
  } catch {
    coupon = null;
  }

  try {
    const storedOrder = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
    if (storedOrder?.id || storedOrder?.orderId) order = storedOrder;
  } catch {
    order = null;
  }

  return { cart, coupon, order };
}

function initialState() {
  const persisted = readPersisted(PRODUCTS);
  return {
    catalogue: PRODUCTS,
    coupons: COUPONS,
    cart: persisted.cart,
    appliedCoupon: persisted.coupon,
    addresses: [MOCK_ADDRESS],
    selectedAddressId: MOCK_ADDRESS.id,
    payment: EMPTY_PAYMENT,
    order: persisted.order,
    processing: false,
    paymentError: '',
    requestId: null,
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_CATALOGUE':
      return { ...state, catalogue: action.payload };
    case 'SET_COUPONS':
      return { ...state, coupons: action.payload };
    case 'SET_CART':
      return { ...state, cart: action.payload };
    case 'SET_APPLIED_COUPON':
      return { ...state, appliedCoupon: action.payload || null };

    case 'ADD_ITEM': {
      const product = state.catalogue.find((entry) => entry.id === action.payload.productId);
      const variant = normalizeVariant(product, action.payload.variant);
      if (!isValidVariant(product, variant)) return state;

      const quantity = Math.min(99, Math.max(1, Math.floor(Number(action.payload.quantity) || 1)));
      const newItem = { productId: product.id, variant, quantity };
      const key = getCartItemKey(newItem);
      const index = state.cart.findIndex((item) => getCartItemKey(item) === key);

      if (index === -1) return { ...state, cart: [...state.cart, newItem] };
      const cart = [...state.cart];
      cart[index] = { ...cart[index], quantity: Math.min(99, cart[index].quantity + quantity) };
      return { ...state, cart };
    }

    case 'UPDATE_QTY': {
      const cart = state.cart.map((item) =>
        getCartItemKey(item) === action.payload.key
          ? { ...item, quantity: Math.min(99, Math.max(1, Math.floor(Number(action.payload.quantity) || 1))) }
          : item,
      );
      return { ...state, cart };
    }

    case 'REMOVE_ITEM':
      return { ...state, cart: state.cart.filter((item) => getCartItemKey(item) !== action.payload.key) };

    case 'CHANGE_VARIANT': {
      const index = state.cart.findIndex((item) => getCartItemKey(item) === action.payload.oldKey);
      if (index === -1) return state;

      const oldItem = state.cart[index];
      const product = state.catalogue.find((entry) => entry.id === oldItem.productId);
      const variant = normalizeVariant(product, action.payload.variant);
      if (!isValidVariant(product, variant)) return state;

      const newKey = getCartItemKey({ productId: oldItem.productId, variant });
      if (newKey === action.payload.oldKey) return state;

      const cart = [...state.cart];
      cart.splice(index, 1);
      const existingIndex = cart.findIndex((item) => getCartItemKey(item) === newKey);
      if (existingIndex >= 0) {
        cart[existingIndex] = {
          ...cart[existingIndex],
          quantity: Math.min(99, cart[existingIndex].quantity + oldItem.quantity),
        };
      } else {
        cart.splice(index, 0, { ...oldItem, variant, quantity: oldItem.quantity });
      }
      return { ...state, cart };
    }

    case 'APPLY_COUPON': {
      const code = normalizeCouponCode(action.payload.code);
      const result = calculateTotals(state.cart, code, state.catalogue, state.coupons);
      if (!code || !result.couponStatus?.eligible) return state;
      return { ...state, appliedCoupon: code };
    }

    case 'REMOVE_COUPON':
      return { ...state, appliedCoupon: null };

    case 'ADD_ADDRESS': {
      const address = { ...action.payload, id: `addr-${Date.now()}` };
      return {
        ...state,
        addresses: [...state.addresses, address],
        selectedAddressId: address.id,
      };
    }

    case 'UPDATE_ADDRESS':
      return {
        ...state,
        addresses: state.addresses.map((address) =>
          address.id === action.payload.id ? { ...address, ...action.payload, id: address.id } : address,
        ),
      };

    case 'SELECT_ADDRESS':
      return { ...state, selectedAddressId: action.payload.id };

    case 'SET_PAYMENT':
      return { ...state, payment: { ...state.payment, ...action.payload }, paymentError: '' };

    case 'PAYMENT_START':
      return {
        ...state,
        processing: true,
        paymentError: '',
        requestId: state.requestId || action.payload.requestId,
      };

    case 'PAYMENT_FAILURE':
      return { ...state, processing: false, paymentError: action.payload.message };

    case 'CLEAR_PAYMENT_ERROR':
      return { ...state, paymentError: '' };

    case 'ORDER_SUCCESS':
      return {
        ...state,
        order: action.payload.order,
        processing: false,
        paymentError: '',
        requestId: null,
        payment: EMPTY_PAYMENT,
      };

    case 'RESET_AFTER_SUCCESS':
      return {
        ...state,
        cart: [],
        appliedCoupon: null,
        order: null,
        payment: EMPTY_PAYMENT,
        processing: false,
        paymentError: '',
        requestId: null,
      };

    default:
      return state;
  }
}

export function ShopProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const processingRef = useRef(false);
  const { user } = useAuth();

  const totals = useMemo(
    () => calculateTotals(state.cart, state.appliedCoupon, state.catalogue, state.coupons),
    [state.cart, state.appliedCoupon, state.catalogue, state.coupons],
  );

  const selectedAddress = useMemo(
    () => state.addresses.find((address) => address.id === state.selectedAddressId) || null,
    [state.addresses, state.selectedAddressId],
  );

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage failures.
    }
  }, [state.cart]);

  useEffect(() => {
    try {
      if (state.appliedCoupon) localStorage.setItem(COUPON_KEY, state.appliedCoupon);
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      // Ignore storage failures.
    }
  }, [state.appliedCoupon]);

  useEffect(() => {
    try {
      if (state.order) localStorage.setItem(ORDER_KEY, JSON.stringify(state.order));
      else localStorage.removeItem(ORDER_KEY);
    } catch {
      // Ignore storage failures.
    }
  }, [state.order]);

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((products) => {
        if (active && products.length) dispatch({ type: 'SET_CATALOGUE', payload: products });
      })
      .catch(() => {});
    fetchCoupons()
      .then((coupons) => {
        if (active && coupons.length) dispatch({ type: 'SET_COUPONS', payload: coupons });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // When user signs in and Firebase is configured, load their saved cart from Firestore.
  useEffect(() => {
    let active = true;
    async function loadCart() {
      if (!isFirebaseConfigured || !user?.uid) return;
      try {
        const remote = await loadUserCart(user.uid);
        if (!active || !remote) return;
        const remoteCart = sanitizeCart(remote.items || [], state.catalogue);
        if (remoteCart.length) {
          dispatch({ type: 'SET_CART', payload: remoteCart });
          if (remote.appliedCoupon) {
            dispatch({ type: 'SET_APPLIED_COUPON', payload: normalizeCouponCode(remote.appliedCoupon) });
          }
          showToast('Your saved bag was restored.');
        }
      } catch {
        // ignore; local cart remains usable
      }
    }
    loadCart();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, state.catalogue]);

  // Persist cart to Firestore for signed-in users (in addition to localStorage).
  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) return;
    const t = window.setTimeout(() => {
      saveUserCart(user.uid, state.cart, state.appliedCoupon).catch(() => {});
    }, 400);
    return () => window.clearTimeout(t);
  }, [user?.uid, state.cart, state.appliedCoupon]);

  useEffect(() => {
    if (state.appliedCoupon && !totals.couponStatus?.eligible) {
      dispatch({ type: 'REMOVE_COUPON' });
      showToast('Coupon removed — your bag no longer meets its minimum.', 'error');
    }
  }, [state.appliedCoupon, totals.couponStatus?.eligible, showToast]);

  const placeOrder = useCallback(
    async ({ paymentLabel, method, upiId }) => {
      if (processingRef.current) return { ok: false, message: 'A payment is already in progress.' };
      if (!selectedAddress || !validateAddress(selectedAddress).valid) {
        return { ok: false, message: 'Please add a valid delivery address.' };
      }
      if (!method) return { ok: false, message: 'Please choose a payment method.' };
      if (totals.isEmpty) return { ok: false, message: 'Your bag is empty.' };

      processingRef.current = true;
      const requestId = state.requestId || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      dispatch({ type: 'PAYMENT_START', payload: { requestId } });

      await new Promise((resolve) => window.setTimeout(resolve, 1400));

      if (isPaymentFailureTrigger(method, upiId)) {
        processingRef.current = false;
        dispatch({
          type: 'PAYMENT_FAILURE',
          payload: { message: 'Payment could not be completed. Check the UPI ID and try again.' },
        });
        return { ok: false, message: 'Payment could not be completed.' };
      }

      const orderPayload = {
        requestId,
        userId: user?.uid || null,
        items: totals.items.map((item) => ({
          productId: item.productId,
          name: item.product?.name || '',
          variant: item.variant,
          quantity: item.quantity,
          price: item.unitPrice,
          mrp: item.unitMrp,
          image: item.product?.image || item.product?.imageUrl || '',
          imageFit: item.product?.imageFit || 'cover',
        })),
        totals: {
          totalMrp: totals.totalMrp,
          subtotal: totals.subtotal,
          productDiscount: totals.productDiscount,
          couponCode: state.appliedCoupon || null,
          couponDiscount: totals.couponDiscount,
          deliveryFee: totals.deliveryFee,
          payable: totals.payable,
          totalSavings: totals.totalSavings,
        },
        address: selectedAddress,
        payment: { method, label: paymentLabel },
      };

      try {
        const order = await createOrder(orderPayload);
        dispatch({ type: 'ORDER_SUCCESS', payload: { order } });
        processingRef.current = false;
        return { ok: true, order };
      } catch (error) {
        processingRef.current = false;
        dispatch({
          type: 'PAYMENT_FAILURE',
          payload: { message: error?.message || 'We could not place your order. Please try again.' },
        });
        return { ok: false, message: error?.message || 'Order failed.' };
      }
    },
    [selectedAddress, state.requestId, state.appliedCoupon, totals, user?.uid],
  );

  const value = useMemo(
    () => ({
      state,
      dispatch,
      totals,
      cartCount: totals.itemCount,
      selectedAddress,
      toast,
      showToast,
      placeOrder,
      resetAfterSuccess: () => dispatch({ type: 'RESET_AFTER_SUCCESS' }),
    }),
    [state, totals, selectedAddress, toast, showToast, placeOrder],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used inside a ShopProvider');
  return context;
}
