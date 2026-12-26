// Uploaded product photos live in this project's own Supabase storage. Nothing else on the internet is fetched.
const supabase = process.env.SUPABASE_URL && URL.canParse(process.env.SUPABASE_URL) ? new URL(process.env.SUPABASE_URL) : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: supabase ? [{ protocol: supabase.protocol.slice(0, -1), hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/product-photos/**" }] : [],
  },
};
export default nextConfig;
