import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy | Prodscope" };

export default function Privacy() {
  return (
    <article className="page legal">
      <h1>Privacy policy</h1>
      <p className="hint">Last updated {LEGAL.updated}</p>
      <p>
        Prodscope is run by {LEGAL.operator} ({LEGAL.owner}), {LEGAL.city}. This policy explains what personal data we process, why, who else handles it,
        and the rights you have under India&rsquo;s Digital Personal Data Protection Act, 2023 and the rules made under it. We keep it short and plain on purpose.
      </p>

      <h2>1. The short version</h2>
      <ul>
        <li>You can use Prodscope without an account; your progress then stays in your own browser. If you create a free account, we keep your name, email and (only if you give it) phone number, plus your progress, so it works on every device.</li>
        <li>When you ask the coach to check an answer, the text (or a short voice recording) is sent to Google&rsquo;s Gemini AI to produce feedback. We don&rsquo;t keep your answers on our servers.</li>
        <li>We count visits with a one-way code instead of storing your IP address.</li>
        <li>You can delete everything at any time from <Link href="/my">Progress</Link>, or ask us to through the <Link href="/contact">contact form</Link>.</li>
        <li>Prodscope is only for people aged {LEGAL.minAge} or older.</li>
      </ul>

      <h2>2. What we process and why</h2>
      <table className="legal-table">
        <thead><tr><th>Data</th><th>Why</th><th>Where it lives</th><th>How long</th></tr></thead>
        <tbody>
          <tr><td>Your progress: answers, scores, XP, streaks, the background you pick</td><td>To run the training and show your progress</td><td>Only in your browser&rsquo;s storage on your device</td><td>Until you clear it or press &ldquo;Delete my data&rdquo;</td></tr>
          <tr><td>Answers you send to the coach (text, or audio if you use the mic)</td><td>To transcribe speech and generate feedback</td><td>Sent to Google Gemini for processing; not stored by us</td><td>Not kept by us. Google&rsquo;s handling is described below</td></tr>
          <tr><td>Account (only if you sign up): name, email, optional phone, your password stored only as a one-way scrambled hash (we can never read it), sign-up and last sign-in dates. If you use Google, we receive only your name, email and whether Google has verified it</td><td>To create and secure your account, confirm your email, send sign-in links, and reach you about your account. Never for marketing without asking separately</td><td>Our database. Sign-in links are stored only as a one-way code and expire in 30 minutes</td><td>Until you delete your account; accounts inactive for 3 years may be deleted</td></tr>
          <tr><td>Synced progress (if you turn on sync or have an account)</td><td>To move your progress between your devices</td><td>Our database, under a private code only you hold</td><td>Until you delete it; we may remove codes unused for 12 months</td></tr>
          <tr><td>Proof page (only if you publish one): the name, line and answers you choose</td><td>To show the public page you asked for</td><td>Our database; visible to anyone with the link</td><td>Until you delete it</td></tr>
          <tr><td>Visit records: a one-way code made from your network address and browser, page visited, country, region and city, device type, referring campaign</td><td>To understand which features help learners and to prevent abuse</td><td>Our database</td><td>Up to 12 months</td></tr>
          <tr><td>Daily usage counters built from a one-way code</td><td>Fair-use limits on free AI checks and spam protection</td><td>Our database</td><td>Up to 90 days</td></tr>
          <tr><td>Requests you send through the contact form (email, message)</td><td>To reply and keep a record of privacy requests and grievances</td><td>Our database</td><td>Up to 3 years, for compliance records</td></tr>
          <tr><td>Your own Gemini API key (optional)</td><td>To run AI checks on your own quota</td><td>Only in your browser; sent with each request and never stored by us</td><td>Until you remove it</td></tr>
        </tbody>
      </table>
      <p>We don&rsquo;t sell personal data, don&rsquo;t use advertising trackers, and don&rsquo;t build profiles for marketing.</p>

      <h2>3. Consent</h2>
      <p>
        We ask for your consent before you start practising. You can withdraw it at any time by pressing &ldquo;Delete my data&rdquo; in <Link href="/my">Progress</Link>,
        which removes your account, your progress on this device and, if you used them, your synced progress and proof page from our servers. Withdrawing consent doesn&rsquo;t affect
        processing that happened before.
      </p>

      <h2>4. Who else processes your data</h2>
      <ul>
        <li><b>Google (Gemini API)</b>: transcribes voice answers and generates coach feedback. Google processes this under its own terms. Depending on the plan in use, Google may keep prompts for a limited time and, on free plans, may use them to improve its services. Please don&rsquo;t include personal details you wouldn&rsquo;t want shared in your answers.</li>
        <li><b>Vercel</b>: hosts the website and provides approximate location from your network address.</li>
        <li><b>Neon</b>: hosts our database.</li>
        <li><b>Google (Gmail)</b>: sends account emails (confirmation and sign-in links) to the address you give.</li>
        <li><b>Google Sign-In</b> (only if you choose it): confirms your identity and shares your name and verified email with us. We don&rsquo;t get your Google password or access to your Gmail, Drive or contacts.</li>
        <li><b>Google Fonts</b>: serves the typeface, so your browser contacts Google when pages load. <b>YouTube</b> (privacy-enhanced mode) plays videos on the videos page only when you press play.</li>
      </ul>
      <p>These providers may process data on servers outside India. We use them only for the purposes above.</p>

      <h2>5. Your rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>tell you what personal data we hold about you and how we process it;</li>
        <li>correct, complete or update it;</li>
        <li>erase it;</li>
        <li>nominate someone to exercise your rights if you die or become unable to;</li>
        <li>address a grievance about how we handle your data.</li>
      </ul>
      <p>
        Most of this you can do yourself in <Link href="/my">Progress</Link>. For anything else, use the <Link href="/contact">contact form</Link>. Because we don&rsquo;t ask
        who you are, we may need your sync code or proof page link to find your data.
      </p>

      <h2>6. Grievance officer</h2>
      <p>
        {LEGAL.owner}, {LEGAL.operator}, {LEGAL.city}. Reach us through the <Link href="/contact">contact form</Link>{LEGAL.email ? <> or at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></> : null}.
        We acknowledge requests within 24 hours and aim to resolve them within 15 days. If you&rsquo;re not satisfied, you can complain to the Data Protection Board of India.
      </p>

      <h2>7. Children</h2>
      <p>Prodscope is not meant for anyone under {LEGAL.minAge}. We don&rsquo;t knowingly process children&rsquo;s data. If you believe a child has used Prodscope, tell us and we&rsquo;ll delete what we hold.</p>

      <h2>8. Security</h2>
      <p>
        All traffic is encrypted (HTTPS). We store only one-way codes instead of IP addresses, keep secrets in the hosting provider&rsquo;s encrypted settings, limit how
        often anyone can call our services, and keep proof pages out of search engines. If a breach affecting your data ever happens, we&rsquo;ll inform affected users
        and the Data Protection Board as the law requires.
      </p>

      <h2>9. Cookies and storage</h2>
      <p>We don&rsquo;t use advertising or tracking cookies. Your progress uses your browser&rsquo;s local storage on your own device. We use two strictly necessary cookies: a sign-in cookie if you have an account (secure, not readable by scripts, lasts up to 90 days), and a login cookie for the site owner&rsquo;s private dashboard.</p>

      <h2>10. Changes</h2>
      <p>If we change this policy in a way that matters, we&rsquo;ll update the date above and ask for your consent again where needed.</p>
    </article>
  );
}
