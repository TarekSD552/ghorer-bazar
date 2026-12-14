export interface Category {
  id: number;
  parent_id: number | null;
  name: string;
  name_bn: string | null;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  has_dropdown: boolean;
  is_active: boolean;
  children?: Category[];
}

export interface ProductVariant {
  id: number;
  product_id: number;
  sku: string;
  name: string;
  price_paisa: number;
  compare_at_price_paisa: number | null;
  stock_qty: number;
  reserved_qty: number;
  image_url: string | null;
  is_default: boolean;
  is_active: boolean;
}

export interface ProductImage {
  id: number;
  product_id: number;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export interface Review {
  id: number;
  rating: number;
  title: string | null;
  comment: string | null;
  is_verified_purchase: boolean;
  created_at: string;
  user?: { id: number; name: string };
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  name_bn: string | null;
  slug: string;
  short_description: string | null;
  description: string | null;
  badge: string | null;
  is_featured: boolean;
  is_certified: boolean;
  is_active: boolean;
  rating_avg: number;
  rating_count: number;
  meta_title?: string | null;
  meta_description?: string | null;
  category?: { id: number; name: string; slug: string };
  variants: ProductVariant[];
  images: ProductImage[];
  reviews?: Review[];
}

export interface ShippingZone {
  id: number;
  name: string;
  region_code: string;
  base_rate_paisa: number;
  free_shipping_threshold_paisa: number | null;
  estimated_days: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  roles: string[];
  permissions: string[];
}

export interface OrderItem {
  id: number;
  product_name: string;
  variant_name: string;
  sku: string;
  quantity: number;
  unit_price_paisa: number;
  line_total_paisa: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  status: string;
  payment_status: string;
  payment_method: string;
  currency: string;
  subtotal_paisa: number;
  discount_paisa: number;
  shipping_paisa: number;
  total_paisa: number;
  coupon_code: string | null;
  shipping_district?: string | null;
  shipping_address: {
    division?: string;
    district?: string;
    upazila?: string;
    address_line?: string;
  };
  placed_at: string;
  items: OrderItem[];
  payments?: {
    id: number;
    gateway: string;
    gateway_transaction_id?: string | null;
    gateway_reference?: string | null;
    gateway_payload?: {
      transaction_id?: string | null;
      sender_number?: string | null;
      screenshot_url?: string | null;
    } | null;
    status: string;
  }[];
  status_histories?: { id: number; from_status: string | null; to_status: string; note: string | null; created_at: string }[];
}
