// Vercel detects Hono here and serves the existing tsdown build.
import "hono";

export { default } from "./dist/index.mjs";
