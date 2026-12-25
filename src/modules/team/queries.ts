import "server-only";
import { all } from "@/server/store";

export const team = () => all("team");
export const teamMap = () => Object.fromEntries(all("team").map((t) => [t.id, t]));
export const teamOptions = () => all("team").map((t) => ({ id: t.id, name: t.name }));
