import { useState } from 'react';
import { formatINR } from '../utils/pricing.js';
import { ArrowIcon } from './Icons.jsx';

export default function ProductCard({ product, onSelect }) {
  const [imageFailed, setImageFailed] = useState(false);
  const discount = Math.round(((product.mrp - product.price) / product.mrp) * 100);

  return (
    <article className="product-card">
      <div className={`product-media${product.imageFit === 'contain' ? ' fit-contain' : ''}`}>
        {imageFailed ? (
          <div className="product-image-fallback" role="img" aria-label={product.alt}>
            <span>OFFSCRIPT</span>
            <strong>{product.category}</strong>
          </div>
        ) : (
          <img
            src={product.imageUrl || product.image}
            alt={product.alt}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        )}
        <span className="product-discount">-{discount}%</span>
        <span className="product-category">{product.category}</span>
      </div>

      <div className="product-info">
        <div className="product-meta">
          <span>{product.brand}</span>
          <span className="product-code">{product.id.slice(0, 3).toUpperCase()}-{product.id.length}</span>
        </div>
        <h3>{product.name}</h3>
        <div className="product-pricing">
          <strong>{formatINR(product.price)}</strong>
          <s>{formatINR(product.mrp)}</s>
        </div>
        <button type="button" className="product-add" onClick={() => onSelect(product)}>
          Select options <ArrowIcon size={16} />
        </button>
      </div>
    </article>
  );
}

