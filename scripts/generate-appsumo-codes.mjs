// scripts/generate-appsumo-codes.mjs
//
// Generates unique AppSumo redemption codes, inserts them into the
// appsumo_codes table (source of truth for /api/redeem), and writes the
// exact same list to a CSV for upload to AppSumo's "Upload your codes" step.
//
// Run with: node scripts/generate-appsumo-codes.mjs [count]

import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import crypto from "crypto";

const COUNT = parseInt(process.argv[2] || "1000", 10);
const CODE_LENGTH = 16;
// No 0/O/1/I — avoids visual ambiguity even though codes are copy-pasted, not typed.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const OUT_DIR = "C:\\Users\\ajmar\\Projects\\proposaldraft-assets\\appsumo";
const OUT_FILE = `${OUT_DIR}\\appsumo_codes.csv`;

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

function generateCode() {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

async function main() {
  const { data: existingRows, error: existingErr } = await admin
    .from("appsumo_codes")
    .select("code");
  if (existingErr) throw existingErr;

  const existing = new Set((existingRows ?? []).map((r) => r.code));
  if (existing.size > 0) {
    console.log(`Note: ${existing.size} codes already exist in the table; generating ${COUNT} additional unique codes.`);
  }

  const fresh = new Set();
  while (fresh.size < COUNT) {
    const code = generateCode();
    if (!existing.has(code) && !fresh.has(code)) fresh.add(code);
  }
  const codes = [...fresh];

  const BATCH_SIZE = 500;
  for (let i = 0; i < codes.length; i += BATCH_SIZE) {
    const batch = codes.slice(i, i + BATCH_SIZE).map((code) => ({ code }));
    const { error } = await admin.from("appsumo_codes").insert(batch);
    if (error) throw error;
    console.log(`Inserted ${Math.min(i + BATCH_SIZE, codes.length)}/${codes.length}`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT_FILE, codes.join("\r\n") + "\r\n", "utf8");

  console.log(`\nDone. ${codes.length} codes generated and stored.`);
  console.log(`CSV written to: ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
