import type { PhoneTab } from "../tutorial/script";

/** The phone's sections, in order, with the labels on their buttons. The tutorial's drawn phone uses the same. */
export const PHONE_TABS: readonly [PhoneTab, string][] = [
  ["hand", "Hand"],
  ["manage", "Properties"],
  ["trade", "Trade"],
  ["options", "Options"],
];
