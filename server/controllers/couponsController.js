import { evaluateCoupon } from '../../client/src/utils/pricing.js';
import { coupons } from '../data/mockData.js';

export function getCoupons(_req, res) {
  res.status(200).json({
    success: true,
    count: coupons.length,
    coupons,
  });
}

export function validateCoupon(req, res) {
  const { code, subtotal } = req.body || {};
  const result = evaluateCoupon(code, Number(subtotal) || 0, coupons);
  res.status(200).json({ success: true, ...result });
}
