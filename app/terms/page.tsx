import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, contact } from "@/components/layout/doc-page";

export const metadata: Metadata = { title: "Terms — Rack Archive" };

export default function Terms() {
  return (
    <DocPage title="Terms" updated="28 December 2026">
      <p>By using Rack Archive you agree to these terms. They&apos;re short on purpose.</p>
      <h2>Your account</h2>
      <p>You need to be at least 13. Keep your login to yourself; you&apos;re responsible for what&apos;s posted from your account.</p>
      <h2>What you post</h2>
      <ul>
        <li>Reviews should be honest and about your own experience with a brand or piece.</li>
        <li>No harassment, hate, spam, advertising, or reviews you were paid to write.</li>
        <li>You keep ownership of what you write. You let us show it in the app and in link previews.</li>
        <li>We may remove content that breaks these rules. Anyone can report a review.</li>
      </ul>
      <h2>Brand facts</h2>
      <p>
        Some brand facts link to their source. They are our summary of what that source said on its date, so check the link for the full picture.
        The rest, including every sustainability score and any &ldquo;made in&rdquo; without a source, are <strong>estimates</strong> from public
        information, not audits or certifications. Both can be wrong or out of date. If you know better, use &ldquo;Suggest a correction&rdquo; on the brand page, ideally with a source. Ratings come from members and
        are never paid for.
      </p>
      <h2>Brands and trademarks</h2>
      <p>Brand names belong to their owners. Rack Archive is independent and isn&apos;t affiliated with or endorsed by the brands listed.</p>
      <h2>No guarantees</h2>
      <p>The app is provided as is. Drop dates, prices and facts may change or be wrong; check with the brand before you buy.</p>
      <h2>Leaving</h2>
      <p>
        You can delete your account at any time from{" "}
        <Link href="/collection#account" className="underline">
          your collection
        </Link>
        .
      </p>
      {contact && (
        <p>
          Contact: <a href={`mailto:${contact}`} className="underline">{contact}</a>
        </p>
      )}
    </DocPage>
  );
}
