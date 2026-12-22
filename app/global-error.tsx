"use client";

// Replaces the root layout when it fails, so it brings its own document and plain styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f4f0e8", color: "#1a1917", fontFamily: "system-ui, sans-serif" }}>
        <title>Rack Archive is having trouble</title>
        <main style={{ maxWidth: 480, margin: "20vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Rack Archive is having trouble</h1>
          <p style={{ opacity: 0.6, fontSize: 14 }}>We couldn&apos;t load the app. Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 20, padding: "10px 18px", borderRadius: 6, border: 0, background: "#1a1917", color: "#f4f0e8", fontSize: 14, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
