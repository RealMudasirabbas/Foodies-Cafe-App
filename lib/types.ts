// ── Store Configuration ──

export interface StoreConfig {
  id: string;
  user_id: string;
  store_name: string;
  store_slug: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  favicon_url: string | null;
  description: string | null;
  theme_color: string | null;
  slider_images: string[] | null;
  terms_conditions_url: string | null;
  privacy_policy_url: string | null;
  refund_policy_url: string | null;
  allow_takeaway: boolean;
  allow_delivery: boolean;
  opening_time: string | null;
  closing_time: string | null;
  is_store_open: boolean;
  timezone: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  support_phone: string | null;
  support_email: string | null;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  tiktok_url: string | null;
  currency_code: string;
  currency_symbol: string;
  tax_percentage: number;
  delivery_fee: number;
  minimum_order_amount: number;
  estimated_delivery_time: string | null;
  free_delivery_above: number | null;
  meta_title: string | null;
  meta_description: string | null;
  maintenance_mode: boolean;
  footer_logo_shape: string | null;
  footer_logo_bg_color: string | null;
  footer_width: string | null;
  footer_bg_color: string | null;
  footer_text_color: string | null;
  about_content: string | null;
  terms_conditions_content: string | null;
  privacy_policy_content: string | null;
  refund_policy_content: string | null;
}

// ── Categories ──

export interface Category {
  id: string;
  user_id: string | null;
  menu_id: string | null;
  name: string;
  subtitle: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

// ── Products ──

export interface Product {
  id: string;
  user_id: string | null;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  base_price: number;
  discount_percentage: number | null;
  tax_rate: number | null;
  ingredients: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  user_id: string;
  name: string;
  price: number;
  sort_order: number;
  created_at: string;
}

// ── Deals ──

export interface DealProduct {
  id: string;
  deal_id: string;
  name: string;
  description: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
  product_id: string | null;
  variant_id: string | null;
  allow_flavor_change: boolean;
}

export interface Deal {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  start_date: string | null;
  end_date: string | null;
  deal_products?: DealProduct[];
}

// ── Cart ──

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
  specialRequest?: string;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

// ── Orders ──

export type OrderType = "takeaway" | "delivery";
export type OrderTypeDB = "walkin" | "takeaway" | "delivery";
export type OrderStatus =
  | "Pending"
  | "Preparing"
  | "Ready"
  | "Completed"
  | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Partial" | "Refunded";
export type PaymentMethodType =
  | "Cash"
  | "Card"
  | "EasyPaisa"
  | "JazzCash"
  | "Bank"
  | "Unpaid";

export interface OrderDetails {
  type: OrderType;
  address?: string;
  city?: string;
  postalCode?: string;
  deliveryTime?: string;
  takeawayTime?: string;
  specialInstructions?: string;
}

export interface OrderItem {
  id?: string;
  order_id?: string;
  product_id: string | null;
  variant_id?: string | null;
  product_name: string;
  variant_name?: string | null;
  base_price: number;
  variant_price?: number;
  final_price: number;
  quantity: number;
  total_price: number;
  item_instructions?: string | null;
  is_deal?: boolean;
  deal_id?: string | null;
  deal_products?: string | null;
  user_id?: string;
  created_at?: string;
}

export interface Order {
  id: string;
  user_id: string;
  customer_id: string | null;
  order_number: string;
  order_type: OrderTypeDB;
  subtotal: number;
  discount_amount: number | null;
  discount_percentage: number | null;
  tax_amount: number | null;
  delivery_charges: number | null;
  total_amount: number;
  payment_method: PaymentMethodType;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  order_instructions: string | null;
  takeaway_time: string | null;
  delivery_time: string | null;
  delivery_address: string | null;
  order_date: string;
  order_time: string;
  created_at: string;
  updated_at: string;
  amount_paid: number | null;
  amount_due: number | null;
  order_items?: OrderItem[];
}

// ── Customers ──

export type CustomerLoginType = "web" | "software" | "app";

export interface Customer {
  id: string;
  phone: string;
  email: string | null;
  full_name: string | null;
  addressline: string | null;
  account_balance: number;
  credit_limit: number;
  last_payment_date: string | null;
  last_payment_amount: number | null;
  password?: string;
  login_type: CustomerLoginType;
  created_at: string;
  updated_at: string;
}
