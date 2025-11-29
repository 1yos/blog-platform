import { execSync } from "child_process";

export default async function globalSetup() {
  // Ensure DATABASE_URL is set in environment or .env before running tests
  try {
    console.log("Running drizzle-kit push to prepare test DB...");
    execSync("npx drizzle-kit push", { stdio: "inherit" });
  } catch (err) {
    console.warn(
      "drizzle-kit push failed during globalSetup, continuing tests."
    );
  }
}
