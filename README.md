# TokoSerba — Software Testing Practice App

An English-language e-commerce store for practicing software testing (QA). The application is built with React, Vite, TypeScript, Tailwind CSS, shadcn/ui components, and Framer Motion animations.

> **Note:** This application contains **25 bugs** that have been deliberately planted. The project was created for learning QA through blind testing: the bugs are unknown to the tester and will not be reported in this repository, so that bug hunting stays purely based on the specification in [SPEC.md](./SPEC.md).
>
> This project was built **100% with AI**. The planted bugs are completely unknown to the repository owner / prompter — only their total count (25) and how they are distributed across feature areas were disclosed, never what any bug actually is. The owner audits the application blind, exactly like a QA engineer testing someone else's product.

### Proof that the owner does not know the bugs

**For recruiters and reviewers:** this section exists so you do not have to take the blind-test claim on trust. It can be checked.

How this project was made:

1. The owner asked an AI to build this store and deliberately plant bugs in it.
2. The owner gave one instruction: *"Don't tell me what the bugs are — only tell me how many."*
3. The AI planted bugs and kept the list in a sealed file outside this repository. The list has never been committed here, and the owner has never seen it. The owner knows the total number of bugs and the count per feature area (for example, how many sit in the cart versus the API layer) — but not what any bug is, where exactly it sits, or how it behaves.
4. The owner then audits the application like a QA engineer testing someone else's product, using only [SPEC.md](./SPEC.md) as the reference.

The obvious question is: how can anyone be sure the bug list was not written afterwards to match whatever the owner happened to find? That is what the fingerprint below is for.

```
SHA-256 fingerprint of the sealed bug list:
d249dddbc5152beae6d74d8c7bce584f43d75f4498b10c104005eeba4313147a
```

A SHA-256 fingerprint is a unique code computed from a file's exact contents — change even one character in the file and the fingerprint changes completely. This fingerprint was published here **before** the owner's audit began, and this README's commit history on GitHub timestamps that.

**How to verify (one minute, after the audit report is published):**

1. Download the revealed bug list file (`BUG-LIST-SEALED.md`) linked from the audit report.
2. Compute its fingerprint: `sha256sum BUG-LIST-SEALED.md` (Linux/macOS) or `Get-FileHash BUG-LIST-SEALED.md` (Windows PowerShell).
3. Compare it with the fingerprint above. If they match, the list you are reading is byte-for-byte the list that existed before the audit started.

**Update (19 December 2026):** before the owner's audit began, the owner decided the returns feature was not needed, so it was removed from the app entirely. The three planted bugs that sat in that feature were removed with it, reducing the total count from 35 to 32, and the sealed list and the fingerprint above were updated to match; the remaining 32 bugs were not changed. This update was committed before the audit started, so the fingerprint above still commits to the exact list the audit will be scored against.

**Further update (19 December 2026):** still before the owner's audit began, the owner also decided the product reviews feature was not needed, so it was removed from the app entirely. The two planted bugs that sat in that feature were removed with it, reducing the total count from 32 to 30, and the sealed list and the fingerprint above were updated to match; the remaining 30 bugs were not changed. Like the returns update, this was committed before the audit started.

**Latest update (19 December 2026):** still before the owner's audit began, the owner also decided the voucher/promo code feature was not needed, so it was removed from the app entirely. The five planted bugs that depended on that feature were removed with it, reducing the total count from 30 to 25, and the sealed list and the fingerprint above were updated to match; the remaining 25 bugs were not changed. Like the earlier updates, this was committed before the audit started.

That match proves three things: the bugs were planted before the audit, the list was never adjusted to flatter the owner's findings, and the owner's report can be scored honestly against it — bugs found, bugs missed, and any genuine extra defects discovered along the way.

## Features

- A catalog of 16 products with search, category filtering, price range, sorting, and pagination.
- Stock indicators, including a "Low stock" label.
- A product detail page with quantity selection and related products.
- User accounts: register, sign in, and sign out, with the session stored in the browser.
- A wishlist for saving products.
- A "Recently Viewed" section on the catalog page.
- A shopping cart with quantity changes and product removal.
- Shipping cost based on the destination province, tax, and an order summary.
- A checkout form with per-field validation.
- Product variants (color, size, switch type) with price and stock per variant.
- Bank Transfer, E-Wallet, and Cash on Delivery (COD) payment methods with admin fees, a payment deadline, and an order status flow through to completion.
- An order confirmation page and order history with a status timeline.
- A REST API: all product, account, and order data is accessed through `/api/...` endpoints. In production the endpoints are served by Vercel serverless functions and return JSON when opened directly in the browser; during local development the same endpoints are mocked by MSW in the browser.

The expected behavior of each feature is described in detail in [SPEC.md](./SPEC.md). Use that specification as the reference when designing and running tests.

## Running the App

```bash
npm install
npm run dev
```

Then open the address shown by Vite (default: http://localhost:5173). In this local development mode, requests to `/api/...` are mocked by Mock Service Worker (MSW) in the browser, with data stored in the browser, so the application runs immediately without a server.

To create a production build:

```bash
npm run build
```

The build output is served together with the serverless functions in the `api/` folder — for example when deployed to Vercel, which automatically builds the frontend and its API functions. To run the real API functions locally, use `npx vercel dev` instead of `npm run dev`. Note: `npm run preview` only serves the frontend files without the API functions, so data will not load in that mode.

## Demo Account

A built-in demo account is seeded so you can sign in immediately without registering — in production and in local development alike. The credentials are also shown on the sign-in page, with a "Use demo account" button that fills them in:

- **Email:** `demo@tokoserba.example`
- **Password:** `demo1234`

The demo account behaves like any other account. Because production storage is stateless (see the storage note under [API](#api)), orders placed as the demo user may not persist across serverless instances, but the demo account itself always exists.

## API

In production, the `/api/...` endpoints are served by Vercel serverless functions in the `api/` folder and return JSON — opening their address directly in the browser, for example `/api/products` or `/api/orders`, displays the JSON response. The same endpoints can also be tested with Postman or other API testing tools against the production address. During local development (`npm run dev`), the same endpoints are mocked by MSW in the browser (`src/mocks/handlers.ts`) with an identical contract; the endpoint logic is shared from `src/lib/api-core.ts`.

Deployment note: all endpoints are served by a **single** serverless function, `api/index.ts`, because Vercel's Hobby plan limits deployments to a maximum of 12 Serverless Functions per deployment. `vercel.json` rewrites every `/api/...` request to that function. Do not add new function files to `api/` — new routes are registered inside `api/index.ts`.

Storage note: serverless functions are stateless. Accounts and orders created through the production API are stored in the instance's memory and may disappear or not be visible on the next request if the instance changes. This is sufficient for testing practice, but it is not a real database. In local development mode, that data is stored in the browser.

Available endpoints:

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/products` | Product list; parameters `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `pageSize` |
| GET | `/api/products/:id` | Detail of one product |
| POST | `/api/auth/register` | Create a new account |
| POST | `/api/auth/login` | Sign in to an account |
| GET | `/api/orders` | Order history |
| POST | `/api/orders` | Create a new order |
| GET | `/api/orders/:number` | Detail of one order |
| POST | `/api/orders/:number/pay` | Confirm payment for an order |
| POST | `/api/orders/:number/cancel` | Cancel an unpaid order |
| POST | `/api/orders/:number/advance` | Simulate order shipping and receipt |

The complete contract for each endpoint — parameters, request and response shapes, status codes, and business rules — is described in section 12 of [SPEC.md](./SPEC.md). Use that contract as the reference for API testing.

## Project Structure

- `src/App.tsx` — the catalog, detail, account, wishlist, cart, checkout, confirmation, and order history pages.
- `src/data/products.ts` — product data.
- `src/lib/pricing.ts` — per-province shipping cost, tax, and total calculations.
- `src/lib/validation.ts` — checkout form validation.
- `src/lib/account.ts` — user accounts and registration validation.
- `src/components/ui/` — shadcn/ui interface components (Button, Card, Input, Badge).
- `api/` — Vercel serverless functions for all `/api/...` endpoints in production.
- `src/lib/api-core.ts` — the API endpoint logic shared by the serverless functions and MSW.
- `src/mocks/handlers.ts` — mock API handlers (MSW) for local development.
- `src/mocks/browser.ts` — MSW service worker registration in the browser.
- `src/lib/api.ts` — the API client used by the interface to call the endpoints.
- `public/mockServiceWorker.js` — the MSW service worker file (created by `npx msw init public/`).
