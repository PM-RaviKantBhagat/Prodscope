import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { googleReady } from "@/lib/google";

export const metadata: Metadata = { title: "Sign in | Prodscope" };

export const dynamic = "force-dynamic";

export default function Login() {
  return (
    <article className="page narrow af-page">
      <h1>Sign in</h1>
      <p className="lede">Welcome back. Sign in to pick up where you left off.</p>
      <Suspense><AuthForm mode="login" google={googleReady()} /></Suspense>
    </article>
  );
}
