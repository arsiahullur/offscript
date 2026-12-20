import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { formatINR, formatVariant, getCartItemKey } from '../utils/pricing.js';
import {
  detectCardNetwork,
  formatCardNumber,
  formatExpiry,
  validateAddress,
  validateCardNumber,
  validateCvv,
  validateExpiry,
  validateUpiId,
} from '../utils/validation.js';
import PriceSummary from '../components/PriceSummary.jsx';
import { ArrowIcon } from '../components/Icons.jsx';

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'];
const QUICK_BANKS = ['SBI', 'HDFC Bank', 'ICICI Bank', 'Axis Bank'];
const ALL_BANKS = [
  'SBI',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Canara Bank',
  'IndusInd Bank',
  'Yes Bank',
  'IDFC First Bank',
  'Union Bank of India',
  'Other banks',
];

const EMPTY_ADDRESS = {
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  phone: '',
};

function AddressField({ label, name, value, error, onChange, autoComplete, inputMode }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        name={name}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      {error && <small className="form-error" id={`${name}-error`}>{error}</small>}
    </label>
  );
}

export default function Checkout() {
  const { state, totals, selectedAddress, dispatch, showToast, placeOrder } = useShop();
  const { user, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [addressMode, setAddressMode] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [addressErrors, setAddressErrors] = useState({});
  const [card, setCard] = useState({ name: '', number: '', expiry: '', cvv: '' });

  const { payment, processing, paymentError } = state;
  const codAvailable = totals.payable < 5000;

  useEffect(() => {
    if (!codAvailable && payment.method === 'cod') {
      dispatch({ type: 'SET_PAYMENT', payload: { method: '' } });
      showToast('Cash on Delivery is unavailable for orders of â‚¹5,000 or more.', 'error');
    }
  }, [codAvailable, payment.method, dispatch, showToast]);

  const upiValidation = useMemo(() => validateUpiId(payment.upiId), [payment.upiId]);
  const upiValid = Boolean(payment.upiApp) || upiValidation.valid;
  const upiError = payment.upiId && !upiValidation.valid ? upiValidation.message : '';

  const cardNumberResult = useMemo(() => validateCardNumber(card.number), [card.number]);
  const expiryResult = useMemo(() => validateExpiry(card.expiry), [card.expiry]);
  const cvvResult = useMemo(() => validateCvv(card.cvv), [card.cvv]);
  const cardNetwork = detectCardNetwork(card.number);
  const cardValid =
    Boolean(card.name.trim()) && cardNumberResult.valid && expiryResult.valid && cvvResult.valid;
  const netBankingValid = Boolean(payment.bank);
  const addressValid = Boolean(selectedAddress && validateAddress(selectedAddress).valid);

  const methodValid =
    payment.method === 'upi'
      ? upiValid
      : payment.method === 'card'
        ? cardValid
        : payment.method === 'netbanking'
          ? netBankingValid
          : payment.method === 'cod'
            ? codAvailable
            : false;

  const canPay = addressValid && methodValid && !processing && !totals.isEmpty && (!isFirebaseConfigured || Boolean(user));

  const setPaymentField = (payload) => dispatch({ type: 'SET_PAYMENT', payload });

  const openAddressForm = (mode) => {
    setAddressMode(mode);
    setAddressErrors({});
    setAddressForm(mode === 'edit' && selectedAddress ? { ...selectedAddress } : EMPTY_ADDRESS);
  };

  const saveAddress = (event) => {
    event.preventDefault();
    const result = validateAddress(addressForm);
    if (!result.valid) {
      setAddressErrors(result.errors);
      return;
    }
    const payload = { ...addressForm, line2: addressForm.line2.trim() };
    if (addressMode === 'edit' && selectedAddress) {
      dispatch({ type: 'UPDATE_ADDRESS', payload: { ...payload, id: selectedAddress.id } });
      showToast('Address updated.');
    } else {
      dispatch({ type: 'ADD_ADDRESS', payload });
      showToast('New address added.');
    }
    setAddressMode(null);
  };

  const handlePay = async () => {
    if (!canPay) return;

    let paymentLabel = '';
    if (payment.method === 'upi') {
      paymentLabel = payment.upiId ? `UPI Â· ${payment.upiId}` : `UPI Â· ${payment.upiApp}`;
    } else if (payment.method === 'card') {
      paymentLabel = `${cardNetwork} Â· â€¢â€¢â€¢â€¢ ${cardNumberResult.digits.slice(-4)}`;
    } else if (payment.method === 'netbanking') {
      paymentLabel = `Net Banking Â· ${payment.bank}`;
    } else {
      paymentLabel = 'Cash on Delivery';
    }

    const result = await placeOrder({
      paymentLabel,
      method: payment.method,
      upiId: payment.upiId,
    });

    if (result.ok) {
      setCard({ name: '', number: '', expiry: '', cvv: '' });
      navigate('/success', { replace: true });
    }
  };

  if (totals.isEmpty) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <p className="eyebrow">Checkout / 00 items</p>
          <h1>NOTHING TO CHECK OUT.</h1>
          <p>Your bag is empty. Add a piece or two, then come back.</p>
          <Link to="/" className="button button-dark">Shop the edit <ArrowIcon /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Almost yours</p>
          <h1>CHECKOUT.</h1>
        </div>
        <Link to="/bag" className="text-button">Back to bag <ArrowIcon size={16} /></Link>
      </div>

      <div className="checkout-layout">
        <div className="checkout-main">
          <section className="checkout-section" aria-labelledby="address-title">
            <div className="checkout-section-head">
              <div>
                <p className="eyebrow">01 / Delivery</p>
                <h2 id="address-title">WHERE IS IT GOING?</h2>
              </div>
              <div className="section-actions">
                <button type="button" className="text-button" onClick={() => openAddressForm('edit')}>Edit</button>
                <button type="button" className="text-button" onClick={() => openAddressForm('new')}>+ New address</button>
              </div>
            </div>

            {state.addresses.length > 1 && (
              <div className="address-chooser" role="radiogroup" aria-label="Saved addresses">
                {state.addresses.map((address) => (
                  <button
                    key={address.id}
                    type="button"
                    role="radio"
                    aria-checked={address.id === state.selectedAddressId}
                    className={`address-option${address.id === state.selectedAddressId ? ' is-selected' : ''}`}
                    onClick={() => dispatch({ type: 'SELECT_ADDRESS', payload: { id: address.id } })}
                  >
                    {address.fullName} Â· {address.city}
                  </button>
                ))}
              </div>
            )}

            {selectedAddress && (
              <div className="address-card">
                <div>
                  <p className="address-name">
                    {selectedAddress.fullName}
                    {selectedAddress.isMock && <span className="demo-tag">Demo address</span>}
                  </p>
                  <p>{selectedAddress.line1}</p>
                  {selectedAddress.line2 && <p>{selectedAddress.line2}</p>}
                  <p>{selectedAddress.city}, {selectedAddress.state} â€“ {selectedAddress.pincode}</p>
                  {selectedAddress.phone && <p className="address-phone">+91 {selectedAddress.phone}</p>}
                </div>
                <span className="address-check" aria-hidden="true">âœ“</span>
              </div>
            )}

            {addressMode && (
              <form className="address-form" onSubmit={saveAddress} noValidate>
                <div className="address-form-head">
                  <h3>{addressMode === 'edit' ? 'Edit address' : 'Add a new address'}</h3>
                  <button type="button" className="text-button" onClick={() => setAddressMode(null)}>Cancel</button>
                </div>
                <div className="field-grid">
                  <AddressField label="Full name" name="fullName" value={addressForm.fullName} error={addressErrors.fullName} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} autoComplete="name" />
                  <AddressField label="Mobile (optional)" name="phone" value={addressForm.phone} error={addressErrors.phone} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} inputMode="numeric" />
                  <div className="field-wide"><AddressField label="Street address" name="line1" value={addressForm.line1} error={addressErrors.line1} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} autoComplete="address-line1" /></div>
                  <div className="field-wide"><AddressField label="Area / landmark" name="line2" value={addressForm.line2} error={addressErrors.line2} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} autoComplete="address-line2" /></div>
                  <AddressField label="City" name="city" value={addressForm.city} error={addressErrors.city} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} autoComplete="address-level2" />
                  <AddressField label="State" name="state" value={addressForm.state} error={addressErrors.state} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} autoComplete="address-level1" />
                  <AddressField label="PIN code" name="pincode" value={addressForm.pincode} error={addressErrors.pincode} onChange={(key, value) => setAddressForm((current) => ({ ...current, [key]: value }))} inputMode="numeric" />
                </div>
                <button type="submit" className="button button-dark">Save address</button>
              </form>
            )}
          </section>

          <section className="checkout-section" aria-labelledby="payment-title">
            <div className="checkout-section-head">
              <div>
                <p className="eyebrow">02 / Payment</p>
                <h2 id="payment-title">HOW WOULD YOU LIKE TO PAY?</h2>
              </div>
            </div>

            <p className="mock-notice">
              This is a mock checkout. No real payment gateway is used and no card details are stored.
            </p>
            {isFirebaseConfigured && !user && (
              <p className="form-error" role="alert">
                Please <Link to="/login" state={{ from: '/checkout' }}>sign in</Link> to place and save your order to your account.
              </p>
            )}

            <fieldset className="payment-methods">
              <legend className="sr-only">Payment method</legend>
              <div className="method-tabs">
                {[
                  { id: 'upi', label: 'UPI' },
                  { id: 'card', label: 'Card' },
                  { id: 'netbanking', label: 'Net Banking' },
                  { id: 'cod', label: 'Cash on Delivery' },
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    className={`method-tab${payment.method === method.id ? ' is-active' : ''}`}
                    aria-pressed={payment.method === method.id}
                    disabled={method.id === 'cod' && !codAvailable}
                    onClick={() => setPaymentField({ method: method.id })}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {payment.method === 'upi' && (
                <div className="payment-panel">
                  <p className="panel-label">Choose an app</p>
                  <div className="upi-apps">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app}
                        type="button"
                        className={`upi-app${payment.upiApp === app ? ' is-selected' : ''}`}
                        aria-pressed={payment.upiApp === app}
                        onClick={() => setPaymentField({ upiApp: app, upiId: '' })}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                  <p className="panel-or">or enter a UPI ID</p>
                  <label className="field">
                    <span>UPI ID</span>
                    <input
                      type="text"
                      value={payment.upiId}
                      placeholder="name@bank"
                      autoComplete="off"
                      aria-invalid={Boolean(upiError)}
                      onChange={(event) => setPaymentField({ upiId: event.target.value, upiApp: '' })}
                    />
                  </label>
                  {upiError && <p className="form-error" role="alert">{upiError}</p>}
                  <p className="field-help">Test a failed payment with <code>fail@upi</code>.</p>
                </div>
              )}

              {payment.method === 'card' && (
                <div className="payment-panel">
                  <div className="panel-split">
                    <label className="field">
                      <span>Cardholder name</span>
                      <input
                        type="text"
                        value={card.name}
                        placeholder="Name on card"
                        autoComplete="cc-name"
                        onChange={(event) => setCard((current) => ({ ...current, name: event.target.value }))}
                      />
                    </label>
                    <div className="network-badge">Detected: <strong>{cardNetwork}</strong></div>
                  </div>
                  <label className="field">
                    <span>Card number</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={card.number}
                      placeholder="4242 4242 4242 4242"
                      autoComplete="cc-number"
                      aria-invalid={Boolean(card.number && !cardNumberResult.valid)}
                      onChange={(event) => setCard((current) => ({ ...current, number: formatCardNumber(event.target.value) }))}
                    />
                  </label>
                  {card.number && !cardNumberResult.valid && <p className="form-error" role="alert">{cardNumberResult.message}</p>}
                  <div className="field-grid two-cols">
                    <label className="field">
                      <span>Expiry (MM/YY)</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={card.expiry}
                        placeholder="MM/YY"
                        autoComplete="cc-exp"
                        aria-invalid={Boolean(card.expiry && !expiryResult.valid)}
                        onChange={(event) => setCard((current) => ({ ...current, expiry: formatExpiry(event.target.value) }))}
                      />
                      {card.expiry && !expiryResult.valid && <small className="form-error">{expiryResult.message}</small>}
                    </label>
                    <label className="field">
                      <span>CVV</span>
                      <input
                        type="password"
                        inputMode="numeric"
                        value={card.cvv}
                        placeholder="â€¢â€¢â€¢"
                        autoComplete="cc-csc"
                        maxLength={4}
                        aria-invalid={Boolean(card.cvv && !cvvResult.valid)}
                        onChange={(event) => setCard((current) => ({ ...current, cvv: event.target.value.replace(/\D/g, '').slice(0, 4) }))}
                      />
                      {card.cvv && !cvvResult.valid && <small className="form-error">{cvvResult.message}</small>}
                    </label>
                  </div>
                  <p className="field-help">Try a test number like 4242 4242 4242 4242. Nothing is sent anywhere.</p>
                </div>
              )}

              {payment.method === 'netbanking' && (
                <div className="payment-panel">
                  <p className="panel-label">Popular banks</p>
                  <div className="bank-quick">
                    {QUICK_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        className={`bank-chip${payment.bank === bank ? ' is-selected' : ''}`}
                        aria-pressed={payment.bank === bank}
                        onClick={() => setPaymentField({ bank })}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                  <label className="field">
                    <span>All banks</span>
                    <select
                      value={payment.bank}
                      onChange={(event) => setPaymentField({ bank: event.target.value })}
                    >
                      <option value="">Select your bank</option>
                      {ALL_BANKS.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {payment.method === 'cod' && (
                <div className="payment-panel">
                  <p className="cod-copy">Pay with cash when your order arrives. No online steps needed.</p>
                  {!codAvailable && (
                    <p className="form-error">Cash on Delivery is unavailable for orders of â‚¹5,000 or more.</p>
                  )}
                </div>
              )}
            </fieldset>

            {paymentError && (
              <div className="payment-error" role="alert">
                <strong>Payment not completed.</strong>
                <span>{paymentError}</span>
              </div>
            )}
          </section>
        </div>

        <aside className="checkout-summary">
          <div className="checkout-items">
            <p className="eyebrow">In your bag</p>
            {totals.items.map((item) => (
              <div className="checkout-item" key={getCartItemKey(item)}>
                <div className="checkout-item-image">
                  <img src={item.product.image} alt="" className={item.product.imageFit === 'contain' ? 'fit-contain' : ''} />
                </div>
                <div>
                  <p className="checkout-item-name">{item.product.name}</p>
                  <p className="checkout-item-variant">Qty {item.quantity} Â· {formatVariant(item.variant, item.product)}</p>
                </div>
                <strong>{formatINR(item.lineSubtotal)}</strong>
              </div>
            ))}
          </div>

          <PriceSummary
            totals={totals}
            appliedCoupon={state.appliedCoupon}
            onRemoveCoupon={() => {
              dispatch({ type: 'REMOVE_COUPON' });
              showToast('Coupon removed.', 'error');
            }}
          />

          <button
            type="button"
            className="button button-lime checkout-pay"
            disabled={!canPay}
            onClick={handlePay}
          >
            {processing ? 'Processing paymentâ€¦' : `Pay ${formatINR(totals.payable)}`}
            {!processing && <ArrowIcon size={16} />}
          </button>
          <p className="secure-note">Mock payment only Â· You will not be charged</p>
        </aside>
      </div>

      <div className="mobile-pay-bar">
        <div>
          <span className="eyebrow">Payable</span>
          <strong>{formatINR(totals.payable)}</strong>
        </div>
        <button
          type="button"
          className="button button-lime"
          disabled={!canPay}
          onClick={handlePay}
        >
          {processing ? 'Processingâ€¦' : `Pay ${formatINR(totals.payable)}`}
        </button>
      </div>
    </main>
  );
}




