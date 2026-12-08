import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { googleReady } from "@/lib/google";

export const metadata: Metadata = { title: "Create your free account | Prodscope" };

export const dynamic = "force-dynamic";

export default function Signup() {
  return (
    <article className="page narrow af-page">
      <h1>Create your free account</h1>
      <p className="lede">Keep your progress, levels and proof page safe on every device. Takes 30 seconds.</p>
      <Suspense><AuthForm mode="signup" google={googleReady()} /></Suspense>
      <ul className="af-why">
        <li>✓ Progress saved automatically, on phone and laptop</li>
        <li>✓ Sign in with your password or Google; forgot it? We email you a link</li>
        <li>✓ Delete your account any time in Progress</li>
      </ul>
    </article>
  );
}
