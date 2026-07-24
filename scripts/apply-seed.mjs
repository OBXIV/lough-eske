import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const args = process.argv.slice(2);

function argValue(flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

const envFile = argValue("--file");
const envName = argValue("--name") ?? "unknown";

if (!envFile) {
  console.error("Usage: node scripts/apply-seed.mjs --file .env.stage.local --name stage [--confirm-production]");
  process.exit(1);
}

if (envName === "prod" && !args.includes("--confirm-production")) {
  console.error("Refusing to seed prod without --confirm-production.");
  process.exit(1);
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};

  const env = {};
  const text = fs.readFileSync(filePath, "utf8");

  for (const line of text.split(/\r?\n/)) {
    const index = line.indexOf("=");
    if (index < 0) continue;

    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }

  return env;
}

const fileEnv = loadEnvFile(envFile);
const databaseUrl = fileEnv.MIGRATION_DATABASE_URL || process.env.MIGRATION_DATABASE_URL;

if (!databaseUrl || !/^postgres(ql)?:\/\//.test(databaseUrl)) {
  console.error(`Missing or invalid MIGRATION_DATABASE_URL in ${envFile}. Use the session pooler connection string.`);
  process.exit(1);
}

try {
  const parsed = new URL(databaseUrl);
  if (!parsed.hostname || !parsed.username || !parsed.password) {
    throw new Error("incomplete");
  }
} catch {
  console.error(`MIGRATION_DATABASE_URL in ${envFile} is not a complete connection string. Expected postgresql://user:password@host:port/database.`);
  process.exit(1);
}

const seedPath = path.join(process.cwd(), "supabase", "seed.sql");
const seedSql = fs.readFileSync(seedPath, "utf8");
const sql = postgres(databaseUrl, { connect_timeout: 15, max: 1, prepare: false });

try {
  await sql.unsafe(seedSql);
  const tenants = await sql`select slug, status, primary_color from public.tenants order by slug`;

  console.log(`Seed applied to ${envName}.`);
  for (const tenant of tenants) {
    console.log(`  ${tenant.slug}  status=${tenant.status}  primary_color=${tenant.primary_color}`);
  }
} catch (cause) {
  console.error(`Seed failed for ${envName}: ${cause.message}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
