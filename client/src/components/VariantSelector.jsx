import { useEffect, useRef, useState } from 'react';
import { formatINR } from '../utils/pricing.js';
import { CloseIcon } from './Icons.jsx';

export default function VariantSelector({
  product,
  initialVariant = {},
  onConfirm,
  onClose,
  confirmLabel = 'Add to bag',
}) {
  const [selected, setSelected] = useState({ ...initialVariant });
  const [error, setError] = useState('');
  const dialogRef = useRef(null);
  const firstOptionRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    firstOptionRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const selectOption = (groupKey, option) => {
    setSelected((current) => ({ ...current, [groupKey]: option }));
    setError('');
  };

  const handleConfirm = () => {
    const missing = product.variants.find((group) => !selected[group.key]);
    if (missing) {
      setError(`Please choose a ${missing.label.toLowerCase()} before continuing.`);
      const element = dialogRef.current?.querySelector(`[data-group="${missing.key}"] button`);
      element?.focus();
      return;
    }
    onConfirm(selected);
  };

  let optionIndex = 0;

  return (
    <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className="variant-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="variant-title"
        ref={dialogRef}
      >
        <button type="button" className="sheet-close icon-button" onClick={onClose} aria-label="Close variant selector">
          <CloseIcon />
        </button>

        <div className="sheet-product">
          <div className={`sheet-image-wrap${product.imageFit === 'contain' ? ' fit-contain' : ''}`}>
            <img src={product.imageUrl || product.image} alt={product.alt} className="sheet-image" loading="lazy" />
          </div>
          <div>
            <p className="eyebrow">{product.brand} / {product.category}</p>
            <h2 id="variant-title">{product.name}</h2>
            <p className="sheet-caption">{product.caption}</p>
            <p className="sheet-price">
              {formatINR(product.price)} <s>{formatINR(product.mrp)}</s>
            </p>
          </div>
        </div>

        <div className="variant-groups">
          {product.variants.map((group) => (
            <fieldset className="variant-group" key={group.key}>
              <legend>
                {group.label} <span className="required-note">Required</span>
              </legend>
              <div className="variant-options">
                {group.options.map((option) => {
                  optionIndex += 1;
                  const isSelected = selected[group.key] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      ref={optionIndex === 1 ? firstOptionRef : undefined}
                      data-group={group.key}
                      className={`variant-chip${isSelected ? ' is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => selectOption(group.key, option)}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="button" className="button button-lime sheet-confirm" onClick={handleConfirm}>
          {confirmLabel} Â· {formatINR(product.price)}
        </button>
      </section>
    </div>
  );
}

