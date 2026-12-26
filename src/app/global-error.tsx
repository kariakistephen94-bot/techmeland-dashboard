"use client";

/** Last-resort boundary for errors in the root layout itself. Plain markup: the app's styles may not have loaded. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#F7F8F4", color: "#13201B", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Techmeland couldn't load</h1>
          <p style={{ color: "#68736D", fontSize: 14, marginBottom: 16 }}>Something went wrong while starting the app.</p>
          <button onClick={reset} style={{ background: "#016E05", color: "white", border: 0, borderRadius: 6, padding: "8px 14px", fontSize: 14, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
