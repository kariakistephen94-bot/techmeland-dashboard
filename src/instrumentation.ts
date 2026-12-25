/** Runs once when the Next.js server starts. Node-only work lives in instrumentation-node.ts (keeps the edge build clean). */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./instrumentation-node");
}
