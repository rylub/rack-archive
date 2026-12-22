import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, contact } from "@/components/layout/doc-page";

export const metadata: Metadata = { title: "Privacy — Rack Archive" };

export default function Privacy() {
  return (
    <DocPage title="Privacy" updated="21 December 2026">
      <p>This page says, in plain words, what Rack Archive stores about you and why.</p>
      <h2>What we store</h2>
      <ul>
        <li>Your account: name, username, email and profile picture, through our sign-in provider, Clerk.</li>
        <li>What you log: brands you like and rate, reviews, pieces you own or want, the price you paid, the days you wear them, lists, photos you add, and who you follow.</li>
        <li>Corrections and reports you send us.</li>
      </ul>
      <h2>What&apos;s public</h2>
      <p>
        By default your profile, likes, ratings, reviews, owned pieces, wear diary and lists are public. <strong>Prices you paid are never shown to anyone
        else.</strong> Your wishlist stays private. You can make your whole profile private from your collection page: then only you see it, and
        your activity stays out of other people&apos;s feeds. Reviews stay on brand pages, without a link to you.
      </p>
      <p>
        Photos of your pieces are checked before anyone else sees them, then shown on the piece&apos;s page with your name. We remove the hidden
        details cameras add, such as where a photo was taken. Remove a photo, or make your profile private, and it comes off the site.
      </p>
      <h2>What we use it for</h2>
      <p>To run the app: your collection and stats, recommendations, your friends&apos; feed and notifications. We don&apos;t sell your data.</p>
      <h2>Ask the Archive</h2>
      <p>When you ask the AI assistant a question, the question is sent to Google&apos;s Gemini API to produce an answer.</p>
      <h2>Your choices</h2>
      <ul>
        <li>
          <Link href="/collection#account" className="underline">
            Download everything
          </Link>{" "}
          we hold about you as a file.
        </li>
        <li>Delete your account from the same place. It removes everything you logged and your login, immediately.</li>
      </ul>
      <h2>Where it lives</h2>
      <p>Data is stored with Supabase (database and photos) and served by Vercel, both in the United States.</p>
      {contact && (
        <>
          <h2>Contact</h2>
          <p>
            Questions: <a href={`mailto:${contact}`} className="underline">{contact}</a>
          </p>
        </>
      )}
    </DocPage>
  );
}
