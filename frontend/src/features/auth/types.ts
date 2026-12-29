import type { components } from "@/api/schema";

export type Credentials = components["schemas"]["Credentials"];

export type User = components["schemas"]["SignedInUser"];

/** What to tell someone, next to the field it is about or above the form. */
export interface FormErrors {
  username?: string;
  password?: string;
  form?: string;
}
