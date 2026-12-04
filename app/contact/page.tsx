import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Contact, privacy requests and reports | Prodscope" };

export default async function Contact({ searchParams }: { searchParams: Promise<{ type?: string; page?: string }> }) {
  const q = await searchParams;
  return (
    <article className="page legal">
      <h1>Contact us</h1>
      <p>
        Questions, privacy requests (see, correct or delete your data), grievances, or reporting content: send them here. The grievance officer is {LEGAL.owner},
        {" "}{LEGAL.operator}, {LEGAL.city}. We acknowledge within 24 hours and aim to resolve within 15 days.
        {LEGAL.email ? <> You can also email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.</> : null}
      </p>
      <ContactForm type={q.type ?? ""} page={q.page ?? ""} />
    </article>
  );
}
