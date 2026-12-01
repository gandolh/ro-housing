import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { openAccounts, seedUser } from "./plugins/accounts.ts";
import { databasePath, loadEnvFile, loadSeedConfig } from "./config.ts";

loadEnvFile();
const { db } = await import("./db/index.ts");

async function ask(question: string, secret = false): Promise<string> {
  if (!process.stdin.isTTY) return "";
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer | string, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  try {
    const answer = rl.question(question);
    muted = secret;
    return secret ? await answer : (await answer).trim();
  } finally {
    rl.close();
    if (secret) process.stdout.write("\n");
  }
}

async function main(): Promise<void> {
  const given = loadSeedConfig();
  const username = given.username ?? (await ask("Username: "));
  const password = given.password ?? (await ask("Password: ", true));
  if (username === "" || password === "") {
    throw new Error("Set SEED_USERNAME and SEED_PASSWORD in the environment, or run this in a terminal to be asked.");
  }
  try {
    const created = await seedUser(openAccounts(db), { username, password });
    console.log(created ? `Created ${username} in ${databasePath()}.` : `${username} already exists; left as it was.`);
  } finally {
    db.close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
