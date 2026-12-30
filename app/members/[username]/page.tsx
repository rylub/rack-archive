import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMemberProfile } from "@/lib/data/queries";
import { getFollowState, getViewerTaste } from "@/lib/data/viewer";
import { tasteMatch, MIN_SHARED } from "@/lib/taste";
import type { MemberProfile } from "@/lib/data/types";
import { FollowButton, FollowButtonSkeleton } from "@/components/members/follow-button";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BrandCard, Plate, posterGrid } from "@/components/brands/plate";
import { Section, Stats } from "@/components/app/section";
import { Avatar } from "@/components/feed/feed-line";
import { StarRating } from "@/components/ui/star-rating";
import { Score } from "@/components/brands/score";
import { FIT_LABELS } from "@/lib/data/pieces";
import { ListCard } from "@/components/lists/list-card";
import { longDate } from "@/lib/format";
import { ShareButton } from "@/components/ui/share-button";

export async function generateMetadata({ params }: PageProps<"/members/[username]">): Promise<Metadata> {
  const member = await getMemberProfile(decodeURIComponent((await params).username));
  if (!member) return { title: "Member not found — Rack Archive" };
  if (member.isPrivate) return { title: `${member.name} — Rack Archive`, robots: { index: false } };
  const description = member.bio ?? `The brands ${member.name} likes, rates and owns.`;
  return {
    title: `${member.name} — Rack Archive`,
    description,
    openGraph: { title: `${member.name} on Rack Archive`, description, url: `/members/${member.username}` },
  };
}

function shortDay(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function monthYear(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

// Viewer-specific, so it streams in behind its own boundary.
async function Follow({ username, name }: { username: string; name: string }) {
  return <FollowButton username={username} name={name} initial={await getFollowState(username)} />;
}


// "Your taste match": only for a signed-in viewer looking at someone else.
async function TasteMatch({ member }: { member: MemberProfile }) {
  const viewer = await getViewerTaste();
  if (!viewer || viewer.username === member.username) return null;
  const theirs = {
    likes: new Set(member.kept.map((b) => b.id)),
    ratings: new Map(member.verdicts.map((v) => [v.brand.id, v.rating])),
  };
  const m = tasteMatch(viewer.taste, theirs);
  const names = new Map([...member.kept, ...member.verdicts.map((v) => v.brand)].map((b) => [b.id, b.name]));
  return (
    <div className="mt-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      {m ? (
        <p>
          <span className="text-lg font-semibold tabular-nums">{m.score}%</span>{" "}
          <span className="text-foreground/70">taste match · {m.shared} brands in common</span>
          {m.agreeOn.length > 0 && (
            <span className="block text-xs text-foreground/65">
              You both rate or like {m.agreeOn.slice(0, 3).map((id) => names.get(id)).filter(Boolean).join(", ")}
            </span>
          )}
        </p>
      ) : (
        <p className="text-foreground/70">Like or rate {MIN_SHARED} brands you have in common to see your taste match.</p>
      )}
    </div>
  );
}

// Reads the URL param inside Suspense so the frame stays in the shared shell.
async function Profile({ params }: { params: PageProps<"/members/[username]">["params"] }) {
  const member = await getMemberProfile(decodeURIComponent((await params).username));
  if (!member) notFound();

  // A private archive is visible only to its owner.
  if (member.isPrivate && !(await getFollowState(member.username)).self) {
    return (
      <header className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-10 sm:px-6">
        <Avatar name={member.name} className="h-16 w-16 text-lg" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{member.name}</h1>
          <p className="mt-1 text-sm text-foreground/70">This profile is private.</p>
        </div>
      </header>
    );
  }
  const { kept, verdicts, pieces, lists, diary } = member;
  const days = new Map<string, typeof diary>();
  for (const d of diary) days.set(d.day, [...(days.get(d.day) ?? []), d]);
  const written = verdicts.filter((v) => v.review);

  const ratingOf = new Map(verdicts.map((v) => [v.brand.id, v.rating]));
  const keptIds = new Set(kept.map((b) => b.id));
  const kinds = new Map<string, number>();
  for (const b of kept) if (b.category) kinds.set(b.category, (kinds.get(b.category) ?? 0) + 1);
  const avg = verdicts.length ? verdicts.reduce((s, v) => s + v.rating, 0) / verdicts.length : null;

  return (
    <>
      <header className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={member.name} className="h-16 w-16 text-lg" />
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">{member.name}</h1>
              <p className="mt-0.5 text-xs text-foreground/65">
                Member since {monthYear(member.since)} · {member.followers} {member.followers === 1 ? "follower" : "followers"} ·{" "}
                {member.following} following
              </p>
              {member.bio && <p className="mt-1.5 max-w-xl text-sm text-foreground/70">{member.bio}</p>}
              {member.isPrivate && <p className="mt-1.5 text-xs text-foreground/65">Private: only you can see this page.</p>}
            </div>
          </div>
          <div className="flex items-center gap-4">
            {member.verdicts.length > 0 && (
              <Link href={`/members/${member.username}/rankings`} className="text-xs font-medium text-foreground/65 hover:text-foreground">
                Rankings
              </Link>
            )}
            <Link href={`/members/${member.username}/year`} className="text-xs font-medium text-foreground/65 hover:text-foreground">
              Year in review
            </Link>
            {!member.isPrivate && <ShareButton title={`${member.name} on Rack Archive`} />}
            <Suspense fallback={<FollowButtonSkeleton />}>
              <Follow username={member.username} name={member.name.split(" ")[0]} />
            </Suspense>
          </div>
        </div>
        <Suspense fallback={null}>
          <TasteMatch member={member} />
        </Suspense>
        <div className="mt-5">
          <Stats
            items={[
              { label: "Brands liked", value: kept.length },
              { label: "Ranked", value: verdicts.length },
              { label: "Pieces owned", value: pieces.length },
              { label: "Avg score", value: avg === null ? "–" : avg.toFixed(1) },
            ]}
          />
        </div>
      </header>

      {kept.length === 0 && verdicts.length === 0 && pieces.length === 0 && lists.length === 0 && (
        <p className="mx-auto max-w-7xl px-4 py-10 text-sm text-foreground/65 sm:px-6">Nothing logged yet.</p>
      )}

      {kept.length > 0 && (
        <Section
          title={`Liked · ${kept.length}`}
          aside={
            <span className="hidden truncate md:inline">
              {[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(" · ")}
            </span>
          }
        >
          <div className={posterGrid}>
            {kept.map((b) => (
              <BrandCard key={b.id} brand={b} mine={{ rating: ratingOf.get(b.id), liked: true }} />
            ))}
          </div>
        </Section>
      )}

      {verdicts.length > 0 && (
        <Section title={`Ratings · ${verdicts.length}${written.length ? ` · ${written.length} reviews` : ""}`}>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {verdicts.map(({ brand, rating, review, date }) => (
              <li key={brand.id} className="flex gap-3 px-4 py-3">
                <Link href={`/brands/${brand.slug}`} tabIndex={-1} aria-hidden className="shrink-0">
                  <Plate name={brand.name} size="xs" className="aspect-[2/3] w-9 rounded ring-1 ring-border [&>span]:!text-xs" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/brands/${brand.slug}`} className="flex items-center gap-2 text-sm font-medium hover:underline">
                      {brand.name}
                      {keptIds.has(brand.id) && <span className="text-xs text-foreground/65">♥</span>}
                    </Link>
                    <span className="shrink-0 text-xs text-foreground/65">{longDate(date)}</span>
                  </div>
                  <Score value={rating} size="sm" className="mt-1" />
                  {review && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/70">{review}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {days.size > 0 && (
        <Section title="Diary · recent wears">
          <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
            {[...days].map(([day, entries]) => (
              <li key={day} className="flex gap-4 px-4 py-2.5 text-sm">
                <span className="w-16 shrink-0 text-xs font-semibold tabular-nums text-foreground/65">{shortDay(day)}</span>
                <span className="min-w-0 flex-1 text-foreground/75">
                  {entries.map((e, i) => (
                    <span key={e.piece.id}>
                      {i > 0 && ", "}
                      <Link href={`/pieces/${e.piece.id}`} className="font-medium text-foreground hover:underline">
                        {e.piece.name}
                      </Link>{" "}
                      <span className="text-foreground/65">({e.brand.name})</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {pieces.length > 0 && (
        <Section title={`Pieces owned · ${pieces.length}`}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pieces.map((p) => {
              const notes = [
                p.fit && FIT_LABELS[p.fit],
                p.quality !== null && `quality ${p.quality.toFixed(1)}`,
                p.wouldBuyAgain !== null && (p.wouldBuyAgain ? "would buy again" : "wouldn't buy again"),
              ].filter(Boolean);
              return (
                <li key={p.id} className="rounded-lg border border-border bg-surface p-3">
                  <Link href={`/pieces/${p.id}`} className="text-sm font-medium hover:underline">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-foreground/65">
                    <Link href={`/brands/${p.brandSlug}`} className="hover:underline">
                      {p.brandName}
                    </Link>
                    {p.category && ` · ${p.category}`}
                  </p>
                  {p.rating !== null && <StarRating value={p.rating} readonly size="sm" className="mt-1.5 text-foreground/75" />}
                  {notes.length > 0 && <p className="mt-1 text-xs text-foreground/70">{notes.join(" · ")}</p>}
                  {p.review && <p className="mt-1.5 text-sm leading-relaxed text-foreground/70">{p.review}</p>}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {lists.length > 0 && (
        <Section title={`Lists · ${lists.length}`}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <ListCard key={l.id} list={l} showOwner={false} />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto flex max-w-7xl animate-pulse items-center gap-4 px-4 pt-8 sm:px-6">
      <div className="h-16 w-16 rounded-full bg-plate" />
      <div className="h-8 w-48 rounded bg-foreground/[0.06]" />
    </div>
  );
}

export default function MemberPage({ params }: PageProps<"/members/[username]">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
