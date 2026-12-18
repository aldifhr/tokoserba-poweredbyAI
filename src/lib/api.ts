import type { Product } from "../data/products";
import type { CheckoutForm } from "./validation";

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string>;
  };
  data?: unknown;
}

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error?.message ?? "An error occurred. Please try again.");
    this.status = status;
    this.body = body;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const body = (await response.json().catch(() => ({}))) as ApiErrorBody & {
    data?: T;
  };
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body.data as T;
}

export interface ProductsPage {
  data: Product[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

export async function fetchProductsPage(params: {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}): Promise<ProductsPage> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);
  if (params.minPrice) query.set("minPrice", params.minPrice);
  if (params.maxPrice) query.set("maxPrice", params.maxPrice);
  if (params.sort) query.set("sort", params.sort);
  query.set("page", String(params.page ?? 1));
  query.set("pageSize", String(params.pageSize ?? 8));
  const response = await fetch(`/api/products?${query.toString()}`);
  const body = (await response.json().catch(() => ({}))) as ProductsPage &
    ApiErrorBody;
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body;
}

export function fetchProduct(id: string): Promise<Product | null> {
  return request<Product | null>(`/api/products/${id}`);
}

export interface AuthUser {
  name: string;
  email: string;
}

export function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthUser> {
  return request<AuthUser>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  return request<AuthUser>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface PromoValidation {
  valid: boolean;
  code: string | null;
  discount: number;
  freeShipping: boolean;
}

export async function validatePromo(
  code: string,
  subtotal: number,
): Promise<PromoValidation> {
  const response = await fetch("/api/promo/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, subtotal }),
  });
  const body = (await response.json().catch(() => ({}))) as ApiErrorBody & {
    data?: PromoValidation;
  };
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  if (!body.data?.valid) {
    throw new ApiError(response.status, body);
  }
  return body.data;
}

export interface OrderItem {
  product: Product;
  variant?: { id: string; name: string; price: number } | null;
  price?: number;
  qty: number;
}

export interface Order {
  number: string;
  items: OrderItem[];
  total: number;
  name: string;
  date: string;
  status: string;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  tax?: number;
  adminFee?: number;
  paymentMethod?: string;
  paymentDeadline?: string | null;
  statusHistory?: { status: string; date: string }[];
}

export function fetchOrders(): Promise<Order[]> {
  return request<Order[]>("/api/orders");
}

export function createOrder(payload: {
  items: { productId: string; variantId?: string | null; qty: number }[];
  promoCode: string | null;
  province: string;
  customer: CheckoutForm;
}): Promise<Order> {
  return request<Order>("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function payOrder(number: string): Promise<Order> {
  return request<Order>(`/api/orders/${number}/pay`, { method: "POST" });
}

export function cancelOrder(number: string): Promise<Order> {
  return request<Order>(`/api/orders/${number}/cancel`, { method: "POST" });
}

export function advanceOrder(number: string): Promise<Order> {
  return request<Order>(`/api/orders/${number}/advance`, { method: "POST" });
}

