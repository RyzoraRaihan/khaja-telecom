export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Subcategory = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  icon: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  brand: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  short_description: string | null;
  description: string | null;
  images: string[];
  sale_price: number;
  purchase_price: number | null;
  offer_price: number | null;
  stock: number;
  min_stock: number;
  featured: boolean;
  is_active: boolean;
  badge: string | null;
  warranty: string | null;
  meta_title: string | null;
  meta_description: string | null;
  weight_grams: number | null;
  created_at: string | null;
  updated_at?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  rating?: number;
  review_count?: number;
};

export type Variant = {
  id: string;
  product_id: string;
  label: string;
  sku: string | null;
  price_delta: number;
  sort_order: number;
  active: boolean;
};

export type Review = {
  id: string;
  product_id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  created_at: string;
};

export type Banner = {
  id: string;
  placement: "hero" | "promo" | "strip";
  title: string | null;
  subtitle: string | null;
  eyebrow: string | null;
  image_url: string | null;
  link_url: string | null;
  cta_label: string | null;
  sort_order: number;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

export type PaymentMethod = {
  id: string;
  code: string;
  name: string;
  account_number: string | null;
  account_type: string | null;
  instructions: string | null;
  enabled: boolean;
  sort_order: number;
};

export type District = {
  id: number;
  division: string;
  name: string;
  charge: number | null;
  active: boolean;
};

export type Upazila = {
  id: number;
  district_id: number;
  name: string;
};

export type CartItem = {
  productId: string;
  variantId: string | null;
  qty: number;
  name: string;
  variantLabel?: string | null;
  price: number;
  image?: string | null;
  slug?: string;
  stock?: number;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  name: string;
  variant_label: string | null;
  sku: string | null;
  image_url: string | null;
  slug: string | null;
  price: number;
  qty: number;
  total: number;
};

export type Order = {
  id: string;
  order_no: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  division: string;
  district: string;
  upazila: string;
  address: string;
  note: string | null;
  subtotal: number;
  discount: number;
  delivery_charge: number;
  total: number;
  coupon_code: string | null;
  payment_method: string;
  payment_status: string;
  payment_ref: string | null;
  status: string;
  courier: string | null;
  tracking_code: string | null;
  stock_deducted: boolean;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  history?: {
    id: string;
    status: string;
    note: string | null;
    changed_by_name: string | null;
    created_at: string;
  }[];
};

export type Coupon = {
  id: string;
  code: string;
  description: string | null;
  type: "percent" | "fixed";
  value: number;
  min_order: number;
  max_discount: number | null;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  used_count: number;
  active: boolean;
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_url: string | null;
  content: string | null;
  author: string | null;
  published: boolean;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  created_at: string;
};

export type StoreSettings = {
  store_name: string;
  store_tagline: string;
  store_phone: string;
  store_whatsapp: string;
  store_email: string;
  store_address: string;
  invoice_prefix: string;
  delivery_dhaka_charge: number;
  delivery_outside_charge: number;
  delivery_free_threshold: number;
  meta_title: string;
  meta_description: string;
  announcement_text: string;
  flash_sale_ends_at: string;
  [key: string]: string | number;
};

export type AdminMember = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: "owner" | "admin" | "manager" | "staff";
  active: boolean;
  created_at: string;
};
