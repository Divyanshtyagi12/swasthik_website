import { ShopStatus } from "@/types/shop";

// Safe to import in the browser. The server enforces the same rule with
// OWNER_EDITABLE_STATUSES in shopRules.ts.
export const OWNER_EDITABLE: ShopStatus[] = ["draft", "rejected"];
