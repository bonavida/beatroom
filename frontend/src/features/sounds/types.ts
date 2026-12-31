/** What gives access to a sound: the account of its owner, or a link to a beat that uses it. */
export type SoundAccess =
  | { readonly type: "account" }
  | { readonly type: "shared"; readonly token: string }
  | { readonly type: "invite"; readonly token: string };
