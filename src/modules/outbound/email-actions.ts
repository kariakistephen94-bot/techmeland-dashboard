"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/modules/catalog/actions";
import { currentUser } from "@/server/auth";
import { saved } from "@/server/store";
import { disconnectEmail } from "./email";

export async function disconnectEmailAction(confirmed: boolean): Promise<ActionResult> {
  if (!(await currentUser())) return { ok: false, error: "You're signed out." };
  if (!confirmed) return { ok: false, error: "Confirm first." };
  disconnectEmail(); revalidatePath("/email"); return saved({ ok: true });
}
