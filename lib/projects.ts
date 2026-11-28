import type { PurchaseOption } from "./types";

export const PROJECT_PURCHASE_OPTIONS: { id: PurchaseOption; label: string; description: string }[] = [
  { id: "full", label: "Buy in full", description: "Purchase the property outright." },
  { id: "installments", label: "Pay by installments", description: "Follow the developer's published payment schedule." },
  { id: "investment", label: "Invest in the project", description: "Ask Kolé for the investment structure and terms." },
];

export function projectPurchaseLabel(option: PurchaseOption): string {
  return PROJECT_PURCHASE_OPTIONS.find((item) => item.id === option)?.label ?? option;
}
