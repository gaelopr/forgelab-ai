// Promote an existing account to admin using the app's data layer.
// Works with SQLite and PostgreSQL, selected the same way as the app:
//   DATABASE_URL=postgres://... -> PostgreSQL
//   otherwise DATABASE_PATH (default .data/openlearn.db) -> SQLite
// Usage: npm run promote-admin -- you@example.com
import { registerHooks } from "node:module";

// The data layer uses TypeScript files with extensionless imports and the
// "server-only" marker (resolved by Next.js). Teach plain Node to load them.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export%20{}", shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[a-z]+$/i.test(specifier)) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        // Fall through to the default resolver.
      }
    }
    return nextResolve(specifier, context);
  },
});

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run promote-admin -- you@example.com");
  process.exit(1);
}

const { getDriver } = await import("../src/lib/data/index.ts");
const driver = getDriver();
let exitCode = 0;
try {
  await driver.migrate();
  const user = await driver.get("SELECT id, email, role FROM users WHERE email = ?", [email]);
  if (!user) {
    console.error(`No user found with email: ${email}. Sign up in the app first.`);
    exitCode = 1;
  } else if (user.role === "admin") {
    console.log(`${email} is already an admin.`);
  } else {
    const result = await driver.run("UPDATE users SET role = 'admin' WHERE id = ?", [user.id]);
    if (result.changes > 0) {
      console.log(`Promoted ${email} to admin (${driver.isRemote ? "PostgreSQL" : "SQLite"}).`);
    } else {
      console.error(`Could not promote ${email}.`);
      exitCode = 1;
    }
  }
} finally {
  await driver.close();
}
process.exitCode = exitCode;
