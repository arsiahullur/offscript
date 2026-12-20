import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import {
  evaluateCoupon,
  formatCouponExpiry,
  formatINR,
  getBestOffer,
  normalizeCouponCode,
} from '../utils/pricing.js';
import { ArrowIcon } from '../components/Icons.jsx';

export default function Coupons() {
  const { state, totals, dispatch, showToast } = useShop();
  const navigate = useNavigate();
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState('');

  const evaluated = useMemo(
    () =>
      state.coupons.map((coupon) => ({
        coupon,
        result: evaluateCoupon(coupon.code, totals.subtotal, state.coupons),
      })),
    [state.coupons, totals.subtotal],
  );

  const available = evaluated.filter(({ result }) => result.eligible);
  const unavailable = evaluated.filter(({ result }) => !result.eligible);
  const best = getBestOffer(totals.subtotal, state.coupons);

  const nearestUnlock = unavailable
    .filter(({ result }) => !result.expired && result.shortfall > 0)
    .sort((a, b) => a.result.shortfall - b.result.shortfall)[0];

  const apply = (code) => {
    const normalized = normalizeCouponCode(code);
    if (!normalized) {
      setManualError('Enter a coupon code.');
      return;
    }
    if (state.appliedCoupon === normalized) {
      setManualError(`${normalized} is already applied.`);
      return;
    }

    const result = evaluateCoupon(normalized, totals.subtotal, state.coupons);
    if (!result.eligible) {
      setManualError(result.reason);
      return;
    }

    dispatch({ type: 'APPLY_COUPON', payload: { code: normalized } });
    showToast(`${normalized} applied. You save ${formatINR(result.discount)}.`);
    navigate('/bag');
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    apply(manualCode);
  };

  const renderCoupon = ({ coupon, result }, index) => {
    const isApplied = state.appliedCoupon === coupon.code;
    const title = coupon.type === 'percent'
      ? `${coupon.value}% off · up to ${formatINR(coupon.maxDiscount)}`
      : `Flat ${formatINR(coupon.value)} off`;

    return (
      <article className={`coupon-card${isApplied ? ' is-applied' : ''}`} key={coupon.code}>
        <div className="coupon-card-left">
          <span className="coupon-index">{String(index + 1).padStart(2, '0')}</span>
          <div>
            <div className="coupon-card-top">
              <h3>{coupon.code}</h3>
              <span className={`coupon-status${result.eligible ? ' is-available' : ''}`}>
                {isApplied ? 'Applied' : result.eligible ? 'Available' : result.expired ? 'Expired' : 'Locked'}
              </span>
            </div>
            <p className="coupon-title">{title}</p>
            <p className="coupon-description">{coupon.description}</p>
            <div className="coupon-meta">
              <span>Min. order {formatINR(coupon.minOrder)}</span>
              <span>Ends {formatCouponExpiry(coupon.expiresOn)}</span>
              <span>{coupon.tag}</span>
            </div>
            {!result.eligible && (
              <p className="coupon-reason" role="status">{result.reason}</p>
            )}
            {result.eligible && (
              <p className="coupon-value">Saves you {formatINR(result.discount)} on this bag</p>
            )}
          </div>
        </div>
        <div className="coupon-card-action">
          <button
            type="button"
            className={`button ${isApplied ? 'button-outline' : 'button-dark'}`}
            disabled={isApplied || !result.eligible}
            onClick={() => apply(coupon.code)}
          >
            {isApplied ? 'Applied' : result.eligible ? 'Apply code' : 'Unavailable'}
            {result.eligible && !isApplied && <ArrowIcon size={16} />}
          </button>
        </div>
      </article>
    );
  };

  return (
    <main className="coupons-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Offers / The edit</p>
          <h1>COUPONS, NO CATCH.</h1>
        </div>
        <Link to="/bag" className="text-button">Back to bag <ArrowIcon size={16} /></Link>
      </div>

      <section className="best-offer" aria-label="Best offer for your bag">
        <div>
          <p className="eyebrow">Best offer for your bag</p>
          {best ? (
            <>
              <h2>{best.coupon.code} <span>− {formatINR(best.discount)}</span></h2>
              <p>{best.coupon.title}. Applied to a subtotal of {formatINR(totals.subtotal)}.</p>
            </>
          ) : (
            <>
              <h2>Not unlocked yet</h2>
              <p>
                {nearestUnlock
                  ? `Add ${formatINR(nearestUnlock.result.shortfall)} more to unlock ${nearestUnlock.coupon.code}.`
                  : 'Add something to your bag to see the best offer.'}
              </p>
            </>
          )}
        </div>
        {best && (
          <button
            type="button"
            className="button button-lime"
            onClick={() => apply(best.coupon.code)}
            disabled={state.appliedCoupon === best.coupon.code}
          >
            {state.appliedCoupon === best.coupon.code ? 'Already applied' : 'Apply best offer'}
            {state.appliedCoupon !== best.coupon.code && <ArrowIcon size={16} />}
          </button>
        )}
      </section>

      <section className="manual-coupon" aria-labelledby="manual-coupon-title">
        <div>
          <p className="eyebrow">Have a code?</p>
          <h2 id="manual-coupon-title">ENTER IT HERE.</h2>
          <p>Codes are case-insensitive. Only one coupon can be active at a time.</p>
        </div>
        <form onSubmit={handleManualSubmit} noValidate>
          <label className="sr-only" htmlFor="coupon-code">Coupon code</label>
          <div className="manual-input-row">
            <input
              id="coupon-code"
              type="text"
              value={manualCode}
              placeholder="e.g. OFF200"
              autoComplete="off"
              aria-invalid={Boolean(manualError)}
              aria-describedby={manualError ? 'coupon-error' : undefined}
              onChange={(event) => {
                setManualCode(event.target.value);
                setManualError('');
              }}
            />
            <button type="submit" className="button button-dark">Apply</button>
          </div>
          {manualError && <p className="form-error" id="coupon-error" role="alert">{manualError}</p>}
        </form>
      </section>

      <div className="coupon-section-head">
        <p className="eyebrow">Available for you</p>
        <span>{available.length} of {evaluated.length}</span>
      </div>
      <div className="coupon-list">
        {available.length ? available.map(renderCoupon) : (
          <p className="coupon-empty">No coupons are unlocked for this bag yet.</p>
        )}
      </div>

      <div className="coupon-section-head is-muted">
        <p className="eyebrow">Not available right now</p>
        <span>{unavailable.length}</span>
      </div>
      <div className="coupon-list">
        {unavailable.length ? unavailable.map(renderCoupon) : (
          <p className="coupon-empty">Everything is unlocked. Nice bag.</p>
        )}
      </div>

      <div className="coupon-page-footer">
        <Link to="/bag" className="button button-outline">Back to bag <ArrowIcon size={16} /></Link>
      </div>
    </main>
  );
}
