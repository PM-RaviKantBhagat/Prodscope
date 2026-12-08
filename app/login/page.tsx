import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign in | Prodscope" };

export default function Login() {
  return (
    <article className="page narrow af-page">
      <h1>Sign in</h1>
      <p className="lede">Enter your email and we&rsquo;ll send you a one-time sign-in link.</p>
      <Suspense><AuthForm mode="login" /></Suspense>
    </article>
  );
}
