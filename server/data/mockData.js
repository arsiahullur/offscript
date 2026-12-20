import { PRODUCTS } from '../../client/src/data/products.js';
import { COUPONS } from '../../client/src/data/coupons.js';

export const products = PRODUCTS.map((product) => ({
  id: product.id,
  name: product.name,
  brand: product.brand,
  category: product.category,
  price: product.price,
  mrp: product.mrp,
  image: product.image,
  imageFit: product.imageFit || 'cover',
  alt: product.alt,
  caption: product.caption,
  variants: product.variants,
}));

export const coupons = COUPONS.map((coupon) => ({ ...coupon }));
