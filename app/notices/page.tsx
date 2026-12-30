import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getNotices } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader, Section } from "@/components/app/section";
import { Avatar, ago } from "@/components/feed/feed-line";
import { Score } from "@/components/brands/score";
import { MarkSeen } from "@/components/notices/mark-seen";
import type { NoticeItem } from "@/lib/data/types";
import { dayMonth } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notices — Rack Archive" };

function Who({ member }: { member: NoticeItem["member"] }) {
  const cls = "font-semibold text-foreground";
  return member.username ? (
    <Link href={`/members/${member.username}`} className={cn(cls, "underline-offset-4 hover:underline")}>
      {member.name}
    </Link>
  ) : (
    <span className={cls}>{member.name}</span>
  );
}

async function NoticeList() {
  const notices = await getNotices();
  if (!notices) redirect("/sign-in");
  const { items, upcoming } = notices;
  const unread = items.filter((i) => i.unread).length;

  return (
    <>
      <MarkSeen unread={unread} />

      {upcoming.length > 0 && (
        <Section title="Coming up from brands you like" href="/drops" more="Calendar">
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {upcoming.map((d) => {
              const { day, month } = dayMonth(d.date);
              return (
                <li key={d.id}>
                  <Link href={`/brands/${d.brandSlug}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-foreground/[0.03]">
                    <span className="w-12 shrink-0 text-center">
                      <span className="block text-sm font-semibold leading-none">{day}</span>
                      <span className="text-[10px] uppercase tracking-wide text-foreground/65">{month}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{d.name}</span>
                      <span className="block truncate text-xs text-foreground/65">
                        {d.brandName} · {d.type}
                        {d.region && ` · ${d.region}`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title={unread ? `Notifications · ${unread} new` : "Notifications"}>
        {items.length === 0 ? (
          <p className="text-sm text-foreground/65">
            Nothing new. When someone follows you, or reviews a brand you like, it shows up here.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {items.map((n) => (
              <li key={n.id} className={cn("flex gap-3 px-4 py-3", n.unread && "bg-foreground/[0.03]")}>
                <span className="relative">
                  <Avatar name={n.member.name} />
                  {n.unread && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-foreground">
                      <span className="sr-only">New</span>
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="text-foreground/70">
                    <Who member={n.member} />{" "}
                    {n.kind === "follow" ? (
                      "started following you"
                    ) : (
                      <>
                        reviewed{" "}
                        <Link href={`/brands/${n.brand.slug}`} className="font-medium text-foreground hover:underline">
                          {n.brand.name}
                        </Link>
                        , a brand you like
                      </>
                    )}
                    <span className="ml-1.5 text-xs text-foreground/65">{ago(n.at)}</span>
                  </p>
                  {n.kind === "review" && (
                    <>
                      <Score value={n.rating} size="sm" className="mt-1" />
                      <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-foreground/70">{n.review}</p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

export default function NoticesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Notifications" />
      <Suspense fallback={<div className="mx-auto h-40 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.03]" />}>
        <NoticeList />
      </Suspense>
      <Footer />
    </div>
  );
}
