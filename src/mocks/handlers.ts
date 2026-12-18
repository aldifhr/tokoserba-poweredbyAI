import { http, HttpResponse } from "msw";
import { withDemoAccount, type Account } from "../lib/account";
import {
  advanceOrder,
  cancelOrder,
  createOrder,
  getOrder,
  payOrder,
  getProduct,
  listOrders,
  listProducts,
  loginAccount,
  registerAccount,
  validatePromo,
  type ApiResult,
  type ApiStore,
  type StoredOrder,
} from "../lib/api-core";

const ACCOUNTS_KEY = "tokoserba-accounts";
const ORDERS_KEY = "tokoserba-orders";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

const browserStore: ApiStore = {
  // The built-in demo account is always present in local development.
  getAccounts: () => withDemoAccount(readJson<Account[]>(ACCOUNTS_KEY, [])),
  saveAccounts: (accounts) => writeJson(ACCOUNTS_KEY, accounts),
  getOrders: () => readJson<StoredOrder[]>(ORDERS_KEY, []),
  saveOrders: (orders) => writeJson(ORDERS_KEY, orders),
};

function respond(result: ApiResult) {
  return HttpResponse.json(result.body as Record<string, unknown>, {
    status: result.status,
  });
}

async function readBody(request: Request) {
  return (await request.json().catch(() => ({}))) as Record<string, never>;
}

export const handlers = [
  http.get("*/api/products", ({ request }) =>
    respond(listProducts(new URL(request.url).searchParams)),
  ),

  http.get("*/api/products/:id", ({ params }) =>
    respond(getProduct(String(params.id))),
  ),

  http.post("*/api/auth/register", async ({ request }) =>
    respond(registerAccount(browserStore, await readBody(request))),
  ),

  http.post("*/api/auth/login", async ({ request }) =>
    respond(loginAccount(browserStore, await readBody(request))),
  ),

  http.post("*/api/promo/validate", async ({ request }) =>
    respond(validatePromo(await readBody(request))),
  ),

  http.get("*/api/orders", () => respond(listOrders(browserStore))),

  http.post("*/api/orders", async ({ request }) =>
    respond(createOrder(browserStore, await readBody(request))),
  ),

  http.get("*/api/orders/:number", ({ params }) =>
    respond(getOrder(browserStore, String(params.number))),
  ),

  http.post("*/api/orders/:number/pay", ({ params }) =>
    respond(payOrder(browserStore, String(params.number))),
  ),

  http.post("*/api/orders/:number/cancel", ({ params }) =>
    respond(cancelOrder(browserStore, String(params.number))),
  ),

  http.post("*/api/orders/:number/advance", ({ params }) =>
    respond(advanceOrder(browserStore, String(params.number))),
  ),
];
