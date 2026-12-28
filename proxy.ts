import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/onboarding(.*)",
  "/brands(.*)",
  "/drops(.*)",
  "/members(.*)",
  "/lists(.*)",
  "/pieces(.*)",
  "/compare(.*)",
  "/opengraph-image(.*)",
  "/sitemap.xml",
  "/robots.txt",
  "/manifest.webmanifest",
  "/app-icon(.*)",
  "/photo-credits",
  "/privacy",
  "/terms",
  "/api/brands(.*)",
  "/api/search",
  "/api/ask", // checks auth itself so it can return a readable 401
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"],
};
