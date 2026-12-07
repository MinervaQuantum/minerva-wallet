/** Every view the wallet shell can show once unlocked. */
export type WalletView =
  | "home"
  | "send"
  | "receive"
  | "activity"
  | "recovery"
  | "security"
  | "bridge"
  | "earn"
  | "accounts"
  | "add-account"
  | "import-account"
  | "tokens"
  | "settings";

export const NATIVE_ASSET = "native";
