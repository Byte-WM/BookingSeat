"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";
import { MIN_PASSWORD, type AuthState } from "./rules";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function read(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    next: safeNext(formData.get("next")),
  };
}

function check(email: string, password: string, isSignUp: boolean): AuthState["errors"] {
  const errors: AuthState["errors"] = {};
  if (!EMAIL.test(email)) errors.email = "Write an email address with an @, like name@example.com.";
  if (!password) errors.password = "Write your password.";
  else if (isSignUp && password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters for the password.`;
  return errors;
}

function invalid(errors: AuthState["errors"], email: string): AuthState {
  const n = Object.keys(errors).length;
  return { errors, email, status: n === 1 ? "1 field to fix." : `${n} fields to fix.` };
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, next } = read(formData);
  const errors = check(email, password, false);
  if (Object.keys(errors).length) return invalid(errors, email);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return error.code === "invalid_credentials"
      ? { errors: { password: "That email and password don't match. Check both and try again." }, email, status: "Not signed in." }
      : { errors: {}, email, status: "Not signed in: the connection failed. Try again." };
  }
  redirect(next);
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, next } = read(formData);
  const errors = check(email, password, true);
  if (Object.keys(errors).length) return invalid(errors, email);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { errors: { email: "There's already an account with this email. Sign in instead." }, email, status: "Account not created." };
    }
    if (error.code === "weak_password") {
      return { errors: { password: error.message }, email, status: "Account not created." };
    }
    return { errors: {}, email, status: "Account not created: the connection failed. Try again." };
  }
  // Email confirmation is off for this project, so sign-up returns a live session.
  if (!data.session) {
    return { errors: {}, email, status: "Account created. Confirm your email, then sign in." };
  }
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
