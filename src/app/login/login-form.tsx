"use client";
import { useActionState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { loginAction } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email" required>{(i) => <Input id={i} name="email" type="email" autoComplete="username" required autoFocus />}</Field>
      <Field label="Password" required error={state?.error}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!state?.error} name="password" type="password" autoComplete="current-password" required />}</Field>
      <Button type="submit" variant="primary" size="lg" loading={pending}>Sign in</Button>
    </form>
  );
}
