import type { Kit } from "@/audio/types";
import type { KitId } from "@/pattern/types";
import { CLASSIC_KIT } from "./classic";
import { FUNK_KIT } from "./funk";
import { LOFI_KIT } from "./lofi";

export const KITS: Readonly<Record<KitId, Kit>> = {
  classic: CLASSIC_KIT,
  funk: FUNK_KIT,
  lofi: LOFI_KIT,
};
