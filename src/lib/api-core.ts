import { PRODUCTS } from "../data/products.js";
import {
  applyPromo,
  calculateSummary,
  paymentFee,
  shippingForProvince,
} from "./pricing.js";
import { validateCheckout, type CheckoutForm } from "./validation.js";
import { validateRegister, withDemoAccount, type Account } from "./account.js";

export interface StoredOrderItem {
  product: (typeof PRODUCTS)[number];
  variant: { id: string; name: string; price: number } | null;
  price: number;
  qty: number;
}

export interface StoredOrder {
  number: string;
  items: StoredOrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  adminFee: number;
  total: number;
  name: string;
  date: string;
  status: string;
  paymentMethod: string;
  paymentDeadline: string | null;
  statusHistory: { status: string; date: string }[];
}

export interface ApiStore {
  getAccounts(): Account[];
  saveAccounts(accounts: Account[]): void;
  getOrders(): StoredOrder[];
  saveOrders(orders: StoredOrder[]): void;
}

export interface ApiResult {
  status: number;
  body: unknown;
}

function errorResult(
  status: number,
  code: string,
  message: string,
  fields?: object,
): ApiResult {
  return {
    status,
    body: { error: { code, message, ...(fields ? { fields } : {}) } },
  };
}

export function listProducts(searchParams: URLSearchParams): ApiResult {
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();
  const category = searchParams.get("category") ?? "All";
  const sort = searchParams.get("sort") ?? "relevance";
  const minRaw = searchParams.get("minPrice");
  const maxRaw = searchParams.get("maxPrice");
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = Number(searchParams.get("pageSize") ?? "8");

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1) {
    return errorResult(
      400,
      "INVALID_PAGINATION",
      "The page and pageSize parameters must be positive integers.",
    );
  }

  let result = PRODUCTS.filter(
    (p) => category === "All" || p.category === category,
  );
  if (search) {
    result = result.filter((p) => p.name.toLowerCase().includes(search));
  }
  const min = minRaw === null || minRaw === "" ? 0 : Number(minRaw);
  const max =
    maxRaw === null || maxRaw === "" ? Number.POSITIVE_INFINITY : Number(maxRaw);
  result = result.filter((p) => p.price >= min && p.price <= max);

  const sorted = [...result];
  switch (sort) {
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      sorted.sort((a, b) => b.rating - a.rating);
      break;
    case "name":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      break;
  }

  const total = sorted.length;
  const data = sorted.slice((page - 1) * pageSize, page * pageSize);
  return {
    status: 200,
    body: {
      data,
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.floor(total / pageSize),
      },
    },
  };
}

export function getProduct(id: string): ApiResult {
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) {
    return { status: 200, body: { data: null } };
  }
  return { status: 200, body: { data: product } };
}

export function registerAccount(
  store: ApiStore,
  body: { name?: string; email?: string; password?: string; confirmPassword?: string },
): ApiResult {
  // The built-in demo account always counts as already registered.
  const accounts = withDemoAccount(store.getAccounts());
  const form = {
    name: body.name ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
    confirmPassword: body.confirmPassword ?? "",
  };
  const fields = validateRegister(form, accounts);
  if (Object.keys(fields).length > 0) {
    return errorResult(
      422,
      "VALIDATION_ERROR",
      "The registration details are invalid. Please check them and try again.",
      fields,
    );
  }
  const account: Account = {
    name: form.name.trim(),
    email: form.email.trim(),
    password: form.password,
  };
  store.saveAccounts([...accounts, account]);
  return {
    status: 201,
    body: { data: { name: account.name, email: account.email } },
  };
}

export function loginAccount(
  store: ApiStore,
  body: { email?: string; password?: string },
): ApiResult {
  // The built-in demo account can always sign in, even on a fresh
  // serverless instance where nothing has been registered yet.
  const accounts = withDemoAccount(store.getAccounts());
  const account = accounts.find(
    (a) => a.email.toLowerCase() === (body.email ?? "").trim().toLowerCase(),
  );
  if (!account) {
    return errorResult(
      401,
      "INVALID_CREDENTIALS",
      "This email address is not registered yet. Please create an account first.",
    );
  }
  if (account.password !== body.password) {
    return errorResult(
      401,
      "INVALID_CREDENTIALS",
      "The password you entered is incorrect.",
    );
  }
  return {
    status: 200,
    body: { data: { name: account.name, email: account.email } },
  };
}

export function validatePromo(body: { code?: string; subtotal?: number }): ApiResult {
  const code = (body.code ?? "").trim().toUpperCase();
  const subtotal = Number(body.subtotal ?? 0);
  const result = applyPromo(code, subtotal);
  if (result.error) {
    const known = code === "HEMAT10" || code === "GRATISONGKIR";
    if (!known) {
      return {
        status: 200,
        body: {
          data: { valid: false, code: null, discount: 0, freeShipping: false },
          error: { code: "PROMO_NOT_FOUND", message: result.error },
        },
      };
    }
    return errorResult(422, "PROMO_NOT_ELIGIBLE", result.error);
  }
  return {
    status: 200,
    body: {
      data: {
        valid: true,
        code: result.code,
        discount: result.discount,
        freeShipping: result.freeShipping,
      },
    },
  };
}

export function listOrders(store: ApiStore): ApiResult {
  return { status: 200, body: { data: store.getOrders() } };
}

function findOrder(store: ApiStore, number: string): StoredOrder | undefined {
  return store.getOrders().find((o) => o.number === number);
}

function saveOrder(store: ApiStore, updated: StoredOrder) {
  store.saveOrders(
    store.getOrders().map((o) => (o.number === updated.number ? updated : o)),
  );
}

function transition(order: StoredOrder, status: string) {
  order.status = status;
  order.statusHistory = [
    ...(order.statusHistory ?? []),
    { status, date: new Date().toISOString() },
  ];
}

export function getOrder(store: ApiStore, number: string): ApiResult {
  const order = findOrder(store, number);
  if (!order) {
    return errorResult(404, "ORDER_NOT_FOUND", "Order not found.");
  }
  return { status: 200, body: { data: order } };
}

export function payOrder(store: ApiStore, number: string): ApiResult {
  const order = findOrder(store, number);
  if (!order) {
    return errorResult(404, "ORDER_NOT_FOUND", "Order not found.");
  }
  if (order.status !== "Awaiting Payment") {
    return errorResult(
      422,
      "INVALID_ORDER_STATUS",
      "Payment can only be confirmed for orders awaiting payment.",
    );
  }
  transition(order, "Processing");
  saveOrder(store, order);
  return { status: 200, body: { data: order } };
}

export function cancelOrder(store: ApiStore, number: string): ApiResult {
  const order = findOrder(store, number);
  if (!order) {
    return errorResult(404, "ORDER_NOT_FOUND", "Order not found.");
  }
  if (order.status !== "Awaiting Payment" && order.status !== "Processing") {
    return errorResult(
      422,
      "INVALID_ORDER_STATUS",
      "This order cannot be cancelled in its current status.",
    );
  }
  transition(order, "Cancelled");
  saveOrder(store, order);
  return { status: 200, body: { data: order } };
}

export function advanceOrder(store: ApiStore, number: string): ApiResult {
  const order = findOrder(store, number);
  if (!order) {
    return errorResult(404, "ORDER_NOT_FOUND", "Order not found.");
  }
  if (order.status === "Processing") {
    transition(order, "Shipped");
  } else if (order.status === "Shipped") {
    transition(order, "Completed");
  } else {
    return errorResult(
      422,
      "INVALID_ORDER_STATUS",
      "This order cannot be advanced from its current status.",
    );
  }
  saveOrder(store, order);
  return { status: 200, body: { data: order } };
}

export function createOrder(
  store: ApiStore,
  body: {
    items?: { productId?: string; variantId?: string | null; qty?: number }[];
    promoCode?: string | null;
    province?: string;
    customer?: Partial<CheckoutForm>;
  },
): ApiResult {
  const customer: CheckoutForm = {
    name: body.customer?.name ?? "",
    email: body.customer?.email ?? "",
    phone: body.customer?.phone ?? "",
    address: body.customer?.address ?? "",
    province: body.province ?? body.customer?.province ?? "",
    city: body.customer?.city ?? "",
    postalCode: body.customer?.postalCode ?? "",
    paymentMethod: body.customer?.paymentMethod ?? "",
  };
  const fields: Record<string, string> = { ...validateCheckout(customer) };
  if (
    customer.paymentMethod &&
    !["transfer", "ewallet", "cod"].includes(customer.paymentMethod)
  ) {
    fields.paymentMethod = "Please select an available payment method.";
  }

  const items: StoredOrderItem[] = [];
  if (!body.items || body.items.length === 0) {
    fields.items = "An order must contain at least one product.";
  } else {
    for (const item of body.items) {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) {
        fields.items = "One of the products in this order could not be found.";
        break;
      }
      if (!item.qty || !Number.isInteger(item.qty) || item.qty < 1) {
        fields.items = "Each product quantity must be at least 1.";
        break;
      }
      let variant: StoredOrderItem["variant"] = null;
      if (product.variants && product.variants.length > 0) {
        const found = product.variants.find((v) => v.id === item.variantId);
        if (!found) {
          fields.items = "Please select a variant for each product that has variants.";
          break;
        }
        variant = { id: found.id, name: found.name, price: found.price };
        if (item.qty > product.stock) {
          fields.items = "The ordered quantity exceeds the available stock.";
          break;
        }
      } else {
        if (item.variantId) {
          fields.items = "This product does not have variants.";
          break;
        }
        if (item.qty > product.stock) {
          fields.items = "The ordered quantity exceeds the available stock.";
          break;
        }
      }
      items.push({
        product,
        variant,
        price: variant ? variant.price : product.price,
        qty: item.qty,
      });
    }
  }

  if (Object.keys(fields).length > 0) {
    return errorResult(
      422,
      "VALIDATION_ERROR",
      "The order details are invalid. Please check them and try again.",
      fields,
    );
  }

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const promo = body.promoCode
    ? applyPromo(body.promoCode, subtotal)
    : { code: null, discount: 0, freeShipping: false, error: null };
  if (promo.error) {
    return errorResult(422, "PROMO_NOT_ELIGIBLE", promo.error);
  }
  const adminFee = paymentFee(customer.paymentMethod);
  const summary = calculateSummary(
    subtotal,
    promo,
    shippingForProvince(customer.province),
    adminFee,
  );

  const now = new Date();
  const isCod = customer.paymentMethod === "cod";
  const status = isCod ? "Processing" : "Awaiting Payment";
  const order: StoredOrder = {
    number: "TS-" + Math.floor(100000 + Math.random() * 900000).toString(),
    items,
    subtotal: summary.subtotal,
    discount: summary.discount,
    shipping: summary.shipping,
    tax: summary.tax,
    adminFee: summary.adminFee,
    total: summary.subtotal - summary.discount + summary.tax + summary.adminFee,
    name: customer.name,
    date: now.toISOString(),
    status,
    paymentMethod: customer.paymentMethod,
    paymentDeadline: isCod
      ? null
      : new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(),
    statusHistory: [{ status, date: now.toISOString() }],
  };
  const orders = store.getOrders();
  store.saveOrders([order, ...orders]);

  return {
    status: 200,
    body: { data: order },
  };
}
