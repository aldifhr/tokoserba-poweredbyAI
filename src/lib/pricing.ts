export interface OrderSummary {
  subtotal: number;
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

export function calculateSummary(
  subtotal: number,
  shippingFee: number = SHIPPING_FLAT,
  adminFee: number = 0,
): OrderSummary {
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : shippingFee;
  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + shipping + tax + adminFee;
  return { subtotal, shipping, tax, adminFee, total };
}

export function formatRupiah(value: number): string {
  return "Rp" + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
