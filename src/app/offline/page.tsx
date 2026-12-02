import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="offline-page">
      <div className="offline-card">
        <p className="eyebrow">Pujan & Pioni</p>
        <h1>You are offline</h1>
        <p>The schedule and travel pages you opened earlier may still be available. Reconnect to submit or update an RSVP.</p>
        <Link className="primary-button" href="/">Try the companion again</Link>
      </div>
    </main>
  );
}
