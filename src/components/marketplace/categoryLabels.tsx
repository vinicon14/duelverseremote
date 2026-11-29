import type { ReactNode } from "react";
import { Package, Sparkles, Zap } from "lucide-react";

export const categoryLabels: Record<string, { label: string; icon: ReactNode; color: string }> = {
  digital_item: { label: "Item Digital", icon: <Sparkles className="w-3 h-3" />, color: "bg-primary/20 text-primary" },
  service: { label: "Serviço", icon: <Zap className="w-3 h-3" />, color: "bg-secondary/20 text-secondary" },
  cosmetic: { label: "Cosmético", icon: <Package className="w-3 h-3" />, color: "bg-accent/20 text-accent" },
};
