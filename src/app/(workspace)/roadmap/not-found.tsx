import Link from "next/link";

export default function RoadmapNotFound() {
  return (
    <section className="roadmap-page roadmap-empty">
      <h1>Roadmap not found</h1>
      <p>
        Choose one of the supported company paths. No workspace data has
        changed.
      </p>
      <Link className="roadmap-text-action" href="/roadmap">
        View company paths
      </Link>
    </section>
  );
}
