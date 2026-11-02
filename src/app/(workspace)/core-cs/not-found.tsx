import Link from "next/link";

export default function CoreNotFound() {
  return (
    <div className="core-empty">
      <h1>Study material not found</h1>
      <p>
        This subject or published study item is unavailable. Explore the current
        Core CS foundations.
      </p>
      <Link className="button button-dark" href="/core-cs">
        Browse Core CS
      </Link>
    </div>
  );
}
