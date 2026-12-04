import type { OutfitTransition } from "@/components/outfit-transition-buttons";

export type ProductionOutfit = {
  id: string;
  name: string;
  type: string;
  status: string;
  priority: number;
  maggamRequired: boolean;
  deliveryDate: string | Date | null;
  customerName: string | null;
  masterId: string | null;
  customerMaterialImageUrl: string | null;
  customerMaterialImages: { id: string; url: string }[];
};

export type BulkTransitions = Record<string, OutfitTransition[]>;
