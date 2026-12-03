"use client";

import { signUpAction } from "@/app/actions/auth";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { T } from "@/lib/ui-text";
import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";

const input =
  "mt-1 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50";

export default function SignUpPage() {
  const [state, formAction, pending] = useActionState(signUpAction, null);
  const router = useRouter();
  const [name, setName] = useState("");
  const nameInputId = useId();

  useEffect(() => {
    if (state?.success) router.push("/onboarding");
  }, [state, router]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-teal-700">Pinyin Talk</h1>
        <h2 className="mt-4 text-2xl"><Bi label={T.createAccount} /></h2>
      </div>

      <form action={formAction} className="space-y-4">
        <ErrorBox message={state?.error ?? ""} />
        <div className="block text-stone-700">
          <label htmlFor={nameInputId}><Bi label={T.name} align="start" /></label>
          <ToneTextInput
            value={name}
            onChange={setName}
            defaultOpen={false}
            inputProps={{ id: nameInputId, name: "name", required: true, disabled: pending, autoComplete: "name", className: input }}
          />
        </div>
        <label className="block text-stone-700">
          <Bi label={T.email} align="start" />
          <input name="email" type="email" required disabled={pending} autoComplete="email" className={input} />
        </label>
        <label className="block text-stone-700">
          <Bi label={T.password} align="start" />
          <input name="password" type="password" required minLength={8} disabled={pending} autoComplete="new-password" className={input} />
        </label>
        <label className="flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
          <input name="acceptTerms" type="checkbox" required disabled={pending} className="mt-1 h-4 w-4 rounded border-stone-300 text-teal-600 focus:ring-teal-500" />
          <span className="flex-1">
            <Bi label={T.acceptTerms} align="start" />
            <span className="mt-1 flex flex-wrap gap-2 text-xs text-stone-500">
              <Link href="/legal/terms" className="font-medium text-teal-700 underline-offset-2 hover:underline"> <Bi label={T.terms} /></Link>
              <Link href="/legal/privacy" className="font-medium text-teal-700 underline-offset-2 hover:underline"> <Bi label={T.privacyPolicy} /></Link>
            </span>
          </span>
        </label>
        <button disabled={pending} className="min-h-12 w-full rounded-xl bg-teal-600 text-lg text-white disabled:opacity-60">
          <Bi label={pending ? T.creating : T.signUp} />
        </button>
        <p className="flex flex-col items-center gap-1 text-stone-600">
          <Bi label={T.haveAccount} />
          <Link href="/signin" className="flex min-h-11 items-center font-medium text-teal-700"><Bi label={T.signIn} /></Link>
        </p>
      </form>
    </main>
  );
}
