export interface Account {
  name: string;
  email: string;
  password: string;
}

export interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

const ACCOUNTS_KEY = "tokoserba-accounts";
const SESSION_KEY = "tokoserba-session";

// Built-in demo account, seeded so visitors can sign in immediately
// without registering. Its credentials are shown on the sign-in page.
export const DEMO_ACCOUNT: Account = {
  name: "Demo User",
  email: "demo@tokoserba.example",
  password: "demo1234",
};

export function withDemoAccount(accounts: Account[]): Account[] {
  const exists = accounts.some(
    (a) => a.email.toLowerCase() === DEMO_ACCOUNT.email,
  );
  return exists ? accounts : [DEMO_ACCOUNT, ...accounts];
}

export function loadAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const accounts = raw ? (JSON.parse(raw) as Account[]) : [];
    return withDemoAccount(accounts);
  } catch {
    return [DEMO_ACCOUNT];
  }
}

export function saveAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function loadSessionEmail(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function saveSessionEmail(email: string | null) {
  if (email) {
    localStorage.setItem(SESSION_KEY, email);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function validateRegister(form: RegisterForm, accounts: Account[]): RegisterErrors {
  const errors: RegisterErrors = {};

  if (form.name.trim().length < 3) {
    errors.name = "Full name must be at least 3 characters.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address, for example: name@example.com.";
  } else if (
    accounts.some((a) => a.email.toLowerCase() === form.email.trim().toLowerCase())
  ) {
    errors.email = "This email address is already registered. Please sign in with that account.";
  }

  if (form.password.length < 6) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = "Password confirmation does not match the password.";
  }

  return errors;
}
