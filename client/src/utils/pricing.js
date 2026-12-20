import { PRODUCTS, PRODUCTS_BY_ID } from '../data/products.js';
import { COUPONS } from '../data/coupons.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  return inrFormatter.format(Math.round(amount));
}

export function formatPlainINR(value) {
  return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
}

export function getCartItemKey(item) {
  if (!item?.productId) return '';
  const variant = item.variant || {};
  const suffix = Object.keys(variant)
    .sort()
    .map((key) => `${key}:${variant[key]}`)
    .join('|');
  return suffix ? `${item.productId}::${suffix}` : item.productId;
}

export function formatVariant(variant, product) {
  if (!variant || !Object.keys(variant).length) return '';
  return Object.entries(variant)
    .map(([key, value]) => {
      const group = product?.variants?.find((option) => option.key === key);
      const label = group?.label || key.replace(/^\w/, (character) => character.toUpperCase());
      return `${label}: ${value}`;
    })
    .join(' · ');
}

export function normalizeCouponCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function formatCouponExpiry(dateString) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T23:59:59`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function isCouponExpired(coupon, now = new Date()) {
  if (!coupon?.expiresOn) return false;
  const end = new Date(`${coupon.expiresOn}T23:59:59`);
  return !Number.isNaN(end.getTime()) && now.getTime() > end.getTime();
}

/**
 * Single source of truth for coupon eligibility and discount calculation.
 * Eligibility is based on the product subtotal (after MRP discount, before
 * coupon discount and delivery).
 */
export function evaluateCoupon(rawCode, subtotal, couponList = COUPONS, now = new Date()) {
  const code = normalizeCouponCode(rawCode);
  const amount = Math.max(0, Number(subtotal) || 0);

  if (!code) {
    return {
      code: '',
      coupon: null,
      eligible: false,
      discount: 0,
      reason: 'Enter a coupon code.',
      shortfall: 0,
      expired: false,
    };
  }

  const coupon = couponList.find((entry) => entry.code === code);

  if (!coupon) {
    return {
      code,
      coupon: null,
      eligible: false,
      discount: 0,
      reason: `“${code}” isn’t part of the OFFSCRIPT edit.`,
      shortfall: 0,
      expired: false,
    };
  }

  if (isCouponExpired(coupon, now)) {
    return {
      code,
      coupon,
      eligible: false,
      discount: 0,
      reason: `${code} expired on ${formatCouponExpiry(coupon.expiresOn)}.`,
      shortfall: 0,
      expired: true,
    };
  }

  if (amount <= 0) {
    return {
      code,
      coupon,
      eligible: false,
      discount: 0,
      reason: 'Add something to your bag before applying a coupon.',
      shortfall: coupon.minOrder,
      expired: false,
    };
  }

  if (amount < coupon.minOrder) {
    const shortfall = coupon.minOrder - amount;
    return {
      code,
      coupon,
      eligible: false,
      discount: 0,
      reason: `Add ${formatINR(shortfall)} more to use ${code}.`,
      shortfall,
      expired: false,
    };
  }

  const rawDiscount =
    coupon.type === 'percent' ? (amount * Number(coupon.value || 0)) / 100 : Number(coupon.value || 0);
  const cappedDiscount = coupon.maxDiscount ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount;
  const discount = Math.min(amount, Math.max(0, Math.round(cappedDiscount)));

  return {
    code,
    coupon,
    eligible: true,
    discount,
    reason: '',
    shortfall: 0,
    expired: false,
  };
}

/**
 * The single pricing engine used by the bag, coupons, checkout and success screens.
 */
export function calculateTotals(
  cart = [],
  couponCode = null,
  catalogue = PRODUCTS,
  couponList = COUPONS,
  now = new Date(),
) {
  const source = Array.isArray(catalogue) ? catalogue : PRODUCTS;
  const lookup = Object.fromEntries(source.map((product) => [product.id, product]));

  const items = cart.reduce((accumulator, item) => {
    const product = lookup[item.productId] || PRODUCTS_BY_ID[item.productId];
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    if (!product) return accumulator;

    accumulator.push({
      ...item,
      quantity,
      product,
      unitPrice: product.price,
      unitMrp: product.mrp,
      lineSubtotal: product.price * quantity,
      lineMrp: product.mrp * quantity,
    });
    return accumulator;
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalMrp = items.reduce((sum, item) => sum + item.lineMrp, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineSubtotal, 0);
  const productDiscount = Math.max(0, totalMrp - subtotal);
  const couponStatus = couponCode ? evaluateCoupon(couponCode, subtotal, couponList, now) : null;
  const couponDiscount = couponStatus?.eligible ? couponStatus.discount : 0;

  const freeDelivery = itemCount > 0 && subtotal > 999;
  const deliveryFee = itemCount > 0 && !freeDelivery ? 49 : 0;
  const freeDeliveryRemaining = itemCount > 0 && !freeDelivery ? Math.max(1, 1000 - subtotal) : 0;

  const payable = itemCount > 0 ? Math.max(0, subtotal - couponDiscount + deliveryFee) : 0;
  const totalSavings = productDiscount + couponDiscount;

  return {
    items,
    itemCount,
    totalMrp,
    subtotal,
    productDiscount,
    couponStatus,
    couponDiscount,
    deliveryFee,
    freeDelivery,
    freeDeliveryRemaining,
    payable,
    totalSavings,
    isEmpty: itemCount === 0,
  };
}

export function getBestOffer(subtotal, couponList = COUPONS, now = new Date()) {
  return couponList
    .map((coupon) => evaluateCoupon(coupon.code, subtotal, couponList, now))
    .filter((result) => result.eligible)
    .sort((a, b) => b.discount - a.discount || b.coupon.minOrder - a.coupon.minOrder)[0] || null;
}
