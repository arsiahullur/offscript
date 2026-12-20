import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES } from '../data/products.js';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import VariantSelector from '../components/VariantSelector.jsx';
import { ArrowIcon, SearchIcon } from '../components/Icons.jsx';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount-desc', label: 'Discount: high to low' },
  { value: 'discount-asc', label: 'Discount: low to high' },
];

const DISCOUNT_OPTIONS = [
  { value: 'all', label: 'Any discount' },
  { value: '20', label: '20% and above' },
  { value: '30', label: '30% and above' },
  { value: '40', label: '40% and above' },
];

function discountPercent(product) {
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

export default function Listing() {
  const { state, dispatch, showToast } = useShop();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [discount, setDiscount] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 420);
    return () => window.clearTimeout(timer);
  }, []);

  const products = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = state.catalogue.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category;
      const matchesQuery =
        !term ||
        `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(term);
      const matchesDiscount = discount === 'all' || discountPercent(product) >= Number(discount);
      return matchesCategory && matchesQuery && matchesDiscount;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'discount-desc':
          return discountPercent(b) - discountPercent(a);
        case 'discount-asc':
          return discountPercent(a) - discountPercent(b);
        default:
          return 0;
      }
    });
  }, [state.catalogue, category, query, sort, discount]);

  const resetFilters = () => {
    setCategory('All');
    setQuery('');
    setSort('featured');
    setDiscount('all');
  };

  const handleAdd = (variant) => {
    dispatch({ type: 'ADD_ITEM', payload: { productId: selectedProduct.id, variant, quantity: 1 } });
    showToast(`${selectedProduct.name} added to your bag.`);
    setSelectedProduct(null);
  };

  const scrollToProducts = () => {
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">OFFSCRIPT / Unisex fashion & accessories</p>
          <h1>
            NOT MADE<br />
            TO <span className="hero-strike">BLEND</span> IN.
          </h1>
          <div className="hero-bottom">
            <p className="hero-tagline">Wear your own rules.</p>
            <button type="button" className="button button-dark hero-cta" onClick={scrollToProducts}>
              Shop the edit <ArrowIcon />
            </button>
          </div>
        </div>
        <aside className="hero-aside">
          <div className="hero-mark" aria-hidden="true">OS</div>
          <p className="hero-aside-copy">
            Everyday pieces with a sharp edge. Built for the ones who never follow the script.
          </p>
          <div className="hero-meta">
            <span>14 pieces</span>
            <span>5 categories</span>
            <span>New season</span>
          </div>
        </aside>
      </section>

      <section className="listing-section" id="products" aria-labelledby="listing-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">The collection</p>
            <h2 id="listing-title">PICK YOUR SIDE.</h2>
          </div>
          <p className="section-note">No rules. Just good pieces that go everywhere.</p>
        </div>

        <div className="filter-bar">
          <div className="category-chips" role="group" aria-label="Filter by category">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip${category === item ? ' is-active' : ''}`}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="filter-tools">
            <label className="search-field">
              <span className="sr-only">Search products</span>
              <SearchIcon />
              <input
                type="search"
                value={query}
                placeholder="Search the edit"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <label className="select-field">
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="select-field">
              <span className="sr-only">Filter by discount</span>
              <select value={discount} onChange={(event) => setDiscount(event.target.value)}>
                {DISCOUNT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <button type="button" className="text-button reset-button" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        </div>

        <div className="results-line" aria-live="polite">
          <span>{loading ? 'Loading pieces…' : `${products.length} piece${products.length === 1 ? '' : 's'}`}</span>
          <span className="results-line-right">Variant options shown on each product</span>
        </div>

        {loading ? (
          <div className="product-grid" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 8 }).map((_, index) => (
              <div className="product-skeleton" key={index}>
                <div className="skeleton-image" />
                <div className="skeleton-line short" />
                <div className="skeleton-line" />
                <div className="skeleton-line medium" />
              </div>
            ))}
          </div>
        ) : products.length ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
            ))}
          </div>
        ) : (
          <div className="empty-results">
            <p className="eyebrow">Nothing on this page</p>
            <h3>THAT’S A PLOT TWIST.</h3>
            <p>No pieces match those filters. Try a different angle.</p>
            <button type="button" className="button button-dark" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        )}
      </section>

      {selectedProduct && (
        <VariantSelector
          product={selectedProduct}
          onConfirm={handleAdd}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </main>
  );
}
