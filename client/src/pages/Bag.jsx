import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { formatINR, formatVariant, getCartItemKey } from '../utils/pricing.js';
import PriceSummary from '../components/PriceSummary.jsx';
import VariantSelector from '../components/VariantSelector.jsx';
import { ArrowIcon, MinusIcon, PlusIcon, CloseIcon } from '../components/Icons.jsx';

function BagImage({ item }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="bag-image-fallback" role="img" aria-label={item.product.alt}>
        OFFSCRIPT
      </div>
    );
  }
  return (
    <img
      src={item.product.imageUrl || item.product.image}
      alt={item.product.alt}
      className={item.product.imageFit === 'contain' ? 'fit-contain' : ''}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}

export default function Bag() {
  const { state, totals, dispatch, showToast } = useShop();
  const [changingItem, setChangingItem] = useState(null);

  const updateQuantity = (item, nextQuantity) => {
    dispatch({
      type: 'UPDATE_QTY',
      payload: { key: getCartItemKey(item), quantity: nextQuantity },
    });
  };

  const removeItem = (item) => {
    dispatch({ type: 'REMOVE_ITEM', payload: { key: getCartItemKey(item) } });
    showToast(`${item.product.name} removed from your bag.`, 'error');
  };

  const handleVariantChange = (variant) => {
    dispatch({
      type: 'CHANGE_VARIANT',
      payload: { oldKey: getCartItemKey(changingItem), variant },
    });
    showToast('Variant updated.');
    setChangingItem(null);
  };

  const removeCoupon = () => {
    dispatch({ type: 'REMOVE_COUPON' });
    showToast('Coupon removed.', 'error');
  };

  if (totals.isEmpty) {
    return (
      <main className="bag-page">
        <div className="empty-bag">
          <div className="empty-bag-art" aria-hidden="true">
            <span className="empty-art-word">OFF</span>
            <span className="empty-art-circle" />
            <span className="empty-art-line" />
          </div>
          <p className="eyebrow">Your bag / 00 items</p>
          <h1>NOTHING IN HERE.<br />YET.</h1>
          <p className="empty-bag-copy">
            Good things take a little browsing. The edit is waiting.
          </p>
          <Link to="/" className="button button-dark">
            Shop now <ArrowIcon />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bag-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your selection</p>
          <h1>SHOPPING BAG<span className="heading-count">{totals.itemCount}</span></h1>
        </div>
        <Link to="/" className="text-button">Continue shopping <ArrowIcon size={16} /></Link>
      </div>

      <div className="bag-layout">
        <div className="bag-items">
          <div className="bag-items-head">
            <span>Item ({totals.itemCount})</span>
            <span>Price</span>
          </div>

          {totals.items.map((item) => {
            const itemKey = getCartItemKey(item);
            return (
              <article className="bag-item" key={itemKey}>
                <div className="bag-item-image">
                  <BagImage item={item} />
                </div>
                <div className="bag-item-details">
                  <div className="bag-item-top">
                    <div>
                      <p className="eyebrow">{item.product.brand} / {item.product.category}</p>
                      <h2>{item.product.name}</h2>
                      <p className="bag-variant">{formatVariant(item.variant, item.product)}</p>
                    </div>
                    <button
                      type="button"
                      className="icon-button remove-item"
                      onClick={() => removeItem(item)}
                      aria-label={`Remove ${item.product.name} from bag`}
                    >
                      <CloseIcon size={18} />
                    </button>
                  </div>

                  <div className="bag-item-bottom">
                    <div className="quantity-stepper" aria-label={`Quantity for ${item.product.name}`}>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label={`Decrease quantity of ${item.product.name}`}
                      >
                        <MinusIcon size={14} />
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        disabled={item.quantity >= 99}
                        aria-label={`Increase quantity of ${item.product.name}`}
                      >
                        <PlusIcon size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="text-button change-variant"
                      onClick={() => setChangingItem(item)}
                    >
                      Change variant
                    </button>

                    <div className="bag-item-price">
                      <strong>{formatINR(item.lineSubtotal)}</strong>
                      <s>{formatINR(item.lineMrp)}</s>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <div className="bag-coupon-strip">
            <div>
              <p className="eyebrow">Coupons</p>
              {state.appliedCoupon ? (
                <p>
                  <span className="coupon-pill">{state.appliedCoupon}</span>
                  <span className="coupon-saved">You save {formatINR(totals.couponDiscount)}</span>
                </p>
              ) : (
                <p>Have a code? Pick the best offer for this bag.</p>
              )}
            </div>
            <div className="bag-coupon-actions">
              {state.appliedCoupon && (
                <button type="button" className="text-button" onClick={removeCoupon}>Remove</button>
              )}
              <Link to="/coupons" className="button button-outline">
                {state.appliedCoupon ? 'Change coupon' : 'View coupons'} <ArrowIcon size={16} />
              </Link>
            </div>
          </div>
        </div>

        <aside className="bag-summary">
          <PriceSummary
            totals={totals}
            appliedCoupon={state.appliedCoupon}
            onRemoveCoupon={removeCoupon}
            title="Your total"
          />
          <Link to="/checkout" className="button button-lime summary-checkout">
            Proceed to checkout <ArrowIcon />
          </Link>
          <p className="secure-note">Secure mock checkout Â· No real payment is processed</p>
        </aside>
      </div>

      <div className="mobile-checkout-bar">
        <div>
          <span className="eyebrow">Amount payable</span>
          <strong>{formatINR(totals.payable)}</strong>
        </div>
        <Link to="/checkout" className="button button-lime">Checkout <ArrowIcon size={16} /></Link>
      </div>

      {changingItem && (
        <VariantSelector
          product={changingItem.product}
          initialVariant={changingItem.variant}
          onConfirm={handleVariantChange}
          onClose={() => setChangingItem(null)}
          confirmLabel="Save variant"
        />
      )}
    </main>
  );
}

