import { formatINR } from '../utils/pricing.js';

export default function PriceSummary({ totals, appliedCoupon, onRemoveCoupon, title = 'Order summary' }) {
  return (
    <section className="price-summary" aria-label={title}>
      <div className="summary-head">
        <p className="eyebrow">The numbers</p>
        <h2>{title}</h2>
      </div>

      <dl className="summary-lines">
        <div>
          <dt>Total MRP</dt>
          <dd>{formatINR(totals.totalMrp)}</dd>
        </div>
        <div className="is-discount">
          <dt>Product discount</dt>
          <dd>− {formatINR(totals.productDiscount)}</dd>
        </div>
        <div>
          <dt>Product subtotal</dt>
          <dd>{formatINR(totals.subtotal)}</dd>
        </div>
        <div className={totals.couponDiscount ? 'is-discount' : ''}>
          <dt>Coupon discount {appliedCoupon && <span className="coupon-inline">{appliedCoupon}</span>}</dt>
          <dd>{totals.couponDiscount ? `− ${formatINR(totals.couponDiscount)}` : '—'}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>{totals.isEmpty ? '—' : totals.freeDelivery ? <span className="free-text">FREE</span> : formatINR(totals.deliveryFee)}</dd>
        </div>
      </dl>

      {!totals.isEmpty && (
        <p className="delivery-note" aria-live="polite">
          {totals.freeDelivery
            ? 'Free delivery unlocked. Nice.'
            : `Add ${formatINR(totals.freeDeliveryRemaining)} more for free delivery.`}
        </p>
      )}

      {appliedCoupon && (
        <button type="button" className="text-button remove-coupon" onClick={onRemoveCoupon}>
          Remove coupon
        </button>
      )}

      <div className="summary-total">
        <span>Amount payable</span>
        <strong>{formatINR(totals.payable)}</strong>
      </div>

      <div className="summary-savings">
        <span>Total savings</span>
        <strong>{formatINR(totals.totalSavings)}</strong>
      </div>
    </section>
  );
}
