import { products } from '../data/mockData.js';

export function getProducts(_req, res) {
  res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
}
