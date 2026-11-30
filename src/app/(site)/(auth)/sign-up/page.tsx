import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer, safeNext } from "@/lib/auth";
import { signUp } from "../actions";
import { MIN_PASSWORD } from "../rules";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Create an account", description: "Create an account to book exact seats for any showtime." };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <section>
      <div className="wrap">
        <div className="auth stack-6">
          <h1 className="t-h1">Create an account</h1>
          <Suspense fallback={null}>
            <SignUpBody searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function SignUpBody({ searchParams }: Pick<PageProps<"/sign-up">, "searchParams">) {
  const next = safeNext((await searchParams).next as string | undefined);
  if (await getViewer()) redirect(next);

  return (
    <>
      <AuthForm
        action={signUp}
        submitLabel="Create account"
        pendingLabel="Creating account"
        next={next}
        passwordAutocomplete="new-password"
        passwordHint={`At least ${MIN_PASSWORD} characters.`}
      />
      <p className="auth__switch">
        Already have an account? <Link className="link" href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Link>
      </p>
    </>
  );
}
