/** "Sales Lagos · +234…" when the number has a name, otherwise just the number. Works in the browser and on the server. */
export const numberName = (n: { label: string; number?: string; name?: string }) => [n.label || n.name, n.number && `+${n.number}`].filter(Boolean).join(" · ") || "New number";
