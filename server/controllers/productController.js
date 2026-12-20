import { seedProducts } from '../data/catalogue.js';

export function getProducts(req, res) {
  res.json({ products: seedProducts });
}

export function getProductById(req, res) {
  const product = seedProducts.find((item) => item.id === req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product });
}
