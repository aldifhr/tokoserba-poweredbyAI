export interface PromoResult {
  code: string | null;
  discount: number;
  freeShipping: boolean;
  error: string | null;
}

export interface OrderSummary {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  adminFee: number;
  total: number;
}

export const PAYMENT_METHODS: { value: string; label: string; adminFee: number }[] = [
  { value: "transfer", label: "Bank Transfer", adminFee: 2500 },
  { value: "ewallet", label: "E-Wallet", adminFee: 2500 },
  { value: "cod", label: "Cash on Delivery (COD)", adminFee: 5000 },
];

export function paymentFee(paymentMethod: string): number {
  const found = PAYMENT_METHODS.find((m) => m.value === paymentMethod);
  return found ? found.adminFee : 0;
}

export function paymentLabel(paymentMethod: string): string {
  const found = PAYMENT_METHODS.find((m) => m.value === paymentMethod);
  return found ? found.label : paymentMethod;
}

export const SHIPPING_FLAT = 20000;
export const FREE_SHIPPING_THRESHOLD = 500000;
export const TAX_RATE = 0.11;

export const PROVINCES: { name: string; shippingFee: number }[] = [
  { name: "DKI Jakarta", shippingFee: 10000 },
  { name: "West Java", shippingFee: 15000 },
  { name: "Central Java", shippingFee: 20000 },
  { name: "DI Yogyakarta", shippingFee: 20000 },
  { name: "East Java", shippingFee: 20000 },
  { name: "Outside Java", shippingFee: 40000 },
];

export function shippingForProvince(province: string): number {
  const found = PROVINCES.find((p) => p.name === province);
  return found ? found.shippingFee : SHIPPING_FLAT;
}

const PROMOS: Record<string, { minSubtotal: number }> = {
  HEMAT10: { minSubtotal: 100000 },
  GRATISONGKIR: { minSubtotal: 150000 },
};

export function applyPromo(code: string, subtotal: number): PromoResult {
  const normalized = code.trim().toUpperCase();
  const promo = PROMOS[normalized];
  if (!promo) {
    return { code: null, discount: 0, freeShipping: false, error: "This promo code is not recognized. Please check the code you entered." };
  }
  if (subtotal < promo.minSubtotal) {
    return {
      code: null,
      discount: 0,
      freeShipping: false,
      error: `This promo code applies to a minimum subtotal of ${formatRupiah(promo.minSubtotal)}.`,
    };
  }
  if (normalized === "HEMAT10") {
    return { code: normalized, discount: Math.round(subtotal * 0.1), freeShipping: false, error: null };
  }
  return { code: normalized, discount: 0, freeShipping: true, error: null };
}

export function calculateSummary(
  subtotal: number,
  promo: PromoResult,
  shippingFee: number = SHIPPING_FLAT,
  adminFee: number = 0,
): OrderSummary {
  const discount = promo.discount;
  const afterDiscount = subtotal - discount;
  const shipping = promo.freeShipping || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : shippingFee;
  const tax = Math.round(subtotal * TAX_RATE);
  const total = afterDiscount + shipping + tax + adminFee;
  return { subtotal, discount, shipping, tax, adminFee, total };
}

export function formatRupiah(value: number): string {
  return "Rp" + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
