import { z } from "zod";
import { normalizePhone } from "./format";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : ""));

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => normalizePhone(v))
  .refine((v) => /^01[3-9][0-9]{8}$/.test(v), "Enter a valid Bangladeshi mobile number (for example 01886-996632).");

export const customerSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name.").max(80, "Name is too long."),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : ""))
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address."),
  division: z.string().trim().min(2, "Select your division.").max(40),
  district: z.string().trim().min(2, "Select your district.").max(60),
  upazila: z.string().trim().min(2, "Enter your upazila or thana.").max(80),
  address: z.string().trim().min(5, "Enter your full delivery address.").max(400),
  note: optionalText(500),
});

export const cartItemsSchema = z
  .array(
    z.object({
      product_id: z.string().uuid("Invalid product."),
      variant_id: z.union([z.string().uuid(), z.literal("")]).nullish().transform((v) => (v ? v : null)),
      qty: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(50, "Maximum 50 items per product."),
    }),
  )
  .min(1, "Your cart is empty.")
  .max(50, "Too many items.");

export const checkoutSchema = z.object({
  customer: customerSchema,
  items: cartItemsSchema,
  payment_method: z.enum(["cod", "bkash", "nagad", "rocket", "upay", "sslcommerz"]),
  coupon_code: optionalText(40),
  payment_ref: optionalText(80),
  payment_sender: optionalText(40),
});

export const trackOrderSchema = z.object({
  order_no: z.string().trim().min(4, "Enter your order number.").max(40),
  phone: phoneSchema,
});

export const reviewSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: optionalText(100),
  body: z.string().trim().min(5, "Write a short review.").max(1500),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  phone: optionalText(30),
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : ""))
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address."),
  subject: optionalText(120),
  message: z.string().trim().min(5, "Write your message.").max(2000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(120),
});

export const addressSchema = z.object({
  id: optionalText(40),
  label: z.string().trim().min(1).max(30).default("Home"),
  full_name: z.string().trim().min(2, "Enter full name.").max(80),
  phone: phoneSchema,
  division: z.string().trim().min(2, "Select division.").max(40),
  district: z.string().trim().min(2, "Select district.").max(60),
  upazila: z.string().trim().min(2, "Enter upazila or thana.").max(80),
  address: z.string().trim().min(5, "Enter full address.").max(400),
  is_default: z.coerce.boolean().optional(),
});

/* ───────────── Admin schemas ───────────── */

export const productSchema = z.object({
  id: optionalText(40),
  name: z.string().trim().min(2, "Product name is required.").max(160),
  slug: optionalText(100),
  sku: optionalText(60),
  brand: optionalText(80),
  category_id: optionalText(40),
  subcategory_id: optionalText(40),
  short_description: optionalText(300),
  description: optionalText(8000),
  sale_price: z.coerce.number().min(0, "Regular price must be 0 or more."),
  purchase_price: z.coerce.number().min(0).optional(),
  offer_price: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Offer price must be a number."),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative."),
  min_stock: z.coerce.number().int().min(0).default(5),
  badge: optionalText(40),
  warranty: optionalText(80),
  meta_title: optionalText(160),
  meta_description: optionalText(300),
  weight_grams: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null)),
  images: z.string().optional(),
  featured: z.coerce.boolean().optional(),
  is_active: z.coerce.boolean().optional(),
});

export const categorySchema = z.object({
  id: optionalText(40),
  name: z.string().trim().min(2, "Category name is required.").max(80),
  slug: optionalText(100),
  icon: optionalText(40),
  description: optionalText(300),
  image_url: optionalText(500),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.coerce.boolean().optional(),
});

export const subcategorySchema = z.object({
  id: optionalText(40),
  category_id: z.string().trim().min(1, "Select a category."),
  name: z.string().trim().min(2, "Subcategory name is required.").max(80),
  slug: optionalText(100),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.coerce.boolean().optional(),
});

export const couponSchema = z.object({
  id: optionalText(40),
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters.")
    .max(30)
    .transform((v) => v.toUpperCase()),
  description: optionalText(200),
  type: z.enum(["percent", "fixed"]),
  value: z.coerce.number().positive("Value must be more than 0."),
  min_order: z.coerce.number().min(0).default(0),
  max_discount: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null)),
  starts_at: optionalText(40),
  expires_at: optionalText(40),
  usage_limit: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null)),
  active: z.coerce.boolean().optional(),
});

export const bannerSchema = z.object({
  id: optionalText(40),
  placement: z.enum(["hero", "promo", "strip"]),
  title: optionalText(160),
  subtitle: optionalText(300),
  eyebrow: optionalText(60),
  image_url: optionalText(500),
  link_url: optionalText(300),
  cta_label: optionalText(40),
  sort_order: z.coerce.number().int().default(0),
  active: z.coerce.boolean().optional(),
});

export const postSchema = z.object({
  id: optionalText(40),
  title: z.string().trim().min(2, "Title is required.").max(180),
  slug: optionalText(100),
  excerpt: optionalText(300),
  cover_url: optionalText(500),
  content: optionalText(20000),
  author: optionalText(80),
  published: z.coerce.boolean().optional(),
  meta_title: optionalText(160),
  meta_description: optionalText(300),
});

export const pageSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2, "Title is required.").max(160),
  content: optionalText(30000),
  meta_title: optionalText(160),
  meta_description: optionalText(300),
});

export const paymentMethodSchema = z.object({
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(80),
  account_number: optionalText(60),
  account_type: optionalText(40),
  instructions: optionalText(500),
  enabled: z.coerce.boolean().optional(),
  sort_order: z.coerce.number().int().default(0),
});

export const districtSchema = z.object({
  division: z.string().trim().min(2, "Division is required.").max(40),
  name: z.string().trim().min(2, "District name is required.").max(60),
  charge: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Charge must be a number."),
});

export const settingsSchema = z.object({
  store_name: z.string().trim().min(1).max(60),
  store_tagline: optionalText(160),
  store_phone: optionalText(40),
  store_whatsapp: optionalText(40),
  store_email: optionalText(120),
  store_address: optionalText(300),
  invoice_prefix: optionalText(12),
  delivery_dhaka_charge: z.coerce.number().min(0).max(100000),
  delivery_outside_charge: z.coerce.number().min(0).max(100000),
  delivery_free_threshold: z.coerce.number().min(0).max(10000000),
  meta_title: optionalText(160),
  meta_description: optionalText(300),
  announcement_text: optionalText(200),
  flash_sale_ends_at: optionalText(40),
});

export const firstError = (error: z.ZodError): string => {
  const issue = error.issues[0];
  return issue?.message ?? "Please check the form and try again.";
};
