import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { formatINR, formatVariant } from '../utils/pricing.js';
import { ArrowIcon } from '../components/Icons.jsx';

function formatOrderDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

function formatDeliveryDate(date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export default function Success() {
  const { state, resetAfterSuccess } = useShop();
  const navigate = useNavigate();
  const order = state.order;

  if (!order) {
    return (
      <main className="success-page success-empty">
        <p className="eyebrow">Order confirmation</p>
        <h1>NO RECENT ORDER.</h1>
        <p>Place an order and the confirmation will show up right here.</p>
        <Link to="/" className="button button-dark">Shop the edit <ArrowIcon /></Link>
      </main>
    );
  }

  const createdAt = new Date(order.createdAt);
  const deliveryFrom = new Date(createdAt);
  deliveryFrom.setDate(deliveryFrom.getDate() + 4);
  const deliveryTo = new Date(createdAt);
  deliveryTo.setDate(deliveryTo.getDate() + 6);

  const handleContinue = () => {
    resetAfterSuccess();
    navigate('/', { replace: true });
  };

  const items = order.items || [];
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <main className="success-page">
      <section className="success-hero">
        <div className="success-animation" aria-hidden="true">
          <svg viewBox="0 0 96 96" fill="none">
            <circle className="success-circle" cx="48" cy="48" r="44" />
            <path className="success-check" d="m29 49 13 13 26-29" />
          </svg>
        </div>
        <p className="eyebrow">Order confirmed / {itemCount} items</p>
        <h1>THAT’S OFFICIALLY<br />YOURS.</h1>
        <p className="success-lead">
          Thanks for shopping OFFSCRIPT. We’re getting your pieces ready.
        </p>
        <button type="button" className="button button-dark success-cta" onClick={handleContinue}>
          Continue shopping <ArrowIcon />
        </button>
      </section>

      <section className="success-details" aria-label="Order details">
        <div className="success-detail-card">
          <p className="eyebrow">Order ID</p>
          <h2 className="order-id">{order.orderId || order.id}</h2>
          <p className="order-date">{formatOrderDate(order.createdAt)}</p>
        </div>
        <div className="success-detail-card">
          <p className="eyebrow">Amount paid</p>
          <h2>{formatINR(order.totals?.payable)}</h2>
          <p>{order.payment?.label || 'Mock payment'}</p>
        </div>
        <div className="success-detail-card">
          <p className="eyebrow">Estimated delivery</p>
          <h2>{formatDeliveryDate(deliveryFrom)} – {formatDeliveryDate(deliveryTo)}</h2>
          <p>4–6 days from order date</p>
        </div>
      </section>

      <section className="success-order" aria-labelledby="success-items-title">
        <div className="success-order-head">
          <div>
            <p className="eyebrow">What’s coming</p>
            <h2 id="success-items-title">YOUR PIECES.</h2>
          </div>
          <span>{itemCount} item{itemCount === 1 ? '' : 's'}</span>
        </div>

        <div className="success-items">
          {items.map((item, index) => (
            <article className="success-item" key={`${item.productId}-${index}`}>
              <div className="success-item-image">
                <img src={item.image} alt="" className={item.imageFit === 'contain' ? 'fit-contain' : ''} />
              </div>
              <div>
                <h3>{item.name}</h3>
                <p>Qty {item.quantity} · {formatVariant(item.variant)}</p>
              </div>
              <strong>{formatINR((item.price || 0) * item.quantity)}</strong>
            </article>
          ))}
        </div>

        <div className="success-address">
          <div>
            <p className="eyebrow">Delivering to</p>
            <p><strong>{order.address?.fullName}</strong></p>
            <p>{order.address?.line1}{order.address?.line2 ? `, ${order.address.line2}` : ''}</p>
            <p>{order.address?.city}, {order.address?.state} – {order.address?.pincode}</p>
          </div>
          <div className="success-total">
            <span>Total paid</span>
            <strong>{formatINR(order.totals?.payable)}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
