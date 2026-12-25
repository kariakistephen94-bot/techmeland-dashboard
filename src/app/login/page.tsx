import { LoginForm } from "./login-form";
import { LogoMark } from "@/components/brand/logo";
import { authConfigured } from "@/server/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3"><LogoMark size={36} /><span className="text-xl font-semibold tracking-[-0.02em] text-ink">Techmeland</span></div>
        <div className="rounded-xl border border-border bg-surface p-6 shadow-md">
          <h1 className="text-lg font-semibold text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Use the owner account set in the server environment.</p>
          {authConfigured() ? <LoginForm next={next ?? ""} /> : <p className="mt-5 rounded-md bg-warning-soft p-3 text-sm text-warning-ink">Sign-in isn&apos;t configured. Set AUTH_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.</p>}
        </div>
      </div>
    </main>
  );
}
