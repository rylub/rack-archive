"use client";

import { useEffect } from "react";
import { markNoticesSeen } from "@/app/actions";

/** After the notices render, record the visit so the navbar dot clears. */
export function MarkSeen({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread === 0) return;
    markNoticesSeen().then(() => window.dispatchEvent(new Event("notices:seen")));
  }, [unread]);
  return null;
}
