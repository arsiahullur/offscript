import { calculateTotals, evaluateCoupon, getBestOffer } from '../client/src/utils/pricing.js';
import { isPaymentFailureTrigger, validateCardNumber, validateExpiry, validateUpiId, validateAddress } from '../client/src/utils/validation.js';
import { PRODUCTS } from '../client/src/data/products.js';
import { COUPONS } from '../client/src/data/coupons.js';

function assert(name, cond) {
  if (!cond) throw new Error(`FAIL: ${name}`);
  console.log(`PASS: ${name}`);
}

const cart = [
  { productId: 'pace-sneakers', quantity: 1, variant: { size: '8', colour: 'White' } },
  { productId: 'orbit-hoops', quantity: 1, variant: { finish: 'Gold' } },
];
const totals = calculateTotals(cart, 'OFF200', PRODUCTS, COUPONS, new Date('2026-12-20'));
assert('sample total mrp', totals.totalMrp === 6298);
assert('sample subtotal', totals.subtotal === 4298);
assert('sample product discount', totals.productDiscount === 2000);
assert('sample coupon discount', totals.couponDiscount === 200);
assert('sample delivery free', totals.deliveryFee === 0 && totals.freeDelivery === true);
assert('sample payable', totals.payable === 4098);
assert('sample total savings', totals.totalSavings === 2200);

const boundary999 = calculateTotals([{ productId: 'daily-uniform-tee', quantity: 1, variant: { size: 'M', colour: 'Black' } }], null, PRODUCTS, COUPONS);
assert('999 boundary delivery charged', boundary999.subtotal === 999 && boundary999.deliveryFee === 49 && boundary999.freeDelivery === false);
const above999 = calculateTotals([{ productId: 'daily-uniform-tee', quantity: 1, variant: { size: 'M', colour: 'Black' } }, { productId: 'signet-ring', quantity: 1, variant: { size: '7', finish: 'Silver' } }], null, PRODUCTS, COUPONS);
assert('above 999 free delivery', above999.subtotal === 1698 && above999.deliveryFee === 0);

const ineligible = evaluateCoupon('STYLE300', 1200, COUPONS, new Date('2026-12-20'));
assert('coupon min order enforced', !ineligible.eligible && ineligible.shortfall === 2799);
const percentCap = evaluateCoupon('SCRIPT15', 5000, COUPONS, new Date('2026-12-20'));
assert('percent cap enforced', percentCap.eligible && percentCap.discount === 300);
const best = getBestOffer(4298, COUPONS, new Date('2026-12-20'));
assert('best offer selected is highest discount', best.discount === 300 && (best.code === 'STYLE300' || best.code === 'SCRIPT15'));

assert('upi valid', validateUpiId('name@bank').valid === true);
assert('upi invalid', validateUpiId('bad').valid === false);
assert('fail trigger', isPaymentFailureTrigger('upi', 'fail@upi') === true);
assert('card luhn valid', validateCardNumber('4242 4242 4242 4242').valid === true);
assert('card invalid', validateCardNumber('1234 5678 9012 3456').valid === false);
const exp = validateExpiry('12/29', new Date('2026-12-20'));
assert('expiry future', exp.valid === true);
const addr = validateAddress({fullName:'A', line1:'1', city:'C', state:'S', pincode:'400050', phone:''});
assert('address valid', addr.valid === true);

console.log('All logic tests passed.');
