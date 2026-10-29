import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <span className="eyebrow">A small detour</span>
      <h1>Let’s get you back on track.</h1>
      <p>That page doesn’t exist in this workspace.</p>
      <Link href="/dashboard" className="button button-dark">
        Back to Dashboard
      </Link>
    </main>
  );
}
