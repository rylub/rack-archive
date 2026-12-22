import { db, deleteMember, findLeftovers } from "./members";

/** Safety net: each test removes its own members, this catches any that slipped through. */
export default async function teardown() {
  const left = await findLeftovers();
  for (const m of left) await deleteMember(m);
  if (left.length) console.log(`Removed ${left.length} leftover test member(s).`);
  await db.$disconnect();
}
