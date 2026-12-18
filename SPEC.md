# Behavior Specification — TokoSerba

This document describes the expected behavior of the TokoSerba application. Use it as the reference when testing.

## 1. Product Catalog

- The catalog displays 16 products. Each product has a name, category, price (in Rupiah), stock, rating (on a 1–5 scale, to one decimal place), and a short description.
- The available categories are: Electronics, Household, Sports, Beauty.
- The price shown on the product card and the product detail page is the price charged in the cart. For products with variants (§15), the product card shows the price of the cheapest variant prefixed with "From", and the detail page shows the price of the currently selected variant.
- Products with a stock of 0 are marked "Out of stock" and cannot be added to the cart.
- Products with a stock of 1 to 10 are marked with a "Low stock" label next to their stock count. Products with a stock above 10 do not show this label.

## 2. Search, Filtering, and Sorting

- Search matches the keyword against the product name, is case-insensitive, and matches partial words (substring).
- The category filter shows only products from the selected category; the "All" option shows every product.
- Sorting options:
  - **Lowest price**: price ascending.
  - **Highest price**: price descending.
  - **Highest rating**: rating descending.
  - **Name A–Z**: name ascending alphabetically.
- Search, filtering, and sorting can be combined, and their results affect one another.
- If no product matches, the application displays a message stating that no products were found.
- Price range: the user can enter a minimum price and/or a maximum price. Only products priced within the range are displayed. The minimum and maximum bounds are inclusive, meaning a product priced exactly at the minimum or maximum bound is still displayed. A field left empty means that bound is not applied.
- The number of products found is displayed and matches the combined result of the search, category filter, and price range.
- The catalog is paginated, with 8 products per page, a "Previous" button, a "Next" button, and a "Page X of Y" indicator.
- Changing the search keyword, category, sorting, or price range always returns the view to the first page.

## 3. Product Detail Page

- Displays the product's name, category, price, rating, available stock, and description.
- Products with variants (§15) show the variant options on the detail page. The displayed price and stock follow the selected variant, and a variant that is out of stock cannot be selected.
- The user can choose a quantity from 1 up to the available stock (the selected variant's stock for products with variants).
- The "Add to Cart" button adds the product in the chosen quantity. For products with variants, the button on the catalog card and in the wishlist reads "Choose Variant" and opens the detail page so a variant is selected first.

## 4. Shopping Cart

- Adding a product that is already in the cart increases its quantity (the quantities are combined) rather than replacing the previous quantity. The same product with a different variant is recorded as a separate cart line, and the variant name is shown on that line.
- The quantity per product in the cart must not exceed that product's stock (the variant's stock for products with variants), whether added from the catalog, the detail page, or the increment (+) button in the cart.
- The minimum quantity per product is 1. Decreasing the quantity cannot take it below 1; use the remove button to take a product out of the cart.
- The subtotal is the sum of price × quantity for all products in the cart, using the variant price for products with variants.
- An empty cart cannot proceed to checkout.

## 5. Promo Codes

- Only one promo code is active at a time. Applying a second promo code replaces the previous one.
- **HEMAT10**: a 10% discount on the subtotal, up to a maximum of Rp100.000, applicable to a minimum subtotal of Rp200.000.
- **GRATISONGKIR**: shipping cost becomes Rp0, applicable to a minimum subtotal of Rp150.000.
- An unrecognized promo code is rejected with an error message and gives no discount.
- A promo code whose minimum-spend requirement has not been met is rejected with an error message and gives no discount.
- The promo discount is calculated from the product subtotal (before shipping cost and tax).

## 6. Shipping Cost, Tax, and Total

- The shipping cost is determined by the destination province selected on the checkout form:
  - DKI Jakarta: Rp10.000
  - West Java: Rp15.000
  - Central Java: Rp20.000
  - DI Yogyakarta: Rp20.000
  - East Java: Rp25.000
  - Outside Java: Rp40.000
- On the cart page, the shipping cost shown is the estimated Central Java rate (Rp20.000). The final rate on the checkout page follows the selected province.
- Shipping is free (Rp0) when the subtotal **after the promo discount** reaches Rp500.000 or more, or when the GRATISONGKIR promo code is active and its requirement is met.
- Tax (VAT) of 11% is calculated on the subtotal **after the promo discount**.
- The payment admin fee is determined by the selected payment method (§14): Bank Transfer Rp2.500, E-Wallet Rp1.000, Cash on Delivery (COD) Rp5.000. The admin fee is shown in the order summary on the checkout page once a method has been selected.
- Total payment = subtotal − promo discount + shipping cost + tax + payment admin fee.
- All monetary values are rounded to the nearest rupiah and displayed with thousand separators (example: Rp1.499.000).
- The order summary shows the subtotal, promo discount (if any), shipping cost, tax, payment admin fee (if a method has been selected), and total.

## 7. Checkout Form

All fields are required and validated before an order can be created. An error message is shown on each invalid field, and the order cannot be submitted while any field is invalid.

- **Full name**: at least 3 characters.
- **Email**: a valid email format, including the "@" sign and a domain name with a dot (example: name@example.com).
- **Phone number**: digits only, starting with "08", 10–13 digits long.
- **Address**: at least 10 characters.
- **Destination province**: one province must be selected from the province list. This selection determines the shipping cost in the order summary.
- **City**: required.
- **Postal code**: exactly 5 digits.
- **Payment method**: one must be selected (Bank Transfer, E-Wallet, or Cash on Delivery (COD)), each with the admin fee specified in §6 and §14.

## 8. Order Confirmation

- After an order is successfully created, the application displays the order number, order status, payment method, the list of purchased products with their variants and quantities, and the total paid. For Bank Transfer and E-Wallet, the payment deadline is also displayed (§14).
- The total paid on the confirmation page is exactly the same as the total in the order summary before payment.
- After the order is created, the shopping cart is emptied.

## 9. User Account (Register, Sign In, Sign Out)

- A user can create an account with a full name, email, password, and password confirmation.
- Registration validation:
  - **Full name**: at least 3 characters.
  - **Email**: a valid email format, including the "@" sign and a domain name with a dot, and not previously registered. An already-registered email is rejected with an error message.
  - **Password**: at least 8 characters.
  - **Password confirmation**: must match the password exactly.
- Successful registration immediately signs the user in, and their name is displayed at the top of the page.
- A registered user can sign in with the correct email and password. An incorrect email or password is rejected with an error message, and the user is not signed in.
- The sign-in session is stored in the browser, so reloading the page does not sign the user out.
- The "Sign Out" button ends the session, and the user's name is no longer displayed. The contents of the cart and wishlist are not deleted on sign-out.
- After signing in, the full name and email fields on the checkout form are filled in automatically from the account data if those fields are still empty.
- Shopping and creating orders remain possible without signing in to an account.
- A built-in demo account is always available for sign-in without registration: email `demo@tokoserba.example`, password `demo1234`, name "Demo User". Its credentials are displayed on the sign-in page. Registering with the demo email address is rejected as already registered, and the demo account otherwise behaves like any registered account.

## 10. Wishlist

- Any product can be added to the wishlist by pressing the heart icon on the product card or the "Wishlist" button on the detail page.
- Each product appears only once in the wishlist, no matter how many times the heart icon is pressed.
- Pressing the heart icon on a product that is already in the wishlist removes it from the wishlist.
- The heart icon appears filled (colored) for products in the wishlist, and unfilled for products that are not.
- The number on the "Wishlist" button at the top of the page shows the number of products in the wishlist.
- The wishlist page displays the saved products with their prices, and each product can be added to the cart or removed from the wishlist.
- The wishlist is stored in the browser and persists after the page is reloaded.

## 11. Related Products and Recently Viewed

- The product detail page displays a "Related Products" section containing other products from the same category, at most 4 products.
- The product currently being viewed is not included in the related products list.
- The "Recently Viewed" section on the catalog page displays products whose detail pages were recently opened, at most 4 products, with the most recently viewed first.
- Each product appears only once in the "Recently Viewed" section; reopening the same product moves it to the first position.
- The "Recently Viewed" section is not displayed if no product has been opened yet.

## 12. Order History

- Every successfully created order is recorded on the "Order History" page.
- The history displays orders from newest to oldest.
- Each order record displays the order number, order date, order status (§14), payment method, the list of products with their variants and quantities, the item count, the total paid, and the timeline of order status changes.
- From the order history, the user can confirm payment, cancel an unpaid order, run the shipping and receipt simulations.
- The item count on an order record is the total quantity of all purchased products. Example: buying 3 items of the same product is recorded as 3 items.
- The total paid in the order history is the same as the total on that order's confirmation page.
- The order history is stored in the browser and persists after the page is reloaded.

## 13. API Contract

All application requests for product, account, promo, and order data go through the endpoints below, so the API behavior can be tested on its own — for example by opening an endpoint address directly in the browser, through the Network tab in DevTools, with Postman against the running application's address, or with similar API testing tools. In production the endpoints are served by serverless functions; during local development the same endpoints are mocked in the browser. The contract is identical in both cases.

General provisions:

- All endpoints are under the `/api` prefix and use JSON format.
- A successful response has the form `{ "data": ... }`. Product list responses include `meta` with additional information.
- A failed response has the form `{ "error": { "code": "...", "message": "..." } }`. Validation failures include `error.fields` containing an error message per field.
- Status codes follow HTTP conventions: 200 for a successful request, 201 for newly created data, 400 for invalid request parameters, 401 for sign-in failure, 404 for data not found, and 422 for data that fails validation or a business requirement.
- Monetary values in the API are whole Rupiah amounts without thousand separators.
- The business rules in the API are the same as the rules in the preceding sections (promo §5, shipping cost and tax §6, checkout validation §7, account §9).

### GET /api/products

Retrieves the product list with search, filtering, sorting, and pagination on the API side.

Query parameters (all optional):

- `search`: a keyword matched against the product name, case-insensitively, matching partial words.
- `category`: a category name exactly as in §1; the value `All`, or an omitted parameter, means all categories.
- `minPrice` and `maxPrice`: the minimum and maximum price bounds, both inclusive. An omitted parameter means that bound is not applied.
- `sort`: one of `relevance` (default), `price-asc` (price ascending), `price-desc` (price descending), `rating` (rating descending, highest first), or `name` (name ascending alphabetically).
- `page`: the page number starting from 1 (default 1). `pageSize`: the number of products per page (default 8).

200 response: `data` contains the list of products on the requested page. Each product has `id`, `name`, `category`, `price`, `stock`, `rating`, `description`, `emoji`, and `imageUrl` (a product photo URL for display). Products with variants (§15) also include `variants`, a list of variants each containing `id`, `name`, `price`, and `stock`; the product's `stock` is the sum of all its variants' stock. `meta` contains `page`, `pageSize`, `total` (the total number of products matching the search and filters), and `totalPages` (the number of pages, i.e. `total` divided by `pageSize` rounded up, minimum 1). An out-of-range page returns an empty `data` with a still-correct `meta`. A `page` or `pageSize` parameter that is not a positive integer is rejected with status 400.

### GET /api/products/:id

Retrieves one product by `id`. The 200 response contains the product in `data`, in the same shape as in the product list. An unrecognized `id` is rejected with status 404 and `error.code` set to `PRODUCT_NOT_FOUND`.

### POST /api/auth/register

Creates a new account. JSON request body: `name`, `email`, `password`, and `confirmPassword`, with the same validation as §9, including rejection of an already-registered email. The 201 response contains `data` with the new account's `name` and `email`; the password is never returned in any API response. Invalid data is rejected with status 422 along with `error.fields`.

### POST /api/auth/login

Signs in with a registered account. JSON request body: `email` and `password`. The 200 response contains `data` with `name` and `email`. An unregistered email and an incorrect password are both rejected with status 401, `error.code` set to `INVALID_CREDENTIALS`, and exactly the same error message in both cases, so the response does not reveal which part was wrong.

### POST /api/promo/validate

Checks a promo code against the shopping subtotal. JSON request body: `code` and `subtotal`, with the same promo rules as §5. A valid code returns a 200 response with `data` containing `valid: true`, `code`, `discount` (the Rupiah discount amount), and `freeShipping` (true when the shipping cost is waived). An unrecognized code and a code whose minimum-spend requirement has not been met are both rejected with status 422 and an error message explaining the reason; no discount is given.

### GET /api/orders

Retrieves the stored order history. 200 response: `data` contains the list of orders from newest to oldest. Each order has `number`, `items` (a list containing `product`, `variant` or `null`, `price` — the unit price charged — and `qty`), `subtotal`, `discount`, `shipping`, `tax`, `adminFee`, `total`, `name`, `date`, `status`, `paymentMethod`, `paymentDeadline` (the payment deadline, or `null` for COD), `statusHistory` (the status timeline).

### POST /api/orders

Creates a new order. JSON request body:

- `items`: the list of purchased products, each entry containing `productId`, `variantId` (required for products with variants; must be `null` or omitted for products without variants), and `qty` (an integer of at least 1 and not exceeding the product's stock or the selected variant's stock). The list must not be empty, and every `productId` must be recognized.
- `promoCode`: the active promo code, or `null` if there is none.
- `province`: the destination province, which determines the shipping cost as in §6.
- `customer`: the checkout data containing `name`, `email`, `phone`, `address`, `province`, `city`, `postalCode`, and `paymentMethod`, with the same validation as §7.

The 201 response contains the created order in `data`, in the same shape as GET /api/orders. The initial order status is `Awaiting Payment` for Bank Transfer and E-Wallet, and `Processing` for COD (§14). The `total` value is the total paid and is exactly the same as the total in the order summary (§6 and §8): the subtotal minus the promo discount, plus shipping cost, tax, and the payment admin fee. The subtotal is calculated from the selected variant's price for products with variants. A successfully created order is recorded immediately in GET /api/orders. Invalid data is rejected with status 422 along with `error.fields`, and no order is created.

### GET /api/orders/:number

Retrieves one order by its number, in the same shape as GET /api/orders. An unrecognized number is rejected with status 404 and `error.code` set to `ORDER_NOT_FOUND`.

### POST /api/orders/:number/pay

Confirms payment for an order (a simulated successful payment). This applies only to orders with the status `Awaiting Payment`; the status changes to `Processing` and is recorded in `statusHistory`. The 200 response contains the updated order. An order with any other status is rejected with status 422 and `error.code` set to `INVALID_ORDER_STATUS`. An unrecognized number is rejected with status 404.

### POST /api/orders/:number/cancel

Cancels an order. This applies only to orders with the status `Awaiting Payment`; the status changes to `Cancelled`. The 200 response contains the updated order. An order that has already been paid, or has any other status, is rejected with status 422. An unrecognized number is rejected with status 404.

### POST /api/orders/:number/advance

Advances an order's shipping status (a simulation from the store's and courier's side): `Processing` becomes `Shipped`, then `Shipped` becomes `Completed`. Every change is recorded in `statusHistory`. The 200 response contains the updated order. Any other status is rejected with status 422. An unrecognized number is rejected with status 404.

## 14. Payment Methods and Order Statuses

- The available payment methods and their admin fees are: **Bank Transfer** Rp2.500, **E-Wallet** Rp1.000, and **Cash on Delivery (COD)** Rp5.000. The admin fee is included in the total payment (§6).
- Order statuses progress in sequence: **Awaiting Payment** → **Processing** → **Shipped** → **Completed**. An order can also have the status **Cancelled**.
- Bank Transfer and E-Wallet orders are created with the Awaiting Payment status and a payment deadline of 24 hours from when the order is created. This deadline is displayed on the confirmation page and in the order history.
- COD orders are created directly with the Processing status, with no payment deadline, because payment is made in cash when the order is received.
- The user confirms payment with the "I Have Paid" or "Confirm Payment" button; the status changes to Processing.
- An order can only be cancelled while it has the Awaiting Payment status. An order that has already been paid (Processing and beyond) cannot be cancelled.
- The Processing → Shipped → Completed transitions are run through simulation buttons in the order history ("Simulate Shipping" and "Simulate Order Received"), because this application is not connected to a real courier.
- Every status change is recorded in the order timeline in the order history, complete with its date, from the initial status to the final status.

## 15. Product Variants

- Some products have variants, such as color, size, or switch type. Each variant has its own name, price, and stock; prices may differ between variants.
- The stock shown in the catalog for a product with variants is the sum of all its variants' stock. The catalog card shows the cheapest variant's price prefixed with "From".
- The variant is selected on the product detail page. The price and stock shown on the detail page follow the selected variant, and a variant that is out of stock cannot be selected.
- The quantity added to the cart must not exceed the selected variant's stock.
- The same product with different variants is recorded as separate cart lines. Adding the same variant as an existing line combines the quantity into that line.
- The price charged in the cart, the order summary, and the order record is the selected variant's price, and the variant name is displayed in the cart, the summary, the confirmation, and the order history.

