import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  LogOut,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type Product, type ProductVariant } from "@/data/products";
import {
  calculateSummary,
  formatRupiah,
  paymentFee,
  paymentLabel,
  shippingForProvince,
  PAYMENT_METHODS,
  PROVINCES,
  type PromoResult,
} from "@/lib/pricing";
import { validateCheckout, type CheckoutErrors, type CheckoutForm } from "@/lib/validation";
import {
  DEMO_ACCOUNT,
  loadAccounts,
  loadSessionEmail,
  saveSessionEmail,
  validateRegister,
  type Account,
  type RegisterErrors,
  type RegisterForm,
} from "@/lib/account";
import {
  advanceOrder,
  ApiError,
  cancelOrder,
  createOrder,
  payOrder,
  fetchOrders,
  fetchProduct,
  fetchProductsPage,
  loginAccount,
  registerAccount,
  validatePromo,
  type Order,
} from "@/lib/api";

type View =
  | "catalog"
  | "detail"
  | "cart"
  | "checkout"
  | "confirmation"
  | "login"
  | "wishlist"
  | "orders";
type SortKey = "relevance" | "price-asc" | "price-desc" | "rating" | "name";

interface CartItem {
  product: Product;
  variant: ProductVariant | null;
  qty: number;
}

function cartKey(item: CartItem): string {
  return item.variant ? `${item.product.id}:${item.variant.id}` : item.product.id;
}

function unitPrice(item: CartItem): number {
  return item.variant ? item.variant.price : item.product.price;
}

const NO_PROMO: PromoResult = { code: null, discount: 0, freeShipping: false, error: null };
const PAGE_SIZE = 8;

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function ProductImage({
  product,
  emojiClassName = "text-6xl",
}: {
  product: Product;
  emojiClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (product.imageUrl && !failed) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`grid h-full w-full place-items-center bg-gradient-to-br from-secondary via-accent to-secondary ${emojiClassName}`}
    >
      {product.emoji}
    </span>
  );
}

export default function App() {
  const [view, setView] = useState<View>("catalog");
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortKey>("relevance");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [detailQty, setDetailQty] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<PromoResult>(NO_PROMO);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutForm>({
    name: "",
    email: "",
    phone: "",
    address: "",
    province: "",
    city: "",
    postalCode: "",
    paymentMethod: "",
  });
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [order, setOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<Account[]>(() => loadAccounts());
  const [user, setUser] = useState<Account | null>(() => {
    const email = loadSessionEmail();
    if (!email) return null;
    return loadAccounts().find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null;
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerForm, setRegisterForm] = useState<RegisterForm>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [registerErrors, setRegisterErrors] = useState<RegisterErrors>({});

  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadJson<string[]>("tokoserba-wishlist", []),
  );
  const [recent, setRecent] = useState<string[]>(() =>
    loadJson<string[]>("tokoserba-recently-viewed", []),
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  };

  const loadCatalog = async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const result = await fetchProductsPage({ page: 1, pageSize: 100 });
      setCatalog(result.data);
    } catch {
      setCatalogError("The product catalog failed to load. Please try again.");
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
    fetchOrders()
      .then(setOrders)
      .catch(() => setOrders([]));
  }, []);

  const visibleProducts = useMemo(() => {
    let result = catalog.filter((p) => category === "All" || p.category === category);
    if (search.trim()) {
      result = result.filter((p) => p.name.includes(search.trim()));
    }
    const min = priceMin.trim() === "" ? 0 : Number(priceMin);
    const max = priceMax.trim() === "" ? Number.POSITIVE_INFINITY : Number(priceMax);
    result = result.filter((p) => p.price >= min && p.price < max);
    const sorted = [...result];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        sorted.sort((a, b) => a.rating - b.rating);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
    return sorted;
  }, [catalog, search, category, sort, priceMin, priceMax]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE));
  const pagedProducts = visibleProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const subtotal = cart.reduce((sum, item) => sum + unitPrice(item) * item.qty, 0);
  const summary = calculateSummary(subtotal, promo);
  const checkoutSummary = calculateSummary(
    subtotal,
    promo,
    form.province ? shippingForProvince(form.province) : undefined,
    paymentFee(form.paymentMethod),
  );
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const addToCart = (product: Product, qty: number, variant: ProductVariant | null = null) => {
    if (product.stock === 0) return;
    if (variant && variant.stock === 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, qty: Math.min(qty, product.stock) }
            : item,
        );
      }
      return [...prev, { product, variant, qty: Math.min(qty, product.stock) }];
    });
    showToast(
      variant
        ? `${product.name} (${variant.name}) added to your cart.`
        : `${product.name} added to your cart.`,
    );
  };

  const changeQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) =>
        cartKey(item) === key
          ? { ...item, qty: Math.max(1, item.qty + delta) }
          : item,
      ),
    );
  };

  const removeItem = (key: string) => {
    setCart((prev) => prev.filter((item) => cartKey(item) !== key));
  };

  const handleApplyPromo = async () => {
    setBusy("promo");
    try {
      const result = await validatePromo(promoInput, subtotal);
      setPromo({
        code: result.code,
        discount: result.discount,
        freeShipping: result.freeShipping,
        error: null,
      });
      setPromoMessage(`Promo code ${result.code} has been applied successfully.`);
    } catch (error) {
      setPromoMessage(
        error instanceof ApiError
          ? error.message
          : "The promo code could not be verified. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const openDetail = (product: Product) => {
    setSelected(product);
    setSelectedVariantId(product.variants?.[0]?.id ?? "");
    fetchProduct(product.id)
      .then((fresh) => {
        if (fresh) setSelected(fresh);
      })
      .catch(() => undefined);
    setDetailQty(1);
    setRecent((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 4);
      saveJson("tokoserba-recently-viewed", next);
      return next;
    });
    setView("detail");
    window.scrollTo({ top: 0 });
  };

  const addWishlist = (product: Product) => {
    setWishlist((prev) => {
      const next = [...prev, product.id];
      saveJson("tokoserba-wishlist", next);
      return next;
    });
    showToast(`${product.name} added to your wishlist.`);
  };

  const removeWishlistAt = (index: number) => {
    setWishlist((prev) => {
      const next = prev.filter((_, i) => i !== index);
      saveJson("tokoserba-wishlist", next);
      return next;
    });
  };

  const prefillFromAccount = (account: Account) => {
    setForm((prev) => ({
      ...prev,
      name: prev.name || account.name,
      email: prev.email || account.email,
    }));
  };

  const handleRegister = async () => {
    const validation = validateRegister(registerForm, accounts);
    setRegisterErrors(validation);
    if (Object.keys(validation).length > 0) return;
    setBusy("register");
    try {
      const registered = await registerAccount({
        name: registerForm.name.trim(),
        email: registerForm.email.trim(),
        password: registerForm.password,
        confirmPassword: registerForm.confirmPassword,
      });
      const account: Account = { ...registered, password: registerForm.password };
      setAccounts(loadAccounts());
      setUser(account);
      saveSessionEmail(account.email);
      prefillFromAccount(account);
      setRegisterForm({ name: "", email: "", password: "", confirmPassword: "" });
      showToast(`Welcome, ${account.name}. Your account has been created successfully.`);
      setView("catalog");
    } catch (error) {
      if (error instanceof ApiError && error.body.error?.fields) {
        setRegisterErrors(error.body.error.fields as RegisterErrors);
      } else {
        showToast("Registration failed. Please try again.");
      }
    } finally {
      setBusy(null);
    }
  };

  const handleLogin = async () => {
    setBusy("login");
    try {
      const loggedIn = await loginAccount({
        email: loginForm.email.trim(),
        password: loginForm.password,
      });
      const account: Account = { ...loggedIn, password: loginForm.password };
      setLoginError(null);
      setUser(account);
      saveSessionEmail(account.email);
      prefillFromAccount(account);
      setLoginForm({ email: "", password: "" });
      showToast(`Welcome back, ${account.name}.`);
      setView("catalog");
    } catch {
      setLoginError("The email or password is incorrect. Please check and try again.");
    } finally {
      setBusy(null);
    }
  };

  const handleLogout = () => {
    setUser(null);
    saveSessionEmail(null);
    showToast("You have been signed out of your account.");
    setView("catalog");
  };

  const submitOrder = async () => {
    const validation = validateCheckout(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    setBusy("orders");
    try {
      const newOrder = await createOrder({
        items: cart.map((item) => ({
          productId: item.product.id,
          variantId: item.variant?.id ?? null,
          qty: item.qty,
        })),
        promoCode: promo.code,
        province: form.province,
        customer: form,
      });
      setOrder(newOrder);
      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setPromo(NO_PROMO);
      setPromoInput("");
      setPromoMessage(null);
      setView("confirmation");
      window.scrollTo({ top: 0 });
    } catch (error) {
      if (error instanceof ApiError && error.body.error?.fields) {
        setErrors(error.body.error.fields as CheckoutErrors);
      } else {
        showToast("Your order could not be created. Please try again.");
      }
    } finally {
      setBusy(null);
    }
  };

  const refreshOrders = () => {
    fetchOrders()
      .then(setOrders)
      .catch(() => undefined);
  };

  const runOrderAction = async (
    action: (number: string) => Promise<Order>,
    number: string,
    message: string,
  ) => {
    setBusy(`order-${number}`);
    try {
      const updated = await action(number);
      setOrders((prev) => prev.map((o) => (o.number === number ? updated : o)));
      if (order && order.number === number) setOrder(updated);
      showToast(message);
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : "The action could not be completed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const field = (
    label: string,
    key: keyof CheckoutForm,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="space-y-1.5">
      <label htmlFor={key} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={key}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
      {errors[key] && <p className="text-sm text-destructive">{errors[key]}</p>}
    </div>
  );

  const stockLabel = (product: Product) => {
    if (product.stock === 0) return <span className="text-destructive">Out of stock</span>;
    if (product.stock <= 10) {
      return (
        <span>
          In stock: {product.stock}{" "}
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            Low stock
          </span>
        </span>
      );
    }
    return <span>In stock: {product.stock}</span>;
  };

  const productCard = (product: Product) => (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
      <div className="relative">
        <button
          className="block aspect-[4/3] w-full overflow-hidden bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          onClick={() => openDetail(product)}
          aria-label={`View details for ${product.name}`}
        >
          <ProductImage product={product} />
        </button>
        {product.stock === 0 ? (
          <Badge variant="destructive" className="absolute left-2 top-2 shadow">
            Out of stock
          </Badge>
        ) : product.stock <= 10 ? (
          <Badge className="absolute left-2 top-2 border-transparent bg-amber-400 text-amber-950 shadow hover:bg-amber-400">
            Low stock
          </Badge>
        ) : null}
        <button
          className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-card/90 shadow backdrop-blur transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => addWishlist(product)}
          aria-label={`Add ${product.name} to wishlist`}
        >
          <Heart
            className={
              wishlist.includes(product.id)
                ? "size-5 fill-rose-500 text-rose-500"
                : "size-5 text-muted-foreground"
            }
          />
        </button>
      </div>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary">{product.category}</Badge>
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <Star className="size-4 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>
        <CardTitle className="line-clamp-2 min-h-10 text-base leading-snug">{product.name}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pb-2">
        <p className="text-lg font-extrabold tracking-tight text-primary">
          {product.variants && product.variants.length > 0
            ? `From ${formatRupiah(Math.min(...product.variants.map((v) => v.price)))}`
            : formatRupiah(product.price)}
        </p>
        <p className="text-sm text-muted-foreground">{stockLabel(product)}</p>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          disabled={product.stock === 0}
          onClick={() =>
            product.variants && product.variants.length > 0
              ? openDetail(product)
              : addToCart(product, 1)
          }
        >
          <ShoppingCart />
          {product.stock === 0
            ? "Out of stock"
            : product.variants && product.variants.length > 0
              ? "Select Variant"
              : "Add to Cart"}
        </Button>
      </CardFooter>
    </Card>
  );

  const summaryBlock = (s: typeof summary) => (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd className="font-medium">{formatRupiah(s.subtotal)}</dd>
      </div>
      {s.discount > 0 && (
        <div className="flex justify-between text-primary">
          <dt>Promo discount {promo.code}</dt>
          <dd className="font-medium">−{formatRupiah(s.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt>Shipping</dt>
        <dd className="font-medium">{s.shipping === 0 ? "Free" : formatRupiah(s.shipping)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>Tax (VAT 11%)</dt>
        <dd className="font-medium">{formatRupiah(s.tax)}</dd>
      </div>
      {s.adminFee > 0 && (
        <div className="flex justify-between">
          <dt>Payment admin fee</dt>
          <dd className="font-medium">{formatRupiah(s.adminFee)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
        <dt>Total</dt>
        <dd>{formatRupiah(s.total)}</dd>
      </div>
    </dl>
  );

  const relatedProducts = selected
    ? catalog.filter((p) => p.category === selected.category).slice(0, 4)
    : [];
  const recentProducts = recent
    .map((id) => catalog.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-card/85 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <button
            className="flex items-center gap-2 rounded-md text-xl font-extrabold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setView("catalog")}
            aria-label="TokoSerba home"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <ShoppingCart className="size-5" />
            </span>
            TokoSerba
          </button>
          <nav className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={() => setView("wishlist")}>
              <Heart />
              Wishlist
              {wishlist.length > 0 && <Badge>{wishlist.length}</Badge>}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                refreshOrders();
                setView("orders");
              }}
            >
              <Package />
              Order History
            </Button>
            {user ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <User className="size-4" /> {user.name}
                </span>
                <Button variant="ghost" onClick={handleLogout}>
                  <LogOut /> Sign Out
                </Button>
              </>
            ) : (
              <Button variant="ghost" onClick={() => setView("login")}>
                <User /> Sign In
              </Button>
            )}
            <Button variant="outline" onClick={() => setView("cart")}>
              <ShoppingCart />
              Cart
              {cartCount > 0 && <Badge>{cartCount}</Badge>}
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <AnimatePresence mode="wait">
          {view === "catalog" && (
            <motion.section
              key="catalog"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#0b6a58] to-[#083f36] text-primary-foreground shadow-lg shadow-primary/20"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/10 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-amber-300/20 blur-3xl"
                />
                <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1.15fr_0.85fr] md:p-10">
                  <div>
                    <Badge className="border-white/25 bg-white/15 text-white shadow-none hover:bg-white/15">
                      Electronics · Household · Sports · Beauty
                    </Badge>
                    <h1 className="mt-4 max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                      Everyday essentials, made easier.
                    </h1>
                    <p className="mt-3 max-w-xl leading-relaxed text-primary-foreground/85">
                      Quality picks for work, home, training, and self-care — with clear
                      prices, honest stock, and free shipping on qualifying orders.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <Button
                        size="lg"
                        className="bg-white text-primary shadow hover:bg-white/90"
                        onClick={() =>
                          document
                            .getElementById("catalog-products")
                            ?.scrollIntoView({ behavior: "smooth", block: "start" })
                        }
                      >
                        Shop now
                      </Button>
                      <div className="flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="rounded-full border border-dashed border-white/40 bg-white/10 px-3 py-1.5">
                          HEMAT10
                        </span>
                        <span className="rounded-full border border-dashed border-white/40 bg-white/10 px-3 py-1.5">
                          GRATISONGKIR
                        </span>
                      </div>
                    </div>
                    <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                      <div>
                        <dt className="text-primary-foreground/70">Products</dt>
                        <dd className="text-lg font-extrabold">16 curated picks</dd>
                      </div>
                      <div>
                        <dt className="text-primary-foreground/70">Categories</dt>
                        <dd className="text-lg font-extrabold">4 departments</dd>
                      </div>
                      <div>
                        <dt className="text-primary-foreground/70">Checkout</dt>
                        <dd className="text-lg font-extrabold">Fast &amp; simple</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="group relative hidden overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/25 md:block">
                    <img
                      src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=80&auto=format&fit=crop"
                      alt="Inside the TokoSerba store"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-xl bg-card/90 px-3 py-2 text-sm font-semibold text-card-foreground shadow backdrop-blur">
                      <Star className="size-4 fill-amber-400 text-amber-400" />
                      Loved for everyday value
                    </div>
                  </div>
                </div>
              </motion.div>

              <div id="catalog-products" className="mb-3 flex scroll-mt-24 flex-col gap-3 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Search products…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search products"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <Button
                      key={c}
                      size="sm"
                      variant={category === c ? "default" : "outline"}
                      onClick={() => setCategory(c)}
                    >
                      {c}
                    </Button>
                  ))}
                </div>
                <select
                  className="h-10 rounded-md border border-input bg-card px-3 text-sm shadow-sm"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  aria-label="Sort products"
                >
                  <option value="relevance">Most relevant</option>
                  <option value="price-asc">Lowest price</option>
                  <option value="price-desc">Highest price</option>
                  <option value="rating">Highest rating</option>
                  <option value="name">Name A–Z</option>
                </select>
              </div>

              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Price range</span>
                <Input
                  className="w-36"
                  placeholder="Minimum price"
                  inputMode="numeric"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value.replace(/[^\d]/g, ""))}
                  aria-label="Minimum price"
                />
                <span className="text-muted-foreground">to</span>
                <Input
                  className="w-36"
                  placeholder="Maximum price"
                  inputMode="numeric"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value.replace(/[^\d]/g, ""))}
                  aria-label="Maximum price"
                />
                {(priceMin || priceMax) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setPriceMin("");
                      setPriceMax("");
                    }}
                  >
                    Clear price range
                  </Button>
                )}
                <span className="ml-auto text-sm text-muted-foreground">
                  {visibleProducts.length} products found
                </span>
              </div>

              {catalogLoading ? (
                <div
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  role="status"
                  aria-label="Loading products"
                >
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Card key={i} className="overflow-hidden">
                      <div className="aspect-[4/3] animate-pulse bg-secondary" />
                      <CardContent className="space-y-3 py-5">
                        <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                        <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
                        <div className="h-10 animate-pulse rounded-md bg-muted" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : catalogError ? (
                <Card>
                  <CardContent className="space-y-4 py-16 text-center text-muted-foreground">
                    <p>{catalogError}</p>
                    <Button onClick={() => void loadCatalog()}>Try again</Button>
                  </CardContent>
                </Card>
              ) : visibleProducts.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
                    <span className="grid size-14 place-items-center rounded-full bg-secondary text-primary">
                      <Search className="size-6" />
                    </span>
                    <p className="font-semibold text-foreground">No products found</p>
                    <p>Please try a different keyword or category.</p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {pagedProducts.map((product) => (
                      <div key={product.id}>{productCard(product)}</div>
                    ))}
                  </div>
                  {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-3">
                      <Button
                        variant="outline"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft /> Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Next <ChevronRight />
                      </Button>
                    </div>
                  )}
                </>
              )}

              {recentProducts.length > 0 && (
                <section className="mt-12">
                  <h2 className="mb-4 text-xl font-extrabold">Recently Viewed</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {recentProducts.map((product) => (
                      <div key={product.id}>{productCard(product)}</div>
                    ))}
                  </div>
                </section>
              )}
            </motion.section>
          )}

          {view === "detail" && selected && (
            <motion.section
              key="detail"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Button variant="ghost" className="mb-4" onClick={() => setView("catalog")}>
                <ArrowLeft /> Back to catalog
              </Button>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="group relative aspect-[4/3] overflow-hidden rounded-3xl bg-secondary shadow-md ring-1 ring-border md:aspect-auto md:min-h-[28rem]">
                  <ProductImage product={selected} emojiClassName="text-9xl" />
                  <Badge variant="secondary" className="absolute left-3 top-3 shadow">
                    {selected.category}
                  </Badge>
                </div>
                <div className="space-y-4">
                  <Badge variant="secondary">{selected.category}</Badge>
                  <h1 className="text-3xl font-extrabold leading-tight">{selected.name}</h1>
                  <p className="inline-flex items-center gap-1 text-muted-foreground">
                    <Star className="size-4 fill-amber-400 text-amber-400" />
                    Rating {selected.rating.toFixed(1)} out of 5
                  </p>
                  <p className="text-2xl font-bold text-primary">{formatRupiah(selected.price)}</p>
                  <p className="leading-relaxed text-muted-foreground">{selected.description}</p>
                  <p className="text-sm text-muted-foreground">{stockLabel(selected)}</p>
                  {selected.variants && selected.variants.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Select a variant</span>
                      <div className="flex flex-wrap gap-2">
                        {selected.variants.map((variant) => (
                          <Button
                            key={variant.id}
                            size="sm"
                            variant={selectedVariantId === variant.id ? "default" : "outline"}
                            disabled={variant.stock === 0}
                            onClick={() => {
                              setSelectedVariantId(variant.id);
                              setDetailQty(1);
                            }}
                          >
                            {variant.name} · {formatRupiah(variant.price)} ·{" "}
                            {variant.stock === 0 ? "Out of stock" : `${variant.stock} in stock`}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">Quantity</span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Decrease quantity"
                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      >
                        <Minus />
                      </Button>
                      <span className="w-8 text-center font-semibold">{detailQty}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Increase quantity"
                        onClick={() => setDetailQty((q) => Math.min(selected.stock, q + 1))}
                      >
                        <Plus />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="lg"
                      disabled={selected.stock === 0}
                      onClick={() =>
                        addToCart(
                          selected,
                          detailQty,
                          selected.variants?.find((v) => v.id === selectedVariantId) ?? null,
                        )
                      }
                    >
                      <ShoppingCart />
                      {selected.stock === 0 ? "Out of stock" : "Add to Cart"}
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => addWishlist(selected)}>
                      <Heart
                        className={
                          wishlist.includes(selected.id)
                            ? "fill-rose-500 text-rose-500"
                            : undefined
                        }
                      />
                      Wishlist
                    </Button>
                  </div>
                </div>
              </div>

              <section className="mt-12">
                <h2 className="mb-4 text-xl font-extrabold">Related Products</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {relatedProducts.map((product) => (
                    <div key={product.id}>{productCard(product)}</div>
                  ))}
                </div>
              </section>
            </motion.section>
          )}

          {view === "login" && (
            <motion.section
              key="login"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mx-auto max-w-md"
            >
              <Card>
                <CardHeader>
                  <CardTitle>{authMode === "login" ? "Sign In to Your Account" : "Create a New Account"}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={authMode === "login" ? "default" : "outline"}
                      onClick={() => setAuthMode("login")}
                    >
                      Sign In
                    </Button>
                    <Button
                      variant={authMode === "register" ? "default" : "outline"}
                      onClick={() => setAuthMode("register")}
                    >
                      Register
                    </Button>
                  </div>

                  {authMode === "login" ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label htmlFor="login-email" className="text-sm font-medium">
                          Email
                        </label>
                        <Input
                          id="login-email"
                          type="email"
                          value={loginForm.email}
                          onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                          placeholder="name@example.com"
                          autoComplete="email"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="login-password" className="text-sm font-medium">
                          Password
                        </label>
                        <Input
                          id="login-password"
                          type="password"
                          value={loginForm.password}
                          onChange={(e) =>
                            setLoginForm({ ...loginForm, password: e.target.value })
                          }
                          placeholder="Your password"
                          autoComplete="current-password"
                        />
                      </div>
                      {loginError && <p className="text-sm text-destructive">{loginError}</p>}
                      <Button className="w-full" size="lg" onClick={handleLogin} disabled={busy === "login"}>
                        {busy === "login" ? "Processing…" : "Sign In"}
                      </Button>
                      <div className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
                        <p className="font-semibold">Demo account</p>
                        <p className="mt-1">
                          Email: <span className="font-mono">{DEMO_ACCOUNT.email}</span>
                          <br />
                          Password: <span className="font-mono">{DEMO_ACCOUNT.password}</span>
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() =>
                            setLoginForm({
                              email: DEMO_ACCOUNT.email,
                              password: DEMO_ACCOUNT.password,
                            })
                          }
                        >
                          Use demo account
                        </Button>
                      </div>
                      <p className="text-center text-sm text-muted-foreground">
                        Don't have an account?{" "}
                        <button
                          className="font-semibold text-primary underline"
                          onClick={() => setAuthMode("register")}
                        >
                          Register here
                        </button>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label htmlFor="register-name" className="text-sm font-medium">
                          Full name
                        </label>
                        <Input
                          id="register-name"
                          value={registerForm.name}
                          onChange={(e) =>
                            setRegisterForm({ ...registerForm, name: e.target.value })
                          }
                          placeholder="Example: Aldi Ahmad"
                          autoComplete="name"
                        />
                        {registerErrors.name && (
                          <p className="text-sm text-destructive">{registerErrors.name}</p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="register-email" className="text-sm font-medium">
                          Email
                        </label>
                        <Input
                          id="register-email"
                          type="email"
                          value={registerForm.email}
                          onChange={(e) =>
                            setRegisterForm({ ...registerForm, email: e.target.value })
                          }
                          placeholder="name@example.com"
                          autoComplete="email"
                        />
                        {registerErrors.email && (
                          <p className="text-sm text-destructive">{registerErrors.email}</p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="register-password" className="text-sm font-medium">
                          Password
                        </label>
                        <Input
                          id="register-password"
                          type="password"
                          value={registerForm.password}
                          onChange={(e) =>
                            setRegisterForm({ ...registerForm, password: e.target.value })
                          }
                          placeholder="At least 8 characters"
                          autoComplete="new-password"
                        />
                        {registerErrors.password && (
                          <p className="text-sm text-destructive">{registerErrors.password}</p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="register-confirmation" className="text-sm font-medium">
                          Confirm password
                        </label>
                        <Input
                          id="register-confirmation"
                          type="password"
                          value={registerForm.confirmPassword}
                          onChange={(e) =>
                            setRegisterForm({ ...registerForm, confirmPassword: e.target.value })
                          }
                          placeholder="Re-enter your password"
                          autoComplete="new-password"
                        />
                        {registerErrors.confirmPassword && (
                          <p className="text-sm text-destructive">{registerErrors.confirmPassword}</p>
                        )}
                      </div>
                      <Button className="w-full" size="lg" onClick={handleRegister} disabled={busy === "register"}>
                        {busy === "register" ? "Processing…" : "Create Account"}
                      </Button>
                      <p className="text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <button
                          className="font-semibold text-primary underline"
                          onClick={() => setAuthMode("login")}
                        >
                          Sign in here
                        </button>
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.section>
          )}

          {view === "wishlist" && (
            <motion.section
              key="wishlist"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="mb-4 text-2xl font-extrabold">Wishlist</h1>
              {wishlist.length === 0 ? (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    Your wishlist is empty. Tap the heart icon on a product to
                    save it here.
                    <div className="mt-4">
                      <Button onClick={() => setView("catalog")}>View catalog</Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {wishlist.map((id, index) => {
                    const product = catalog.find((p) => p.id === id);
                    if (!product) return null;
                    return (
                      <Card key={`${id}-${index}`}>
                        <CardContent className="flex flex-wrap items-center gap-4 py-4">
                          <span className="group block size-16 shrink-0 overflow-hidden rounded-xl bg-secondary ring-1 ring-border">
                            <ProductImage product={product} emojiClassName="text-4xl" />
                          </span>
                          <div className="min-w-44 flex-1">
                            <p className="font-semibold leading-snug">{product.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatRupiah(product.price)} · {stockLabel(product)}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            disabled={product.stock === 0}
                            onClick={() =>
                              product.variants && product.variants.length > 0
                                ? openDetail(product)
                                : addToCart(product, 1)
                            }
                          >
                            <ShoppingCart />{" "}
                            {product.variants && product.variants.length > 0
                              ? "Select Variant"
                              : "Add to Cart"}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${product.name} from wishlist`}
                            onClick={() => removeWishlistAt(index)}
                          >
                            <Trash2 />
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}

          {view === "cart" && (
            <motion.section
              key="cart"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid gap-6 lg:grid-cols-[1fr_380px]"
            >
              <div>
                <h1 className="mb-4 text-2xl font-extrabold">Shopping Cart</h1>
                {cart.length === 0 ? (
                  <Card>
                    <CardContent className="py-16 text-center text-muted-foreground">
                      Your cart is empty.
                      <div className="mt-4">
                        <Button onClick={() => setView("catalog")}>View catalog</Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence>
                      {cart.map((item) => (
                        <motion.div
                          key={cartKey(item)}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -24 }}
                        >
                          <Card>
                            <CardContent className="flex flex-wrap items-center gap-4 py-4">
                              <span className="group block size-16 shrink-0 overflow-hidden rounded-xl bg-secondary ring-1 ring-border">
                                <ProductImage product={item.product} emojiClassName="text-4xl" />
                              </span>
                              <div className="min-w-44 flex-1">
                                <p className="font-semibold leading-snug">
                                  {item.product.name}
                                  {item.variant ? ` (${item.variant.name})` : ""}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {formatRupiah(unitPrice(item))} per item
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  aria-label="Decrease quantity"
                                  onClick={() => changeQty(cartKey(item), -1)}
                                >
                                  <Minus />
                                </Button>
                                <span className="w-8 text-center font-semibold">{item.qty}</span>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  aria-label="Increase quantity"
                                  onClick={() => changeQty(cartKey(item), 1)}
                                >
                                  <Plus />
                                </Button>
                              </div>
                              <p className="w-32 text-right font-bold">
                                {formatRupiah(unitPrice(item) * item.qty)}
                              </p>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Remove ${item.product.name} from cart`}
                                onClick={() => removeItem(cartKey(item))}
                              >
                                <Trash2 />
                              </Button>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Promo code"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      aria-label="Promo code"
                    />
                    <Button variant="secondary" onClick={handleApplyPromo} disabled={cart.length === 0 || busy === "promo"}>
                      Apply
                    </Button>
                  </div>
                  {promoMessage && <p className="text-sm text-muted-foreground">{promoMessage}</p>}
                  {summaryBlock(summary)}
                  <p className="text-xs text-muted-foreground">
                    The shipping cost on this page is an estimate based on the Central Java rate. The final rate
                    depends on the destination province selected at checkout.
                  </p>
                  <Button
                    className="w-full"
                    size="lg"
                    disabled={cart.length === 0}
                    onClick={() => setView("checkout")}
                  >
                    Proceed to Checkout
                  </Button>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {view === "checkout" && (
            <motion.section
              key="checkout"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid gap-6 lg:grid-cols-[1fr_380px]"
            >
              <div>
                <Button variant="ghost" className="mb-4" onClick={() => setView("cart")}>
                  <ArrowLeft /> Back to cart
                </Button>
                <h1 className="mb-4 text-2xl font-extrabold">Checkout</h1>
                <Card>
                  <CardContent className="grid gap-4 py-6 sm:grid-cols-2">
                    {field("Full name", "name", { placeholder: "Example: Aldi Ahmad", autoComplete: "name" })}
                    {field("Email", "email", { placeholder: "name@example.com", type: "email", autoComplete: "email" })}
                    {field("Phone number", "phone", { placeholder: "08xxxxxxxxxx", inputMode: "numeric", autoComplete: "tel" })}
                    <div className="space-y-1.5">
                      <label htmlFor="province" className="text-sm font-medium">
                        Destination province
                      </label>
                      <select
                        id="province"
                        className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm"
                        value={form.province}
                        onChange={(e) => setForm({ ...form, province: e.target.value })}
                      >
                        <option value="">Select a province</option>
                        {PROVINCES.map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      {errors.province && (
                        <p className="text-sm text-destructive">{errors.province}</p>
                      )}
                    </div>
                    {field("City", "city", { placeholder: "Example: North Jakarta", autoComplete: "address-level2" })}
                    <div className="sm:col-span-2">
                      {field("Full address", "address", { placeholder: "Street name, house number, RT/RW, village, district", autoComplete: "street-address" })}
                    </div>
                    {field("Postal code", "postalCode", { placeholder: "Example: 14350", inputMode: "numeric", autoComplete: "postal-code" })}
                    <div className="space-y-1.5">
                      <label htmlFor="paymentMethod" className="text-sm font-medium">
                        Payment method
                      </label>
                      <select
                        id="paymentMethod"
                        className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm"
                        value={form.paymentMethod}
                        onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                      >
                        <option value="">Select a payment method</option>
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label} (admin fee {formatRupiah(m.adminFee)})
                          </option>
                        ))}
                      </select>
                      {errors.paymentMethod && (
                        <p className="text-sm text-destructive">{errors.paymentMethod}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="h-fit lg:mt-16">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {cart.map((item) => (
                      <li key={cartKey(item)} className="flex justify-between gap-2">
                        <span>
                          {item.product.name}
                          {item.variant ? ` (${item.variant.name})` : ""} × {item.qty}
                        </span>
                        <span>{formatRupiah(unitPrice(item) * item.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t border-border pt-3">{summaryBlock(checkoutSummary)}</div>
                  <Button className="w-full" size="lg" disabled={cart.length === 0 || busy === "orders"} onClick={submitOrder}>
                    {busy === "orders" ? "Processing…" : "Place Order"}
                  </Button>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {view === "confirmation" && order && (
            <motion.section
              key="confirmation"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="mx-auto max-w-xl"
            >
              <Card>
                <CardContent className="space-y-4 py-10 text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    className="mx-auto grid size-16 place-items-center rounded-full bg-secondary text-primary"
                  >
                    <CheckCircle2 className="size-9" />
                  </motion.div>
                  <h1 className="text-2xl font-extrabold">Order placed successfully</h1>
                  <p className="text-muted-foreground">
                    Thank you, {order.name}. Your order number is{" "}
                    <span className="font-semibold text-foreground">{order.number}</span>.
                  </p>
                  <div className="space-y-1 text-sm">
                    <p>
                      Order status: <Badge variant="secondary">{order.status}</Badge>
                    </p>
                    {order.paymentMethod && (
                      <p className="text-muted-foreground">
                        Payment method: {paymentLabel(order.paymentMethod)}
                      </p>
                    )}
                    {order.status === "Awaiting Payment" && order.paymentDeadline && (
                      <p className="text-muted-foreground">
                        Please complete your payment before{" "}
                        {new Date(order.paymentDeadline).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        .
                      </p>
                    )}
                    {order.paymentMethod === "cod" && (
                      <p className="text-muted-foreground">
                        Payment is made in cash when your order is received.
                      </p>
                    )}
                  </div>
                  <ul className="space-y-1 text-left text-sm">
                    {order.items.map((item, index) => (
                      <li key={index} className="flex justify-between gap-2">
                        <span>
                          {item.product.name}
                          {item.variant ? ` (${item.variant.name})` : ""} × {item.qty}
                        </span>
                        <span>
                          {formatRupiah((item.price ?? item.product.price) * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-between border-t border-border pt-3 font-bold">
                    <span>Total paid</span>
                    <span>{formatRupiah(order.total)}</span>
                  </div>
                  <div className="grid gap-2">
                    {order.status === "Awaiting Payment" && (
                      <Button
                        className="w-full"
                        size="lg"
                        disabled={busy === `order-${order.number}`}
                        onClick={() =>
                          runOrderAction(
                            payOrder,
                            order.number,
                            "Payment confirmed. Your order is now being processed.",
                          )
                        }
                      >
                        I Have Paid
                      </Button>
                    )}
                    <Button
                      className="w-full"
                      size="lg"
                      variant={order.status === "Awaiting Payment" ? "outline" : "default"}
                      onClick={() => setView("catalog")}
                    >
                      Continue shopping
                    </Button>
                    <Button
                      className="w-full"
                      size="lg"
                      variant="outline"
                      onClick={() => {
                        refreshOrders();
                        setView("orders");
                      }}
                    >
                      View order history
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {view === "orders" && (
            <motion.section
              key="orders"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="mb-4 text-2xl font-extrabold">Order History</h1>
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    No orders have been placed from this browser yet.
                    <div className="mt-4">
                      <Button onClick={() => setView("catalog")}>View catalog</Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => {
                    return (
                      <Card key={o.number}>
                        <CardContent className="space-y-3 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">{o.number}</span>
                            <Badge variant="secondary">{o.status}</Badge>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(o.date)}
                            </span>
                            <span className="ml-auto text-sm text-muted-foreground">
                              {o.items.length} item
                            </span>
                            <span className="font-bold">{formatRupiah(o.total)}</span>
                          </div>
                          {o.paymentMethod && (
                            <p className="text-sm text-muted-foreground">
                              Payment method: {paymentLabel(o.paymentMethod)}
                              {o.status === "Awaiting Payment" && o.paymentDeadline
                                ? ` · Payment deadline: ${new Date(
                                    o.paymentDeadline,
                                  ).toLocaleString("en-GB", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}`
                                : ""}
                            </p>
                          )}
                          <ul className="space-y-1 text-sm text-muted-foreground">
                            {o.items.map((item, index) => (
                              <li key={index} className="flex justify-between gap-2">
                                <span>
                                  {item.product.name}
                                  {item.variant ? ` (${item.variant.name})` : ""} × {item.qty}
                                </span>
                                <span>
                                  {formatRupiah(
                                    (item.price ?? item.product.price) * item.qty,
                                  )}
                                </span>
                              </li>
                            ))}
                          </ul>
                          {o.statusHistory && o.statusHistory.length > 0 && (
                            <ol className="space-y-1 border-l-2 border-border pl-4 text-sm text-muted-foreground">
                              {o.statusHistory.map((h, index) => (
                                <li key={index}>
                                  <span className="font-medium text-foreground">
                                    {h.status}
                                  </span>{" "}
                                  · {formatDate(h.date)}
                                </li>
                              ))}
                            </ol>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {o.status === "Awaiting Payment" && (
                              <Button
                                size="sm"
                                disabled={busy === `order-${o.number}`}
                                onClick={() =>
                                  runOrderAction(
                                    payOrder,
                                    o.number,
                                    "Payment confirmed. Your order is now being processed.",
                                  )
                                }
                              >
                                Confirm Payment
                              </Button>
                            )}
                            {(o.status === "Awaiting Payment" ||
                              o.status === "Processing") && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy === `order-${o.number}`}
                                onClick={() =>
                                  runOrderAction(
                                    cancelOrder,
                                    o.number,
                                    "Your order has been cancelled successfully.",
                                  )
                                }
                              >
                                Cancel Order
                              </Button>
                            )}
                            {o.status === "Processing" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy === `order-${o.number}`}
                                onClick={() =>
                                  runOrderAction(
                                    advanceOrder,
                                    o.number,
                                    "Your order is being shipped (simulation).",
                                  )
                                }
                              >
                                Simulate Shipment
                              </Button>
                            )}
                            {o.status === "Shipped" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy === `order-${o.number}`}
                                onClick={() =>
                                  runOrderAction(
                                    advanceOrder,
                                    o.number,
                                    "Your order has been received (simulation).",
                                  )
                                }
                              >
                                Simulate Order Received
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}
          </AnimatePresence>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-primary">
              <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
                <ShoppingCart className="size-4" />
              </span>
              TokoSerba
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Everyday essentials across electronics, household, sports, and beauty —
              clear prices and honest stock, every day.
            </p>
          </div>
          <nav aria-label="Shop by category" className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide">Shop</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <li key={c}>
                  <button
                    className="rounded transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      setCategory(c);
                      setView("catalog");
                    }}
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide">Help</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Track orders from Order History</li>
              <li>Promo codes apply in your cart</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide">Good to know</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Free shipping on qualifying orders</li>
              <li>Bank Transfer, E-Wallet, or COD</li>
              <li>Low-stock items are labelled clearly</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} TokoSerba. Everyday essentials, made easier.
        </div>
      </footer>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background shadow-lg"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
