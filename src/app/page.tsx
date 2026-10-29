import Link from "next/link";
import { ArrowRight, Sprout } from "lucide-react";
import { Brand } from "@/components/layout/brand";

export default function HomePage() {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <Brand />
        <Link className="button button-dark" href="/dashboard">
          Open workspace <ArrowRight size={16} />
        </Link>
      </header>
      <main className="landing-main">
        <div className="land-left">
          <div className="land-pill">
            <span className="eyebrow-dot" />
            The student workspace for better interviews
          </div>
          <h1>
            Get better.
            <br />
            Every <em>single day.</em>
          </h1>
          <p>
            One focused place to solve DSA, remember what matters, and become
            someone who’s ready for the next interview.
          </p>
          <Link href="/dashboard" className="button button-lime">
            Start your journey <ArrowRight size={19} />
          </Link>
          <small>
            No account needed. Your workspace lives in your browser.
          </small>
        </div>
        <div className="land-right">
          <div className="landing-orbit" aria-hidden="true" />
          <div className="landing-note">
            <Sprout size={28} strokeWidth={1.4} />
            <span>
              A little progress
              <br />
              is a <em>big deal.</em>
            </span>
            <p>
              Show up. Practice with intention.
              <br />
              Give yourself a reason to come back tomorrow.
            </p>
            <Link href="/dashboard">
              Make your next small step <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </main>
      <footer className="landing-footer">
        Built for students who actually show up.
        <span>Practice. Recall. Keep going.</span>
      </footer>
    </div>
  );
}
