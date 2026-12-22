#!/usr/bin/env node
/**
 * Dev-only seed/cleanup tool for exercising live backend flows during
 * development (delete, inline assign, etc.) without hand-crafting test
 * data in the UI each time, and without ever touching real rows.
 *
 * WHY /import/confirm, not a hypothetical POST /transactions: the backend
 * has no direct transaction-creation endpoint — every transaction is born
 * through the import flow. This script posts straight to
 * POST /api/import/confirm (skipping the CSV upload/column-mapping steps,
 * which /confirm doesn't need — it just takes JSON rows), so every seed
 * row goes through the exact same persistence path a real import uses.
 *
 * WHY a distinctive source_file marker: every seed row is tagged
 * source_file="__dev_seed__", a value no real CSV filename would ever
 * produce by chance. `clean` only ever deletes rows carrying that marker —
 * it is safe to run against a DB that also holds real data.
 *
 * Usage:
 *   node scripts/dev-seed.mjs seed    — insert the fixture rows below
 *   node scripts/dev-seed.mjs list    — show current seed rows + their ids
 *   node scripts/dev-seed.mjs clean   — delete every seed row (by marker)
 *
 * Update SEED_ROWS as features grow — e.g. add a row with a subcategory_id
 * once there's a real category/subcategory to point at, or an
 * extra_context value once Task 6d lands.
 */

const BASE = process.env.API_BASE ?? "http://localhost:8000/api";
const SEED_SOURCE_FILE = "__dev_seed__";

const SEED_ROWS = [
  {
    date_operation: "2025-01-05",
    label: "SEED TEST — CARREFOUR",
    debit: 42.50,
    credit: null,
    original_currency: "EUR",
    original_amount: 42.50,
    direction: "debit",
  },
  {
    date_operation: "2025-01-10",
    label: "SEED TEST — SALARY",
    debit: null,
    credit: 2500.00,
    original_currency: "EUR",
    original_amount: 2500.00,
    direction: "credit",
  },
  {
    date_operation: "2025-01-12",
    label: "SEED TEST — UNKNOWN MERCHANT",
    debit: 15.00,
    credit: null,
    original_currency: "EUR",
    original_amount: 15.00,
    direction: "debit",
  },
];

async function seed() {
  const res = await fetch(`${BASE}/import/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows: SEED_ROWS, source_file: SEED_SOURCE_FILE }),
  });
  if (!res.ok) throw new Error(`seed failed: ${res.status} ${await res.text()}`);
  console.log("confirm result:", await res.json());
  await list();
}

async function list() {
  const res = await fetch(`${BASE}/transactions`);
  if (!res.ok) throw new Error(`list failed: ${res.status} ${await res.text()}`);
  const all = await res.json();
  const seeded = all.filter((t) => t.source_file === SEED_SOURCE_FILE);
  console.log(`${seeded.length} seed transaction(s):`);
  for (const t of seeded) {
    console.log(`  id=${t.id}  ${t.date_operation}  ${t.label}  debit=${t.debit}  credit=${t.credit}`);
  }
  return seeded;
}

async function clean() {
  const seeded = await list();
  for (const t of seeded) {
    const res = await fetch(`${BASE}/transactions/${t.id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 404) {
      throw new Error(`delete ${t.id} failed: ${res.status} ${await res.text()}`);
    }
  }
  console.log(`Deleted ${seeded.length} seed transaction(s).`);
}

const cmd = process.argv[2];
if (cmd === "seed") await seed();
else if (cmd === "list") await list();
else if (cmd === "clean") await clean();
else {
  console.error("Usage: node scripts/dev-seed.mjs seed|list|clean");
  process.exit(1);
}
