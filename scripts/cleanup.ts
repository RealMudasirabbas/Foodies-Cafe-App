/**
 * Cleanup script — removes all seed data.
 *
 * Usage:  npx tsx scripts/cleanup.ts
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const envPath = resolve(__dirname, "..", ".env");
const envContent = readFileSync(envPath, "utf-8");
const env: Record<string, string> = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  env[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
}

const supabase = createClient(
  env.EXPO_PUBLIC_SUPABASE_URL,
  env.EXPO_PUBLIC_SUPABASE_KEY
);

async function cleanup() {
  console.log("🧹 Cleaning up seed data...\n");

  // Delete the seed user — cascades to all related data
  const { error } = await supabase
    .from("users")
    .delete()
    .eq("email", "admin@foodiescafe.pk");

  if (error) {
    console.error("❌ Cleanup failed:", error.message);
    process.exit(1);
  }

  console.log("✅ All seed data removed (user + cascaded records).");
}

cleanup().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
