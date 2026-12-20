import { seedCoupons } from '../data/catalogue.js';

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase();
}

function isExpired(coupon, now = new Date()) {
  const end = new Date(`${coupon.expiresOn}T23:59:59`);
  return !Number.isNaN(end.getTime()) && now > end;
}

function evaluate(code, subtotal, now = new Date()) {
  const normalized = normalizeCode(code);
  const amount = Math.max(0, Number(subtotal) || 0);
  if (!normalized) return { code: normalized, eligible: false, discount: 0, reason: 'Enter a coupon code.' };
  const coupon = seedCoupons.find((entry) => entry.code === normalized);
  if (!coupon) return { code: normalized, eligible: false, discount: 0, reason: `\"${normalized}\" is not a valid coupon.` };
  if (isExpired(coupon, now)) return { code: normalized, coupon, eligible: false, discount: 0, reason: `${normalized} has expired.` };
  if (amount < coupon.minOrder) {
    const shortfall = coupon.minOrder - amount;
    return { code: normalized, coupon, eligible: false, discount: 0, shortfall, reason: `Add ₹${shortfall.toLocaleString('en-IN')} more to use ${normalized}.` };
  }
  const raw = coupon.type === 'percent' ? (amount * coupon.value) / 100 : coupon.value;
  const capped = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
  const discount = Math.min(amount, Math.max(0, Math.round(capped)));
  return { code: normalized, coupon, eligible: true, discount, shortfall: 0, reason: '' };
}

export function getCoupons(req, res) {
  res.json({ coupons: seedCoupons });
}

export function validateCoupon(req, res) {
  const code = normalizeCode(req.body?.code);
  const subtotal = Number(req.body?.subtotal || 0);
  const result = evaluate(code, subtotal);
  res.json(result);
}

export { evaluate as evaluateCoupon };
