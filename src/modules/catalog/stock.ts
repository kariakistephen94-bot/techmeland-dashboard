import type { Product } from "@/server/types";

export type StockState = "in_stock" | "low_stock" | "out_of_stock" | "discontinued";
export const stockState = (p: Pick<Product, "stock" | "minStock" | "status">): StockState =>
  p.status === "discontinued" ? "discontinued" : p.stock <= 0 ? "out_of_stock" : p.stock < p.minStock ? "low_stock" : "in_stock";

export const CATEGORIES = [
  "Diagnostic Equipment", "Patient Monitoring Equipment", "Surgical Equipment", "Hospital Furniture",
  "Laboratory Equipment", "Medical Consumables", "Imaging Equipment", "Respiratory Equipment",
] as const;
