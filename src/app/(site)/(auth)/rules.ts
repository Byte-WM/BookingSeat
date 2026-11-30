export const MIN_PASSWORD = 6;

export type AuthField = "email" | "password";
export type AuthState = {
  errors: Partial<Record<AuthField, string>>;
  status: string;
  email: string;
};
