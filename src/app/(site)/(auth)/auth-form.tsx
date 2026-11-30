"use client";

import { useActionState, useEffect, useRef } from "react";
import type { AuthField, AuthState } from "./rules";

type Props = {
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  pendingLabel: string;
  next: string;
  passwordAutocomplete: "current-password" | "new-password";
  passwordHint?: string;
};

const initial: AuthState = { errors: {}, status: "", email: "" };

// The kit's form recipe (docs/ui-design.md, section 5): visible labels, checked on submit, each reason under its
// own field, the first field to fix takes the focus, one status line under the button.
export function AuthForm({ action, submitLabel, pendingLabel, next, passwordAutocomplete, passwordHint }: Props) {
  const [state, formAction, pending] = useActionState(action, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const first = (["email", "password"] as AuthField[]).find((f) => state.errors[f]);
    if (first) formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  const field = (name: AuthField, label: string, input: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => {
    const error = state.errors[name];
    const describedBy = [hint && `${name}-hint`, error && `${name}-err`].filter(Boolean).join(" ") || undefined;
    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        {hint && <p className="t-small muted" id={`${name}-hint`}>{hint}</p>}
        <input id={name} name={name} required aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
        {error && <p className="field__error" id={`${name}-err`}>{error}</p>}
      </div>
    );
  };

  return (
    // The wrapper div carries the kit's .form look; the <form> itself stays React's, so the kit's own form script
    // (which binds to form.form) never handles it.
    <form ref={formRef} action={formAction} noValidate>
      <div className="form">
        <input type="hidden" name="next" value={next} />
        {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", defaultValue: state.email })}
        {field("password", "Password", { type: "password", autoComplete: passwordAutocomplete }, passwordHint)}
        <div className="btn-row">
          <button className="btn btn--primary btn--wide" type="submit" disabled={pending}>
            {pending ? pendingLabel : submitLabel}
          </button>
        </div>
        <p className="form__status" role="status">{pending ? "" : state.status}</p>
      </div>
    </form>
  );
}
