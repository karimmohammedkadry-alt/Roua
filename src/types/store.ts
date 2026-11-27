export type ProductCategory = 'all' | 'hoodies' | 'outerwear' | 'tees' | 'bottoms';

export type ProductSize = 'S' | 'M' | 'L' | 'XL';

export interface ColorOption {
  id: string;
  label: string;
  hex: string;
  accentHex?: string;
  modelImage: string;
  studioImage: string;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  sizeBought: ProductSize;
  date: string;
  comment: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  editionTag?: string;
  price: number;
  image: string;
  modelImage: string;
  imageObjectPosition?: string;
  description: string;
  fabric: string;
  care: string;
  deliveryEstimate: string;
  sizes: ProductSize[];
  colors: ColorOption[];
  inStock: boolean;
  reviews: ProductReview[];
}

export interface CartItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  price: number;
  image: string;
  size: ProductSize;
  color: ColorOption;
  quantity: number;
}

export type PaymentMethod = 'cod' | 'card';

export interface CustomerDetails {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  postalCode: string;
  notes: string;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoCode: string | null;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  customer: CustomerDetails;
  status: 'confirmed' | 'preparing' | 'shipped';
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc';
