import Link from "next/link";
import { CORE_SUBJECTS } from "@/data/core-cs/subjects";

export function SubjectNavigation({ active }: { active?: string }) {
  return (
    <nav className="core-subject-nav" aria-label="Core CS subjects">
      {CORE_SUBJECTS.map((subject) => (
        <Link
          key={subject.id}
          href={`/core-cs/${subject.id}`}
          aria-current={active === subject.id ? "page" : undefined}
        >
          {subject.shortTitle}
        </Link>
      ))}
      <Link href="/core-cs/saved">Saved concepts</Link>
    </nav>
  );
}
