import type Database from "better-sqlite3";
import { createAccounts, createSqliteStore, seedUsers, type Accounts } from "../../vendor/ward/ward-auth.js";

export const USER_ROLE = "user";

export function openAccounts(db: Database.Database): Accounts {
  return createAccounts({ store: createSqliteStore(db) });
}

export async function seedUser(accounts: Accounts, user: { username: string; password: string }): Promise<boolean> {
  const result = await seedUsers(accounts, [{ ...user, role: USER_ROLE }]);
  return result.created.length > 0;
}
