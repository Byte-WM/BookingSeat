import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer, safeNext } from "@/lib/auth";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to book and manage your seats." };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <section>
      <div className="wrap">
        <div className="auth stack-6">
          <h1 className="t-h1">Sign in to book seats</h1>
          <Suspense fallback={null}>
            <SignInBody searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function SignInBody({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const next = safeNext((await searchParams).next as string | undefined);
  if (await getViewer()) redirect(next);

  return (
    <>
      <AuthForm action={signIn} submitLabel="Sign in" pendingLabel="Signing in" next={next} passwordAutocomplete="current-password" />
      <p className="auth__switch">
        New here? <Link className="link" href={`/sign-up?next=${encodeURIComponent(next)}`}>Create an account</Link>
      </p>
    </>
  );
}
