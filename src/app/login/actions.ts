"use server";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/server/auth";

export async function loginAction(_: unknown, form: FormData): Promise<{ error: string } | undefined> {
  const r = await signIn(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (!r.ok) return { error: r.error };
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/overview");
}

export async function logoutAction() {
  await signOut();
  redirect("/login");
}
