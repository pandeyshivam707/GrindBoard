import Link from "next/link";
import { Brand } from "@/components/layout/brand";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-page">
      <section className="auth-brand-panel" aria-label="Grindboard">
        <Brand />
        <div className="auth-brand-copy">
          <span className="auth-eyebrow">A little better, every day</span>
          <h2>
            Better every time
            <br />
            you <em>show up.</em>
          </h2>
          <p>
            Your preparation, your progress,
            <br />
            your next opportunity.
          </p>
          <div className="auth-study-motif" aria-hidden="true">
            {Array.from({ length: 35 }, (_, i) => (
              <i key={i} data-level={(i * 7 + Math.floor(i / 5)) % 5} />
            ))}
          </div>
          <small>A steady rhythm. One focused session at a time.</small>
        </div>
        <Link href="/">← Back to Grindboard</Link>
      </section>
      <section className="auth-form-panel" aria-label="Your account">
        {children}
      </section>
    </main>
  );
}
