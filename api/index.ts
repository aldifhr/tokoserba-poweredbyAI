import {
  advanceOrder,
  cancelOrder,
  createOrder,
  getOrder,
  getProduct,
  listOrders,
  listProducts,
  loginAccount,
  payOrder,
  registerAccount,
  validatePromo,
} from "../src/lib/api-core.js";
import {
  methodNotAllowed,
  readBody,
  send,
  type ApiRequest,
  type ApiResponse,
} from "./_http.js";
import { memoryStore } from "./_store.js";

// A single serverless function for all /api/... endpoints (the Vercel
// Hobby plan allows at most 12 functions). vercel.json rewrites every
// /api/<path> request to this function as /api/index?__path=<path>, because
// a [...path] catch-all file did not reliably catch nested routes on
// Vercel while legacy per-route files existed in the repo. Do not add new
// function files under api/ — register new routes here.
function pathSegments(req: ApiRequest): string[] {
  if (req.url) {
    try {
      const url = new URL(req.url, "http://localhost");
      const rewritten = url.searchParams.get("__path");
      if (rewritten !== null) {
        return rewritten
          .split("/")
          .filter((segment) => segment.length > 0)
          .map((segment) => decodeURIComponent(segment));
      }
      const segments = url.pathname
        .split("/")
        .filter((segment) => segment.length > 0)
        .map((segment) => decodeURIComponent(segment));
      if (segments[0] === "api") segments.shift();
      if (segments[0] === "index") segments.shift();
      return segments;
    } catch {
      // Ignore and fall back to the route parameters below.
    }
  }
  const path = req.query?.__path ?? req.query?.path;
  if (Array.isArray(path)) return path.join("/").split("/").filter(Boolean);
  if (typeof path === "string" && path.length > 0) {
    return path.split("/").filter(Boolean);
  }
  return [];
}

function searchParams(req: ApiRequest): URLSearchParams {
  if (req.url) {
    try {
      const params = new URL(req.url, "http://localhost").searchParams;
      params.delete("__path");
      return params;
    } catch {
      // Ignore and fall back to the query parameters below.
    }
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query ?? {})) {
    if (key === "path" || key === "__path") continue;
    if (Array.isArray(value)) {
      if (value[0] !== undefined) params.set(key, value[0]);
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  return params;
}

function notFound(res: ApiResponse) {
  return send(res, {
    status: 404,
    body: {
      error: {
        code: "NOT_FOUND",
        message: "Endpoint not found.",
      },
    },
  });
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  const segments = pathSegments(req);
  const method = req.method ?? "GET";
  const [first, second, third] = segments;

  if (first === "products") {
    if (segments.length === 1) {
      if (method !== "GET") return methodNotAllowed(res, ["GET"]);
      return send(res, listProducts(searchParams(req)));
    }
    if (segments.length === 2) {
      if (method !== "GET") return methodNotAllowed(res, ["GET"]);
      return send(res, getProduct(second));
    }
    return notFound(res);
  }

  if (first === "auth" && segments.length === 2) {
    if (second === "register") {
      if (method !== "POST") return methodNotAllowed(res, ["POST"]);
      return send(res, registerAccount(memoryStore, readBody(req)));
    }
    if (second === "login") {
      if (method !== "POST") return methodNotAllowed(res, ["POST"]);
      return send(res, loginAccount(memoryStore, readBody(req)));
    }
    return notFound(res);
  }

  if (first === "promo" && segments.length === 2 && second === "validate") {
    if (method !== "POST") return methodNotAllowed(res, ["POST"]);
    return send(res, validatePromo(readBody(req)));
  }

  if (first === "orders") {
    if (segments.length === 1) {
      if (method === "GET") return send(res, listOrders(memoryStore));
      if (method === "POST") {
        return send(res, createOrder(memoryStore, readBody(req)));
      }
      return methodNotAllowed(res, ["GET", "POST"]);
    }
    if (segments.length === 2) {
      if (method !== "GET") return methodNotAllowed(res, ["GET"]);
      return send(res, getOrder(memoryStore, second));
    }
    if (segments.length === 3) {
      if (third === "pay" || third === "cancel" || third === "advance") {
        if (method !== "POST") return methodNotAllowed(res, ["POST"]);
        if (third === "pay") return send(res, payOrder(memoryStore, second));
        if (third === "cancel") {
          return send(res, cancelOrder(memoryStore, second));
        }
        return send(res, advanceOrder(memoryStore, second));
      }
      return notFound(res);
    }
    return notFound(res);
  }

  return notFound(res);
}
