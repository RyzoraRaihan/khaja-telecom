export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ryzorabd.com").replace(/\/$/, "");

export const BRAND = {
  name: "RYZORA",
  identity: "RYZORA · Smart Choice",
  tagline: "Make every choice a better one.",
  phone: "01886-996632",
  phoneIntl: "8801886996632",
  whatsapp: "https://wa.me/8801886996632",
  facebook: "https://facebook.com/ryzorabd",
  invoiceName: "RYZORA",
  invoiceTagline: "Smart Choice Better Life",
  address: "Baro Quater, Mugoltoli Bazar Lane, Agrabad, Chattogram",
  email: "",
  currency: "৳",
};

export const DELIVERY_DEFAULTS = {
  dhaka: 100,
  outside: 130,
  freeThreshold: 1000,
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const NEXT_STATUSES: Record<string, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export const PAYMENT_LABEL: Record<string, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
  upay: "Upay",
  sslcommerz: "Card / Online Banking (SSLCommerz)",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: "Unpaid",
  pending_verification: "Pending verification",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const ADMIN_ROLES = ["owner", "admin", "manager", "staff"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Areas each role can open. `owner` and `admin` can open everything. */
export const ROLE_ACCESS: Record<AdminRole, string[] | "all"> = {
  owner: "all",
  admin: "all",
  manager: [
    "/admin",
    "/admin/products",
    "/admin/categories",
    "/admin/orders",
    "/admin/customers",
    "/admin/inventory",
    "/admin/coupons",
    "/admin/content",
    "/admin/payments",
    "/admin/delivery",
  ],
  staff: ["/admin", "/admin/products", "/admin/orders", "/admin/customers", "/admin/inventory", "/admin/delivery"],
};

export function canAccess(role: AdminRole | null | undefined, path: string): boolean {
  if (!role) return false;
  const allowed = ROLE_ACCESS[role];
  if (allowed === "all") return true;
  return allowed.some((base) => path === base || path.startsWith(base + "/"));
}

export const STATIC_PAGES: { slug: string; title: string; nav?: boolean }[] = [
  { slug: "about", title: "About Us" },
  { slug: "contact", title: "Contact Us" },
  { slug: "faq", title: "FAQ" },
  { slug: "privacy-policy", title: "Privacy Policy", nav: true },
  { slug: "terms-and-conditions", title: "Terms and Conditions", nav: true },
  { slug: "return-refund-policy", title: "Return and Refund Policy", nav: true },
  { slug: "shipping-policy", title: "Shipping Policy", nav: true },
];

export const DIVISIONS = [
  "Barishal",
  "Chattogram",
  "Dhaka",
  "Khulna",
  "Mymensingh",
  "Rajshahi",
  "Rangpur",
  "Sylhet",
];

/** Client-safe path check using the role → allowed sections table. */
export function canAccessPath(role: AdminRole | null | undefined, path: string): boolean {
  if (!role) return false;
  const allowed = ROLE_ACCESS[role];
  if (allowed === "all") return true;
  return allowed.some((base) => path === base || path.startsWith(base + "/"));
}
