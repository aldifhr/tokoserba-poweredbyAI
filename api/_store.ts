import { DEMO_ACCOUNT, type Account } from "../src/lib/account.js";
import type { ApiStore, StoredOrder } from "../src/lib/api-core.js";

// In-process memory storage. Serverless functions are stateless: data
// only survives while the same instance stays alive and can be lost when
// the instance is replaced. This is sufficient for testing practice, not
// a database. The built-in demo account is seeded at initialization so
// it exists on every fresh instance.
let accounts: Account[] = [DEMO_ACCOUNT];
let orders: StoredOrder[] = [];

export const memoryStore: ApiStore = {
  getAccounts: () => accounts,
  saveAccounts: (next) => {
    accounts = next;
  },
  getOrders: () => orders,
  saveOrders: (next) => {
    orders = next;
  },
};
