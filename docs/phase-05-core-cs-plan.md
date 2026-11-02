# Phase 05 — Core CS learning, recall and interview practice

Status: **proposal for owner approval; not an implemented feature**. Prepared 1 November 2026. This document is the only project-file change authorized by this task. No implementation branch, application changes, migrations, dependency installation, hosted Supabase access, production-server access, merge or deployment is included.

## 1. Recommendation and decisions at a glance

Build a **learn → explain without looking → compare → plan another practice** workspace, not another DSA-style solved checklist. A student should leave able to explain a concept, trace an example and identify what still needs work.

Recommend **05A, a migration-free learning MVP**:

- All five subjects: Operating Systems, DBMS, Computer Networks, OOP and SQL.
- A small, original, technically reviewed starter curriculum; budget five substantial study items per subject, not hundreds of shallow questions. The proposed 25-item inventory below is an authoring target, **not an existing published catalog or verified question count**.
- Subject/topic browsing, clear explanations, worked examples, accessible system diagrams and explicit misconceptions.
- A five-item, answer-hidden recall session with rubrics and **session-only** self-assessment.
- SQL prediction/writing exercises with reference results and explanations, **without query execution**.
- Existing account-owned Core CS tasks and general Markdown notes, with explicit saves; no new progress store.

**What that MVP deliberately does not promise:** durable per-concept bookmarks, difficulty flags, completion percentages, recall history, linked-note indicators or scheduled Core CS reviews. Those cannot honestly be implemented by merely reusing today's DSA IDs. The complete design below includes them as **05B/05C approval-gated additions**, not hidden requirements smuggled into 05A.

If cross-device per-question Saved/Needs practice is mandatory for the first release, approve 05B's explicit persistence extension first. Do not silently substitute browser-only personal flags, fake DSA questions or metadata hidden inside Markdown.

| Decision | Recommended default | Why |
| --- | --- | --- |
| First release | 05A learning/recall plus existing saved tasks/notes | Useful without changing production data contracts. |
| Question status | Foundation/Applied learning labels; self-assessment only | Reading or claiming confidence is not objective mastery or a DSA solve. |
| SQL dialect | PostgreSQL 17 as the initial authoring baseline; label dialect exceptions | Matches the repository's documented local database baseline, not a claim about the current hosted version. |
| OOP examples | TypeScript first, language-specific Java/C++ comparisons where necessary | Fits the product stack without pretending all languages implement OOP identically. |
| SQL execution | None in 05A; isolated browser-engine feasibility spike later | No route for arbitrary SQL to reach application data. |
| Additional subjects | No sixth top-level subject | Integrate practical security/API fundamentals into the five tracks. |
| Merge/release | Separate owner review and authorization | A plan does not authorize implementation or deployment. |

## 2. Repository audit and evidence

### 2.1 Baseline and evidence boundary

Inspected checkout `ee012abdb64315de1a6270b8e507f068527dce01` on the existing `improvement/mobile-ux` branch. A read-only Git fetch confirmed `origin/main` at `face0fe`, merging mobile UX through PR #9. Their application trees matched before this document was added. No branch was switched or created.

Read `AGENTS.md`, `README.md`, the cloud/database/notes/Revision documentation, the original Hallmark audit and mobile UX handoff; inspected the source contracts listed below, approved Dashboard/Problems/Revision PNGs and Dashboard reference HTML/CSS. Current declared versions include Next.js 16.4.3, React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.3, Supabase JS 2.118.0/SSR 0.12.7, Vitest 5.0.5 and Playwright 1.64.1. Read the installed Next.js layout and dynamic-route documentation, including asynchronous route params.

Some historical README/Phase 03 documents still record hosted deployment as pending. The owner now reports an operating cloud application; this plan uses the **current source contracts**, does not treat those old deployment notes as a new blocker, and does not claim fresh hosted verification.

### 2.2 Findings that constrain this design

| Existing evidence | Consequence for Phase 05 |
| --- | --- |
| [Navigation registry](../src/data/navigation.ts), [placeholder route](../src/app/(workspace)/[module]/page.tsx) | `/core-cs` already exists as a placeholder. Replace only that module with explicit routes; retain every other placeholder. |
| [Workspace shell](../src/components/layout/workspace-shell.tsx), [sidebar](../src/components/layout/sidebar.tsx), [topbar](../src/components/layout/topbar.tsx) | Reuse shell/navigation. Sidebar and breadcrumb currently use exact path matching; nested Core routes need a narrowly scoped Core route resolver. |
| [Workspace models](../src/types/workspace.ts), [task dialog](../src/components/dashboard/task-dialog.tsx), [reducer](../src/features/workspace/reducer.ts) | `Core CS` is already a task category. Such tasks use `problemId: null`; completion creates a normal task event, not a DSA solve. |
| [Dashboard calculations](../src/lib/calculations/dashboard.ts) | Task events affect existing activity/streaks. Weekly problem goals and topic completion are DSA-solve-derived and must stay that way. |
| [Problem resolver](../src/features/problems/catalog.ts), [reference validator](../src/features/problems/custom-model.ts), [workspace schema](../src/lib/storage/schema.ts) | Valid problem references are the 370 DSA IDs or retained `custom:<uuid>` problems. Core IDs do not belong in these collections. |
| [Notes model](../src/types/notes.ts), [notes validation](../src/features/notes/model.ts), [notes store](../src/features/notes/store.ts) | General notes are supported. `linkedProblemIds` is DSA-specific; it is not a generic knowledge-item association. |
| [Focus Reader](../src/components/notes/focus-reader.tsx), [Markdown renderer](../src/components/notes/markdown-view.tsx), [URL sanitizer](../src/features/notes/markdown.ts) | Reuse original-source rendering/editor/reader. `from` resolves DSA problems only; relative Markdown URLs are blocked; imported images and raw HTML are not rendered. Mermaid fences do not currently produce diagrams. |
| [Revision eligibility](../src/lib/calculations/revision.ts), [Revision selectors](../src/features/revision/selectors.ts), [session hook](../src/features/revision/use-review-session.ts) | Current scheduling requires an actual retained prior DSA solve. The guarded review hook/RPC cannot accept a Core concept by changing its label. |
| [Cloud repository](../src/lib/cloud/repository.ts), [controller](../src/features/workspace/cloud-store.ts), [database foundation](../supabase/migrations/20261030053246_cloud_foundation.sql) | Personal writes are transactional, verified-account-bound, version checked and confirmed-only. Generated FKs reject Core IDs in DSA preferences/events/revisions/note links. |

The SQL constraints are concrete: `study_tasks` permits a non-null problem only for DSA; `study_events` permits only task/solve/revision kinds and requires a problem for solve/revision; `revision_records` and `note_problem_links` reference the curated/custom DSA registries. Do not weaken those checks to make a new screen work.

## 3. Information architecture and routes

The primary object is a **study item**: one central interview prompt, an explanation, a worked example, a recall rubric and related follow-ups. Follow-ups are not counted as separate achievements. Organize items as subject → topic → subtopic; avoid separate navigation pages for every curriculum node.

```text
Core CS                         /core-cs
├── Operating Systems          /core-cs/os
├── DBMS                       /core-cs/dbms
├── Computer Networks          /core-cs/cn
├── OOP                        /core-cs/oop
├── SQL practice               /core-cs/sql
│   └── Study/exercise item     /core-cs/<subject>/<item-slug>
├── Recall session             /core-cs/recall?subject=os&topic=processes
└── Saved & needs practice     /core-cs/saved                  [05B only]
```

- Subject pages use validated `topic`, `q` and `kind` query parameters. Search covers prompt/title, topic and editorial keywords, not private notes or scratch answers. Back/Forward restores these public filters.
- Use ordinary links for subject navigation, not an invented tab interaction. The five subjects do not become five new global sidebar entries.
- `/recall` and future `/saved` are reserved static routes, not subject IDs. The subject whitelist is exactly `os/dbms/cn/oop/sql`. Invalid combinations, unpublished items and unknown slugs produce a useful not-found state with a subject link.
- Server pages await `params`/`searchParams`, validate values against the content manifest and generate honest metadata. Client islands own filters, scratch text and recall controls; no module-global private SSR cache.
- In the future implementation, exclude only `/core-cs` from placeholder generation. Resolve `/core-cs` and `/core-cs/...` to the existing Core CS nav item; do not match `/core-cs-other`, change unrelated navigation, or add a catch-all that intercepts existing routes.
- Topbar keeps the current shell and gains Core-aware breadcrumbs, e.g. `Workspace / Core CS / OS`. The article supplies the full item title; long question names must not crowd the shared topbar.
- Existing command search already finds the Core CS module. Per-item command-palette search is later, additive and separately tested; do not merge Core items into the DSA catalog to obtain it.

## 4. Curriculum: breadth without a sprawling bank

### 4.1 Logical hierarchy

`[A]` identifies a subtopic represented in the proposed first-release inventory. Other nodes are an expansion map, not empty promised lessons in the MVP UI. Only published content appears in navigation/counts.

```text
Operating Systems
  Processes & scheduling: process vs thread [A], context switches/blocking [A], scheduling/fairness
  Concurrency: races & synchronization [A], deadlock vs starvation [A], semaphores/condition variables
  Memory: virtual memory/page faults [A], paging/TLBs, allocation/lifetime
  I/O & files: system calls, descriptors, buffering, persistence basics

DBMS
  Relational modeling: keys/constraints [A], relationships, normalization [A]
  Access paths: indexes/query-plan trade-offs [A], composite indexes, selectivity
  Transactions: ACID/isolation anomalies [A], locks/MVCC, recovery basics
  Query semantics: joins/NULL-preserving behavior [A], connect to SQL exercises

Computer Networks
  A web request: DNS → transport → TLS → HTTP [A], ports/sockets, protocol layering
  Transport: TCP byte streams/framing [A], UDP/trade-offs [A], flow vs congestion control
  Naming: DNS records/resolution/cache/TTL [A]
  Web semantics: methods/idempotency/retries [A], status codes, caching, cookies/CORS

Object-Oriented Programming
  Modeling: encapsulation vs abstraction [A], object invariants
  Polymorphism: interfaces/dynamic dispatch [A], overriding vs overloading [A]
  Relationships: composition vs inheritance/substitutability [A]
  Design: dependency inversion/testability [A], selected SOLID principles, practical refactoring

SQL practice
  Single-table reasoning: SELECT/WHERE/NULL [A]
  Combining tables: joins and zero-match rows [A]
  Aggregation: GROUP BY/HAVING/count semantics [A]
  Existence: EXISTS/NOT EXISTS/NULL traps [A]
  Ranking: ties/window functions/deterministic order [A]
```

DBMS explains concepts; SQL applies them. Link one canonical explanation rather than copying the same answer into both tracks. Existing DSA remains in Problems.

### 4.2 Proposed first-release prompts

Each cell is an original prompt proposal, **not a claim about interview frequency or a copied company question**. Every item needs the content contract and editorial review in section 5 before publication.

| Subject | Five initial items and question types |
| --- | --- |
| OS | Compare a process and a thread; trace what changes during a context switch; explain a lost-update race and a mutex protocol; distinguish deadlock/starvation using a resource scenario; explain a page fault without assuming disk I/O. |
| DBMS | Choose primary/foreign/unique constraints for an enrollment model; identify an update anomaly and justify a normalization step; explain why an index might not be used; analyze an isolation anomaly with two transactions; predict which rows survive inner versus left joins. |
| CN | Walk through a new HTTPS-over-TCP request; explain why one TCP send is not one receive; choose transport for a bounded real-time scenario and state trade-offs; explain DNS cache behavior and TTL; assess whether an HTTP request can be safely retried. |
| OOP | Distinguish encapsulation from abstraction; swap an implementation through a TypeScript interface; choose composition over an unsuitable inheritance hierarchy; compare Java overload resolution and overriding, with a TypeScript caveat; refactor a service to depend on an injected interface. |
| SQL | Select employees with a missing department; count employees per department including empty departments; filter grouped counts with HAVING; find departments with no employees using NOT EXISTS; return employees at the second-highest distinct non-null salary, preserving ties. |

Foundation/Applied tags describe expected reasoning, not a standardized difficulty scale. Prefer explain, compare, trace, debug, scenario/trade-off and query-writing prompts over isolated trivia. A short misconception MCQ may start discussion, but its distractors need explanations; it does not replace an interview answer.

### 4.3 Additional essentials without another track

Embed parameterized queries/SQL injection in DBMS/SQL; authentication versus authorization, TLS trust, cookies and CORS in CN; resource cleanup/error handling and dependency boundaries in OS/OOP examples. A later cross-subject exercise can trace a database-backed web request and identify these boundaries.

Do not expand into full system design, distributed systems, cloud/DevOps, language courses, DSA duplication, aptitude or a sixth Security subject in 05A. These may be prerequisites or links, not new modules.

## 5. Content contract and editorial quality

### 5.1 One study item's anatomy

1. **Prompt and prerequisites:** precise scope, subject/topic, learning label and language/dialect/OS assumptions.
2. **Interview answer:** a concise answer a student could explain aloud; a roughly 60–90-second authoring target, not a timer or measured speaking estimate.
3. **Explanation:** unpack terms, causality and trade-offs; define unfamiliar vocabulary inline.
4. **Worked example:** a trace, tiny dataset, code snippet or clearly labeled system diagram. Show intermediate steps where useful.
5. **Misconceptions:** distinguish an incorrect claim from its correction; avoid absolute folklore such as “indexes always make reads faster.”
6. **Recall checklist:** observable points in an answer, not invented personal scores.
7. **Follow-up/transfer:** one or two variations that test reasoning in a different situation.
8. **Sources and review status:** named section/version, exact source link, review date and genuine reviewer status. Do not display a “Verified” badge without a completed review.

Learn mode presents the short answer and a readable explanation. “Test my recall” opens an **answer-hidden** experience. Do not force first-time learners through an assessment merely to read; equally, do not leak the solution into recall previews, summaries, accessible descriptions or automatic hints.

### 5.2 Static content model — proposed, not added to application types

| Field | Contract |
| --- | --- |
| `id` | Editorially allocated permanent ID, e.g. `core:os:process-thread`; never generated from a mutable title. Not a DSA problem ID. |
| `subject`, `topicId`, `subtopicId`, `slug`, `order` | Whitelisted references and deterministic ordering; slug changes require a deliberate alias/redirect. |
| `kind`, `level`, `prerequisiteIds` | Content classification, not saved learning state. Validate references and prerequisite cycles. |
| `prompt`, `shortAnswer`, `explanationMarkdown` | Original reviewed prose; no executable MDX/JSX. |
| `exampleBlocks`, `diagramIds`, `datasetId` | Typed references to reviewed examples/owned diagrams/SQL fixtures. No arbitrary embedded remote scripts. |
| `recallChecklist`, `misconceptions`, `followups`, `relatedIds` | Actionable rubric and validated cross-links. Follow-ups do not inflate catalog totals. |
| `contentVersion`, `reviewStatus`, `sourceRefs` | Separate content revision from personal activity. Drafts are not published. Reviewer/date must be real, not placeholder credentials. |

Keep the shared curriculum version-controlled, not copied per user into Supabase or Markdown notes. Use a lightweight manifest for navigation/search and subject/item-level answer modules so the landing page need not hydrate the entire answer bank. Zod and existing TypeScript are sufficient; no CMS, ORM, vector search or new content framework is needed.

### 5.3 Publication checklist

- Author original explanations/examples; cite facts without copying question-bank prose, screenshots or answer collections. Hallmark's MIT license does not determine the license of GrindBoard's new curriculum: the owner must choose/confirm it before publication.
- A human technical review checks conceptual accuracy, language/dialect caveats, source sections and all sample outputs. Maintain a correction path and content-version history.
- SQL exercises specify schema, fixture rows, NULL/duplicate/tie/order semantics and expected column names. Test reference queries and counterexamples on the declared engine before publishing.
- Code is typechecked/tested in the declared language; pseudocode is labeled. An example must not perform unexpected network/file/account actions.
- A content validator checks unique IDs/slugs, reference integrity, review completeness, nonempty rubrics, supported diagram/fixture IDs and published-only counts. Integrate it through Vitest so the existing CI `npm test` step covers it without assuming a new workflow exists.
- A source link is not itself proof of a correct explanation. Avoid “scientifically proven retention,” company-frequency claims, interview guarantees or “mastered” based on reading/self-report.

## 6. Representative original content drafts

These demonstrate the intended depth and screen material. They are **draft teaching examples, not a completed or independently expert-verified release catalog**. Source-review boundaries are recorded in section 14.

### 6.1 OS — What does a thread share with its process?

**Interview answer:** A process provides an execution/resource context, including a virtual address space. Threads in the same process typically share that address space and process resources, while each has its own execution state, such as registers, program counter and stack. Sharing makes communication convenient, but unsynchronized access to mutable data can cause races. Separate processes normally have separate address spaces, although explicit shared-memory mechanisms exist.

**Worked example:** Two threads read a shared counter at 4. Each computes 5 and stores it; the final value can be 5 rather than 6. A correctly applied mutex protocol around the whole read-modify-write operation serializes the critical section. All relevant accesses must follow the synchronization protocol; just declaring a variable “shared” is not synchronization.

```text
Process virtual address space
  Shared code / heap / process resources
  Thread A: registers + stack A
  Thread B: registers + stack B
```

This is a conceptual diagram, not a promise that memory permissions make one thread's stack inaccessible to other threads. Implementation details vary by OS/runtime.

**Common traps:** “Threads have their own copy of the heap”; “context switches always have a fixed cost”; “a page fault always reads from disk.” A fault may be resolved without disk I/O, for example when establishing a zero-filled mapping.

**Recall checklist:** identify shared versus per-thread state; explain a concrete race; state a synchronization assumption; distinguish ordinary process isolation from explicit sharing. **Follow-up:** Why is a JavaScript asynchronous callback not, by itself, evidence that a second OS thread is executing that callback?

### 6.2 DBMS — Why might a database ignore an index?

**Interview answer:** An index offers an alternative access path, not a guarantee of lower cost. An optimizer may choose a sequential scan for a small table or a query returning much of it. Selectivity estimates, data distribution, available index structure and the cost of fetching table rows all matter. Indexes also consume space and add maintenance work on writes.

**Example:** A query selecting a small department might benefit from an index on `department_id` in a large employee table. On the four-row teaching fixture below, a scan is unsurprising. Inspect an actual plan and workload before claiming improvement; do not attach fabricated timings or assume every engine has identical plans.

**Common trap:** Indexing every column is not a universal optimization. An index is not the same thing as a primary key or a promise that results arrive in order without `ORDER BY`.

**Recall checklist:** distinguish correctness from an access path; explain selectivity and write overhead; name evidence you would inspect. **Follow-up:** How would the leading columns of a composite B-tree index affect which queries it can efficiently support? State engine-specific details separately.

### 6.3 CN — What happens during a new HTTPS request?

For the **common new HTTP/1.1 or HTTP/2 connection over TCP**, a useful simplified sequence is:

```text
Resolve hostname (possibly from cache)
    → establish TCP connection to a resolved endpoint
    → establish TLS and validate the server identity
    → send HTTP request / receive response over the protected connection
```

An existing connection may be reused, DNS may be cached and proxies may participate. This is not a universal packet trace. HTTP/3 uses QUIC over UDP rather than this TCP sequence.

**Interview answer:** DNS supplies addressing information; it does not authenticate the website. TCP provides an ordered reliable byte stream, not encryption or application-message boundaries. TLS protects the connection and authenticates the server under its trust model. HTTP defines request/response semantics; an application session is separate from the transport connection.

**Common trap:** “One `send` call equals one `receive` call”; “UDP implies the application cannot implement reliability”; “HTTP stateless means connections cannot be reused.” **Recall checklist:** separate the layers, explain caching/reuse and identify the HTTP/3 exception. **Follow-up:** What information would you collect if name resolution succeeds but the HTTPS request still fails?

### 6.4 OOP — How does composition make a notifier easier to test?

Original illustrative TypeScript:

```ts
interface MessageSender {
  send(text: string): void;
}

class Notifier {
  private sender: MessageSender;

  constructor(sender: MessageSender) {
    this.sender = sender;
  }

  notify(text: string): void {
    this.sender.send(text);
  }
}

const recorded: string[] = [];
const notifier = new Notifier({ send: (text) => { recorded.push(text); } });
notifier.notify("Review processes and threads");
// recorded now contains that one message; no real notification was sent.
```

**Interview answer:** The notifier has a sender rather than inheriting every delivery behavior. Depending on the interface permits a test implementation to record messages without contacting a delivery service. Composition can separate reasons for change, but inheritance remains useful for genuine substitutable relationships; neither choice is universally superior.

**Language caveat:** TypeScript interfaces/`implements` are compile-time checks, not runtime interface objects or runtime validation. TypeScript `private` is not the same runtime privacy mechanism as JavaScript `#private`. Java overload resolution, Java overriding and TypeScript overload signatures need separate explanations; do not collapse them into one language-independent rule.

**Recall checklist:** identify the dependency, demonstrate substitution, explain the testing benefit and name a trade-off. **Follow-up:** What happens if an injected sender throws? How should the caller's contract describe failures?

### 6.5 SQL — Count employees without losing empty departments

**Teaching fixture only. This is not application schema or a Supabase migration.** Names and values are fictitious, original instructional data.

```sql
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  salary INTEGER
);
INSERT INTO departments VALUES (10, 'Engineering'), (20, 'Support'), (30, 'Research');
INSERT INTO employees VALUES
  (1, 'Aarav', 10, 60000),
  (2, 'Diya', 10, 60000),
  (3, 'Meera', 20, NULL),
  (4, 'Kabir', NULL, 50000);
```

**Prompt:** Return each department's ID/name and employee count, including departments with no employees. Order by department ID. An employee without a department does not belong to a department group.

```sql
SELECT d.id, d.name, COUNT(e.id) AS employee_count
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;
```

| id | name | employee_count |
| --- | --- | --- |
| 10 | Engineering | 2 |
| 20 | Support | 1 |
| 30 | Research | 0 |

**Why:** The left join retains each department. For an unmatched department, employee-side columns are NULL; `COUNT(e.id)` counts non-null employee IDs. `COUNT(*)` would count the unmatched joined row and incorrectly report 1 for Research. `COUNT(e.salary)` would miss Meera even though Meera is an employee.

**NULL variation:** `WHERE department_id IS NULL` finds Kabir. `department_id = NULL` is not a substitute: SQL comparisons involving NULL do not produce the ordinary true/false equality that this filter needs.

**Tie variation:** Return all employees at the second-highest **distinct non-null** salary. Exclude NULL before ranking, preserve ties and make final order explicit:

```sql
WITH ranked AS (
  SELECT id, name, salary,
         DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank
  FROM employees
  WHERE salary IS NOT NULL
)
SELECT name, salary
FROM ranked
WHERE salary_rank = 2
ORDER BY id;
```

Expected here: `Kabir, 50000`. If fewer than two distinct non-null salaries exist, this query returns **no rows**, not a single row containing NULL. Publication tests on the declared engine must include ties at the second rank, all-NULL salaries and additional empty departments; the planning-only SQLite checks below are not PostgreSQL verification. Physical execution order need not match the pedagogical logical-clause explanation; query optimizers may transform a plan.

## 7. Complete screen and interaction proposal

All screen examples are **wireframe descriptions**, not screenshots of implemented functionality. Any sample session counts below are hypothetical labels demonstrating derivation, never platform usage statistics.

### S1. Core CS overview — choose purposeful work

Keep the global forest sidebar and existing topbar. Use a concise `Core CS` H1 and one line: “Understand the concepts. Practise explaining them.” No large promotional banner or decorative statistics strip.

```text
Existing workspace sidebar | Existing topbar: Workspace / Core CS
                          | Core CS                  [Practise recall]
                          | Search concepts [________________________]
                          | OS    DBMS    Networks    OOP    SQL
                          |
                          | Choose a foundation         Your Core CS tasks
                          | OS: Processes & threads     Existing retained tasks
                          | DBMS: Keys & constraints    [View on Dashboard]
                          | CN: A web request
                          | OOP: Interfaces
                          | SQL: Rows & NULL
```

Five compact subject rows/links carry scope descriptions and actual published-item counts. The working object is a learning path, not five oversized icon tiles followed by another duplicate bank. A small right-hand panel shows existing Core CS tasks only after the workspace snapshot loads. On a new account, show “Plan a study task” rather than invented zero mastery percentages or a pretend “continue” item.

05A's primary action starts a short selected-subject recall set; before selection, a compact inline chooser requires a subject with available items. A curated “Start with foundations” path is editorial, not an adaptive recommendation or an AI prediction. Do not claim cross-device lesson resume; an unfinished session is memory-only.

05B adds `Saved & needs practice` beside subject navigation, with real confirmed flag counts. Do not ship that navigation as a working feature in 05A.

### S2. Subject/topic browser — a curriculum, not a checklist table

Desktop: a quiet approximately 216px topic rail and a main list of subtopic study items, with selected-topic description and prerequisites. Row hierarchy: prompt title, one learning objective, question type and a short `Study` action. Rows use thin separators rather than a stack of nested cards. No “Solved” dropdown, imported DSA difficulty or completion checkbox.

Example: `OS / Processes & scheduling` shows “Process versus thread” with “Separate shared resources from execution state”; “Context switching” follows in editorial order. Filter by topic/type or search within subject. Only published subtopics appear; no empty rows promising unwritten content.

Mobile: topic rail becomes a labeled `Topics` disclosure with the selected topic visible. Keep search visible and advanced filters collapsed. Each item becomes a compact full-width row with readable wrapping and actions available without sideways discovery. Preserve selection/filters in the URL and restore focus appropriately after navigation.

### S3. Study item reader — understandable depth

```text
Core CS / OS / Processes & scheduling
Process versus thread                         [Test my recall]
Foundation     Prerequisites: execution state

Interview answer
  Concise explanation, readable without opening five accordions.
Why this distinction matters
  Original prose + one accessible shared-memory diagram.
Walk through an example
  Counter race, steps and explicit synchronization assumptions.
Common misconceptions
  Claim → correction.
Check your understanding
  Rubric + one follow-up.
Resources: [Add study task] [Create study note] [Notes Library]
Sources / content version / correction path
```

Keep a prose measure around 65–75ch within an article surface no wider than the existing approximately 820px reader precedent. Use the topic rail only where it fits; do not squeeze prose between two extra sidebars. An inline/collapsible table of contents serves long explanations.

Use the existing `MarkdownView` for prose, tables and code. Reuse code-copy, safe links and heading-prefix conventions. Do not route editorial content through `FocusReader(noteId)`, manufacture note UUIDs or turn every curriculum item into a personal document.

Diagrams are reviewed, first-party semantic HTML or bundled SVG components selected by a trusted diagram ID, with title/description and a text equivalent. Render them beside the Markdown, not by enabling raw HTML, remote images or arbitrary SVG in user notes. A Mermaid block in this proposal is documentation, **not existing runtime Mermaid support**. No diagram/animation dependency is needed for the MVP's memory-sharing or request-sequence drawings.

05B adds bookmark/Needs practice controls and the genuine linked-note chooser. The latter appears only for associated notes, with separate loading/error/empty states.

### S4. Recall session — the product's distinctive interaction

Reuse the accessible Dialog and Phase 04.1 header/scroll-body/footer composition, not the DSA-specific review hook or RPC. A short session defaults to at most five filtered published items in editorial order. The user can also recall a single item from its reader.

1. **Prompt:** show the question and universal recall prompts such as “What is the core idea?” and “Can you explain an example?” Do not show answer-specific rubric points yet. An optional labeled scratch field stays only in memory. No countdown is required.
2. **Recall:** student explains aloud, sketches or writes. Opening a question is not an assessment. `Skip` changes only traversal and cannot create activity.
3. **Compare:** explicit `Reveal explanation` shows the authored answer, example and rubric. It is not automatically shown by scrolling, focusing or visiting a card.
4. **Self-assess:** `Needs practice`, `Partly explained`, `Can explain`. Ratings become available after comparison. They are self-reports, not objectively graded correctness or an adaptive scheduling algorithm.
5. **Next:** move once to the next item; support returning to skipped items without endless cycling. Reassessing the same item replaces its rating instead of increasing the unique assessed count.

```text
Core CS recall                         [Close]
OS / Processes & threads        Item 2 of 5
Which resources do threads share?
Your recall (optional) [____________________]

[Reveal explanation]  → answer + checklist in scroll body
────────────────────────────────────────────────────────
Self-assessment: ( ) Needs practice  ( ) Partly  ( ) Can explain
[Skip]                                               [Next]
Assessed 2 of 5 • Session only, not saved as review history
```

The footer changes by step: prompt stage has Skip/Reveal; comparison stage has Skip plus a labeled self-assessment group and a single Next action. On 320px, use two rows of comfortably sized controls instead of cramming four labels onto one line. Keep footer space reserved, bottom safe area respected and the last body line reachable. Announce step changes once and move focus to the next prompt; retain a visible Close/Escape path.

On finish, report unique assessments by rating and offer `Study the explanation again`, `Add a practice task` or `Open Notes Library`. Say plainly: “These assessments end with this session. Saved tasks and notes remain.” Closing, refresh, sign-out or a workspace switch clears scratch/ratings; no hidden local personal fallback. Resources open in a new tab to avoid accidentally losing the session. No assessment creates DSA solve/revision events or a fake saved message.

### S5. Saved & needs practice — full design, 05B only

A compact Core CS view with `Saved`, `Needs practice` and combined filters, subject/topic search and deterministic title order. Distinguish a bookmark (“I want to return”) from a difficulty flag (“I want more practice”). Both may coexist and neither means mastered/solved.

Rows retain the same title/type/topic hierarchy, a text-backed amber Needs practice marker, bookmark control, Study/Recall actions and an optional real linked-note count. Use the same rows on mobile; no offscreen desktop actions. Removing a bookmark/flag has an accessible pending state; the row/count changes only after a confirmed write. Failures keep the prior state and offer refresh/reconciliation.

For 05A, the **session summary** may group the current session's Needs practice items and offer creating ordinary tasks. Call this “This session,” not “Saved,” and never imply it survives reopening the app.

### S6. SQL exercise — reason about data, then compare

Desktop has two content columns, not a terminal-themed shell: prompt/schema/fixture on the left, a labeled SQL textarea and result/reference area on the right. Above it, identify PostgreSQL authoring assumptions. Show the fixture in semantic tables and a small schema explanation; do not hide the data behind tooltips.

05A controls: `Predict the result`, `Write a query`, `Compare with reference`, `Show explanation`, `Save as Markdown note`. A reference output is explicitly the author's result, **not an execution result from the student's query**. A learner can inspect a rubric: retained rows, correct counts, NULL behavior, ties and ordering. Accept logically equivalent query approaches in the explanation; no string-equality grading.

Mobile order: prompt → schema/fixture disclosure → query field → comparison/reference → explanation. Use 16px input text and a useful visible textarea height; preserve native Tab focus traversal rather than trapping the keyboard as an editor. Code/results can scroll in a named local region when intrinsically wide, but the page/actions cannot overflow. No Monaco, terminal emulator, resizable-pane dependency or fake latency animation.

05B is not a SQL runner prerequisite: richer saved flags/links and actual query execution are independent decisions. The later runner design and its security gate are in section 11.

## 8. Visual system and responsive specification

Use the actual project tokens, not a remembered or newly dealt theme:

| Role | Existing source value / rule | Proposed use |
| --- | --- | --- |
| Canvas | `--background: #f5f6f2` | Continuous workspace background. Reference HTML's older canvas differs; current source wins. |
| Navigation | `--sidebar: #12221c`, `--primary: #c6f36d` | Existing sidebar and lime active Core CS entry; not large lime curriculum surfaces. |
| Content/ink | `--card: #fff`, `--card-border: #e1e8df`, `--foreground: #18211c`, `--text-secondary: #607364` | One restrained article/list containment layer, thin rules, readable secondary text. |
| Primary action | `--primary-dark: #193326` | One dark-green primary action recipe per screen/dialog. |
| Type | Bundled Inter; approved Georgia italic emphasis | Inter for technical content/control labels. Serif only for restrained existing-style editorial emphasis, never code/data labels. |
| Spacing | Existing 4/8/12/16/24/32px tokens, `--radius: 12px` | 24–32px desktop content padding, 16px phone gutters, 8–12px control gaps; no large marketing-section whitespace. |

Proposed new-screen scale: page title about 32–40px desktop / 28–32px phone; article headings 22–26px; reading prose 16px at about 1.65 line height; item titles 15–16px; essential metadata 12–14px. This is scoped Core styling, not a global typography rewrite. Use existing mono code styling only for code. Keep long titles natural and allow around 40% longer labels without overlap.

| Widths to verify | Layout rule |
| --- | --- |
| 1280 / 1440 / 1600 | Preserve 250px sidebar/78px topbar. Subject/reader can use an approximately 216px internal topic rail plus a min-width-zero main column. No third rail competing with reading measure. |
| 1024 | Respect existing shell behavior; collapse the internal topic rail if the actual content container is too narrow. Never assume viewport width equals space after the global sidebar. |
| 768 | Existing mobile navigation remains. One main column, topics in a disclosure; no two narrow prose columns. |
| 320 / 360 / 390 / 430 | Full-width study rows, compact subject chooser, visible search, readable wrap, 44px targets and one reserved session footer. |

Use content-aware/container constraints inside new Core components and retain existing shared breakpoints. Do not replace the app's breakpoint system with Hallmark's marketing defaults. Scope new CSS under Core classes; no global overflow clipping to disguise defects, stacked sticky headers or hover-only access. Motion is limited to existing hover/focus feedback, with reduced-motion support; no entrance choreography, gradients, stock illustrations or glowing cards.

## 9. Integration and truthful progress

### 9.1 Existing tasks: supported now, UI integration proposed

An explicit `Add study task` action opens the existing `TaskDialog`, proposed to gain optional **creation-only** initial values. Defaults: a short item-based title, category `Core CS`, `problemId: null`, and a valid canonical lesson URL when available. Do not pass a fabricated existing `StudyTask` just to prefill a creation form. Existing callers and edit semantics remain unchanged.

Task URLs currently require absolute HTTP(S), not `/core-cs/...`. Resolve whitelisted lesson paths against the existing configured canonical application origin. Preserve its HTTPS/loopback rules; do not import server-only Supabase request code into client components. If no suitable canonical origin exists, offer a task without a link rather than saving a preview/LAN/localhost address into a real cloud account. Isolated local tests may intentionally use loopback URLs. Do not hardcode the production domain or change Auth configuration.

Save through scope-bound `useWorkspace().dispatch`, the existing expected-version contract and `workspace_save_task`. New IDs stay stable on retry; failure/conflict retains the form. Task completion/undo/deletion stays in the established Dashboard workflow for 05A, not a second task engine inside Core CS. Core completion does **not** start the DSA revision scheduler, increment solved totals or advance the weekly DSA goal. Its normal task event contributes to existing study activity/streaks.

### 9.2 Existing Markdown notes: one system, honest association limits

`Create study note` uses the existing `newNote(mode)`/`NoteEditor`/`useNotes` path with `linkedProblemIds: []`. A small optional composer-seed enhancement may prefill the item title and a **visible, editable** canonical source link when the user explicitly creates a note. Preserve existing documents verbatim; do not insert metadata into old Markdown or automatically copy the full curriculum answer.

Canonical absolute links matter here too: the current Markdown sanitizer rejects relative URLs. A normal Markdown link is human-readable provenance, **not a structured association**; do not parse it to reconstruct bookmarks/progress or display a “linked notes” badge.

05A offers Notes Library and explicit new-note/reader actions. Saved general notes are searchable by their actual title/content; the Core screen does not infer topic ownership from name matches. Open `/notes/<uuid>` in the existing Focus Reader without passing a Core ID as `from`. Its present safe return is Notes Library; opening resources in a new tab retains the Core session. There is no new notes editor, Markdown database, note copy or fabricated automatic related-note lookup.

05B adds owner-aware Core associations to the **same** documents and a typed, validated `fromCore` return convention. Existing DSA `from` behavior remains intact; unknown Core origins fall back to Notes Library, never an arbitrary return URL.

### 9.3 What may be displayed as progress

| Indicator | 05A source of truth | Honest interpretation |
| --- | --- | --- |
| Available study items | Published content manifest | Curriculum size, not personal achievement. |
| Assessed this session | Unique IDs in the in-memory rating map | Session work only; repeating an item does not inflate it. |
| Can explain / Partly / Needs practice | Explicit self-assessment after comparison | User's judgment, not measured correctness or retention. |
| Core CS tasks completed today | Confirmed current `workspace.tasks` where category is Core CS and `completedOn` is today | Retained task-list activity, not distinct concepts learned. Label its basis. |
| Global activity/streak | Existing event calculations | Only actual existing task completions contribute; opening/revealing/rating does not. |
| Saved / Needs practice counts | Unavailable until 05B | Do not substitute local flags or infer them from notes/tasks. |
| Subject completion/mastery percentage | Not available | Do not display a fabricated bar or derive it from opens/time spent. |

Important limitation: `StudyEvent` does not retain task category, and task deletion preserves its event. Therefore 05A cannot reliably derive lifetime Core CS history or per-subject totals by joining only current tasks, parsing labels or guessing from IDs. Deleting/reclassifying a retained task can change a current-list summary without erasing global historical activity. Display no all-time Core counters. Loading/error is not zero; personal indicators wait for a complete verified snapshot.

## 10. State and persistence: explicit migration decision

### 10.1 05A — no database or stored-workspace schema change

```mermaid
flowchart LR
  C[Versioned read-only Core curriculum] --> B[Browse / learn / SQL reference]
  C --> R[In-memory recall session]
  R --> A[Session-only self-assessment]
  B --> T[Explicit Core CS task form]
  R --> T
  B --> N[Existing general Markdown editor]
  T --> W[Existing workspace store + task RPC]
  N --> D[Existing notes store + note RPC]
  W --> P[Fresh: account-owned Supabase]
  D --> P
  W --> L[Demo: existing local adapters]
  D --> L
```

Only public filter/topic selection belongs in the URL. Keep scratch answers, query drafts, revealed state and ratings in a Core-scoped client session keyed to account scope and workspace mode. Clear them on sign-out/account/mode changes. Do not put private scratch text into query strings, analytics, localStorage, auth metadata or the cloud-view key. Session closure/refresh loses these drafts, stated before starting; only explicitly saved notes/tasks survive.

Small pure traversal helpers in `features/revision/session.ts` can be reused for start/current/skip/revisit through an adapter using published, unassessed IDs as its eligible set. Core ratings remain a separate **ephemeral presentation map**, not durable progress; do not call the DSA confirmed-review mutation to record an assessment. Do not reuse `useReviewSession`, which embeds solve/date/scheduler eligibility. No new scheduler or background polling is needed. Task saves continue to use the actual local date at submission, not a UTC substring or the time the recall session began.

Personal notes/tasks retain immutable per-operation verified credentials, account/mode abort guards, transactional writes, account watermark/CAS and confirmed success. Keep drafts on failure, require refresh after uncertain outcomes and never auto-retry a write. Demo uses existing isolated browser adapters and must never upload its sample activity. A Demo local-storage warning is not a successful durable save. Content remains the same shared curriculum, while personal overlays remain private.

### 10.2 Feasibility matrix

| Capability | Existing contracts sufficient? | Decision |
| --- | --- | --- |
| Browse/read/recall with temporary assessments | Yes; ordinary UI state and static content | 05A, no migration. |
| Save general notes and unlinked Core CS tasks | Yes; existing account-owned rows/RPCs | 05A; small backward-compatible UI prefill adapters only. |
| Cross-device per-item bookmark/difficulty | No generic owned preference target exists | Needs an approved additive domain/database contract, not assumed necessary for 05A. |
| Automatic many-to-many Core note links | No; current links have DSA-only FKs | Needs approved Core association support. |
| Durable per-item recall history/coverage | No Core event identity/reference exists | Needs an explicit typed event extension, not counters in component state. |
| Core spaced-repetition due queue | No; current eligibility requires a DSA solve | Separate future design approval; reuse one scheduling engine, not the DSA eligibility rule. |

Never put Core IDs in `curated_problem_ids`, invent `custom:<uuid>` DSA records for concepts, encode hidden state in Markdown, use profile/Auth metadata as a preparation database, or add personal bookmarks to the presentation-only cloud-view cache. Each would compromise semantics, validation or portability.

### 10.3 05B — smallest justified durable flags and note links, if approved

This is a **proposed additive migration boundary**, not migration SQL or permission to deploy. Flags alone need the first two logical relations; structured note links add the third:

| Proposed relation | Purpose / integrity |
| --- | --- |
| `core_study_item_ids` | One shared ID/version registry seeded deterministically from the published manifest; no duplicate prose and no additions to the 370-DSA registry. Ordinary clients cannot edit it. |
| `core_item_preferences` | `(user_id, core_item_id)` key, explicit `bookmarked` and `needs_practice` flags, server timestamp; FKs to owner profile and Core registry. These are preferences, not progress counters. |
| `note_core_item_links` | `(user_id, note_id, core_item_id)` uniqueness; composite owner/note FK plus Core registry FK. Many notes per item and many items per note; unlink removes only the association. |

Private tables require owner RLS for each supported operation, UPDATE USING/WITH CHECK, minimal column grants, immutable ownership and account-watermark participation. No service-role browser client, security-definer bypass or unrestricted RPC. New writes must preserve the same lock/version/confirmed-receipt guarantees as existing writes. Batch loads under the existing account controller/version protocol, never a query per row or a second personal progress cache.

Extend typed domain schemas, mappings, generated database types, cloud reads, the account controller and Demo schema deliberately. Backward-compatible loaders must preserve old workspace versions, original notes, IDs and missing new fields. A versioned Demo-note metadata upgrade needs explicit round-trip/rollback tests; an old client must not silently strip new associations. This effort is larger than three CREATE TABLE statements.

Use versioned, scoped flag/link mutations and a compatible note-save contract. New link-only edits must CAS-update the parent note in the same transaction. Old DSA-only note saves must not erase Core links, old clients must remain supported during rollout, and deletion of a note may cascade only its own associations. A typed Core return origin is validated against the catalog and never grants note access. No source text is migrated into a second note system.

Retired content needs tombstones/explicit unavailability, not silent deletion of preferences/links or regeneration of IDs. A changed explanation can show a content-version notice; do not reset history or pretend an old assessment covers newly added material.

### 10.4 05C — persistent recall and scheduling, later ADR

If requested later, first specify what an intentional Core study/review event means. Extend the **one authoritative activity history** with typed Core references/kinds; do not fabricate DSA solves or introduce a parallel history/counting engine. Keep DSA totals/weekly goals unchanged and explicitly update activity breakdowns that currently enumerate only three event kinds.

Reuse the existing local-date/interval calculations, extracting domain-neutral scheduling primitives only with regression coverage. Core first-study eligibility is distinct from “previously solved DSA”; adaptive confidence scheduling is not implied. An ADR must compare typed-target evolution of current schedule records against separate Core schedule records using the same engine. Current problem-keyed PK/FKs mean this is not a UI-only change. Do not select or implement broad schema generalization merely because it might be useful someday.

## 11. Safe SQL execution feasibility

### Options and recommendation

| Option | Feasibility and trade-offs | Phase decision |
| --- | --- | --- |
| Manual write/predict/compare | Existing textarea/Markdown/table UI; no execution, extra service or engine dependency. Cannot auto-grade arbitrary SQL. | Ship in 05A with honest labels. |
| Browser SQLite/WASM in a dedicated worker | Feasible for an approved SQLite subset and small fixtures, subject to dependency/license/CSP/performance review. SQLite semantics differ from PostgreSQL; label them. | Preferred bounded runner spike, not assumed safe or installed now. |
| Browser PostgreSQL/WASM | Potentially closer dialect fidelity, but download/init/memory/feature support must be measured. No payload or performance figures are claimed here. | Compare in the same spike if PostgreSQL fidelity is essential. |
| Generic SQL RPC against Supabase / app database | Connects untrusted learner queries to real application infrastructure. A SELECT prefix or read-only user is not a complete sandbox. | Reject. |
| New server-side disposable SQL service | Requires a separate threat model, roles, network/filesystem/function isolation, quotas, cancellation and hosting approval. | Out of MVP; not a reason to change the existing backend. |

### Required gate before any future Run button

1. Only synthetic, versioned teaching data; never copy profiles, progress, notes or credentials. No Supabase connection, JWT or application client enters the runner.
2. Isolate engine execution from UI, enforce single-flight runs and a hard parent-controlled timeout/worker termination. A worker alone is **not** a network-security boundary; its origin/CSP and permitted host APIs need deliberate isolation. Do not weaken site-wide CSP for convenience.
3. Use engine-level authorization/read-only restrictions and an allowlisted teaching subset. Reject file/extension access, ATTACH/COPY/export, unsafe functions and writes as applicable to the chosen engine. Parser checks supplement these controls; `startsWith('SELECT')` or a semicolon regex cannot secure arbitrary SQL/CTEs.
4. Reset a fresh in-memory fixture for each run. Cursor/step execution must bound rows and output bytes before materializing huge results. Limit input and concurrent runs; test recursive queries, cross-join explosions and expensive sorts before relying on timeouts. Browser worker memory is not automatically a hard per-run memory quota.
5. Proposed spike budgets: 2-second wall-time cancellation, 500 displayed rows, 1 MiB result transfer and a modest query-length cap. These are **requirements to validate**, not proven guarantees. If resource isolation cannot satisfy them reliably, do not ship execution.
6. Compare typed row multisets with multiplicity/NULL semantics when order is unspecified; compare ordered rows only when the prompt requires ordering. Specify output columns. Accept equivalent queries, not matching SQL strings. Test additional fixtures to catch hardcoded answers and duplicate/tie mistakes.
7. Distinguish compile/query errors, wrong results, timeout/cancel and successful checks. A correct result on defined fixtures is not proof of universal query equivalence. Editing a query invalidates its previous result; stale worker responses cannot mark a new query or another account's session successful.

The eventual UI must name its engine/version/subset and make Clear/Reset/Cancel understandable. Saving a query uses the same explicit Markdown-note workflow, not a second SQL draft database. No paid execution service, embedded unverified practice site, remote iframe or new database provider is a hidden prerequisite.

## 12. Reuse and proposed implementation boundaries

These are **future changes only**, to begin after design approval from then-current `origin/main`; no Phase 05 implementation branch exists from this planning task.

| Reuse | Adaptation / boundary |
| --- | --- |
| `WorkspaceShell`, Sidebar, Topbar, navigation registry | Preserve shell; add only Core-specific nested route recognition and breadcrumbs. |
| Existing `.page-head`, `.panel`, buttons, chips, spacing/color tokens | Scoped `core-cs.css`; no global redesign or new theme. |
| `Dialog` and mobile Revision body/footer pattern | Recall presentation/focus management; not `workspace_complete_review` or its DSA hook. |
| Generic functions in `features/revision/session.ts` | Traversal/dedup/skip adapter only, not durable review completion semantics. |
| `MarkdownView`, heading/outline helpers, existing code-copy UI | Original explanation rendering with unique per-block anchor prefixes. Trusted diagrams rendered separately. |
| `NoteEditor`, `newNote`, `useNotes`, composer | Existing general notes with optional explicit draft seeding; no new editor/storage. |
| `TaskDialog`, `useWorkspace`, task RPC/controller | Optional create defaults; existing task lifecycle/confirmed save behavior unchanged. |
| Existing Vitest/Playwright/axe/isolated cloud fixtures | Add focused content, UI and integration tests; preserve existing assertions. |

Suggested 05A additions are small and feature-scoped:

```text
src/app/(workspace)/core-cs/
  page.tsx                       overview
  [subject]/page.tsx             topic/item browser
  [subject]/[item]/page.tsx       study reader / SQL item
  recall/page.tsx                validated public session selection
src/data/core-cs/                manifest, original subject content, teaching fixtures
src/features/core-cs/            content validation, selectors, ephemeral recall adapter
src/components/core-cs/          overview, browser, reader, recall, SQL comparison UI
src/styles/core-cs.css           new-screen-only rules
```

No new `/notes` or `/revision` replacement, backend API, ORM, state library or application database types are needed for 05A. Do not duplicate the same URL in both workspace and reader route groups. Keep code/server boundaries compatible with the installed Next.js docs; no unreviewed raw Markdown import loader or executable MDX dependency. Keep manifest validation/pure selectors unit-testable rather than putting everything in one client page.

## 13. Implementation phases and acceptance criteria

### 05.0 — this planning task

Deliver this document only. Scope-review the Git diff and validate illustrative examples/links where practical. Do not claim a render audit, new application test run or verified publication bank. Stop for owner review.

### 05A — smallest useful release, after explicit approval

1. **Content slice first:** author/review the proposed starter items across all five subjects, supported diagrams and SQL fixtures. Acceptance: stable manifest IDs, complete rubrics/caveats/sources, correct example outputs and no unpublished placeholders in counts/navigation. Reduce inventory rather than publish weak material.
2. **Overview/browser/reader:** replace Core placeholder only; implement the route and visual specification. Acceptance: deep links, Back/Forward, search/filter/empty/not-found states, Core nav highlighting and usable reading at all nine widths; other routes unchanged.
3. **Recall:** implement answer-hidden sessions and explicit, scoped temporary assessment. Acceptance: skip/open/reveal/close never writes; unique assessments, understandable scratch loss, no solution leakage, focus trap/return, persistent mobile footer and complete scroll access.
4. **SQL and integrations:** implement manual comparison and existing note/task entry points. Acceptance: no fake execution/correctness message; correct fixture/reference output; explicit saves persist on refresh/another authenticated browser; failed/uncertain writes do not claim success; Core task completion changes activity but not DSA solves/goals/revisions.
5. **Regression/review:** complete the verification below and owner visual/content review. Acceptance: green existing CI, all applicable local suites, no original data/canonical-ID changes and no unauthorized hosted/deployment actions.

### 05B — durable organization, only if separately approved

Owner chooses flags-only or flags plus structured Core note links. Review a small additive schema/domain ADR before implementation. Acceptance: exact Core registry parity; ordinary A/B/anonymous direct-API isolation; owner-aware note associations and unlink preservation; account watermark/CAS and old-client compatibility; Demo version compatibility; confirmed flags/links survive refresh and cross-browser access. No mastered percentages or new scheduler are part of this phase.

### 05C — optional later work, independent gates

Persistent Core recall/scheduling needs the event/eligibility ADR in section 10.4. SQL execution needs the separate threat-model/resource/dialect spike in section 11. Do not bundle them into one “complete Phase 05” rewrite. Broader curriculum, cross-subject interview simulations and richer explanations follow demonstrated learning needs; AI grading, notifications, gamification, social features and analytics remain out of scope.

## 14. Accessibility, testing and evidence requirements

### During implementation, not claimed as completed by this plan

- **Content/unit:** unique/stable IDs, valid prerequisites/cross-links/aliases, reviewed-only publication, source/fixture completeness, safe Markdown, all reference outputs and NULL/duplicate/tie edge cases. Search normalization, ordering, no-match filters, unique session ratings, skip/revisit and reveal transitions. No assessment may dispatch DSA progress.
- **Integration:** real local account-owned task/note saves, version conflicts, uncertain outcomes, double submits, sign-out/account/mode changes during pending saves, draft retention and private snapshot clearing. Confirm existing task event IDs, undo/deletion semantics, Markdown fidelity and Demo independence. No service-role client proves isolation.
- **Browser journeys:** choose OS/topic → study → recall without answer → reveal → self-assess → skip → close; create a Core CS task and original note through existing dialogs; complete/undo task on Dashboard and check unchanged DSA totals/revision queue; refresh and access saved notes/tasks in a second browser. Verify that session-only ratings do not pretend to persist. Exercise all five subject/deep links and SQL manual comparison.
- **Accessibility:** semantic headings/landmarks, real links/buttons, labeled disclosures/selects/textareas and radiogroups, no color-only ratings, visible instant focus, useful announcements and no nested-dialog focus traps. Measure actual non-overlapping 44px hit rectangles. Check reveal contents are absent from the accessible reading order until requested. Do not force keyboard shortcuts or hijack textarea Tab.
- **Responsive:** screenshots and overflow checks at 320/360/390/430/768/1024/1280/1440/1600px; long titles/terms, 200% zoom/reflow where practical, text-only scaling, reduced motion, short viewport/on-screen-keyboard conditions and safe areas. Check schema/result/code local scrolling without hiding page actions. Screen readers receive equivalent diagram meaning and real table headers/captions.
- **Contrast:** measure computed text/focus/control values by role and state (normal text 4.5:1, relevant large text/UI indicators 3:1). Hallmark static color matches are not a verified WCAG verdict. Use axe plus keyboard/manual reading checks; do not claim complete accessibility from automation alone.
- **Future 05B:** add generated-type drift, catalog seed parity, pgTAP constraints/grants/RLS, normal-JWT API ownership attacks, concurrent updates, old/new client note-save compatibility and Demo migrations. Never point fixtures at hosted projects or run a database reset as verification/deployment.

Run existing commands when implementation is authorized:

```sh
npm ci
npm run lint
npm run typecheck
npm test
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
npm run test:cloud
npm run test:e2e
npm run build
PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e
```

Use isolated loopback build configuration for production-mode browser tests per [mobile UX verification](mobile-ux.md) and [cloud persistence](cloud-persistence.md), not a hosted `.env`. `test:cloud` uses actual local GoTrue/PostgREST; browser fixtures use an Auth protocol double with real local database writes. CI currently runs npm ci/lint/typecheck/unit/catalog checks/build, **not browser/cloud suites**. Content validation can be a unit test covered by existing CI; any future workflow expansion needs separate review. Check the actual PR's CI result before recommending a merge. Store screenshots/traces under ignored paths; report skipped/unavailable checks honestly.

### Planning evidence and source-review boundary

- Hallmark v2.0.0 was read from the installed project skill, including app-screen/harness, responsive, interaction, brand-truth and gate guidance. No skill reinstall, new theme, CSS stamp, image generation or fabricated linter score was produced.
- Inspected approved local reference PNGs and actual source tokens; no production-site fetch or hosted Supabase call was needed. This is a conceptual design review, not a measured audit of screens that do not exist yet.
- Retrieved relevant official PostgreSQL 17 [table-expression source](https://raw.githubusercontent.com/postgres/postgres/REL_17_STABLE/doc/src/sgml/queries.sgml) and [index introduction source](https://raw.githubusercontent.com/postgres/postgres/REL_17_STABLE/doc/src/sgml/indices.sgml), plus the TypeScript Handbook [class/interface cautions](https://raw.githubusercontent.com/microsoft/TypeScript-Website/v2/packages/documentation/copy/en/handbook-v2/Classes.md), on 1 November 2026. Read excerpts support the noted join/index/interface distinctions; they do not verify the full proposed curriculum.
- Linux's official [memory-concepts source](https://raw.githubusercontent.com/torvalds/linux/master/Documentation/admin-guide/mm/concepts.rst) returned HTTP 429 in this environment and was **not reviewed**. OS publication needs a further primary-source/technical review, including process/thread APIs, not just a memory chapter.
- Named CN review sources are RFC 9293 (TCP), RFC 9110 (HTTP semantics), RFC 8446 (TLS 1.3), RFC 9114 (HTTP/3), and RFC 1034/1035 (DNS). These are proposed editorial references, **not documents retrieved or verified during this task**. Review the relevant sections and errata before publishing the corresponding answers.
- Local, planning-only checks completed: all 26 unique relative repository links resolve; all 14 fenced blocks balance; 12 SQL assertions passed in in-memory SQLite 3.53.3, covering reference outputs, NULL/count behavior, second-rank ties, all-NULL/single-salary cases, additional empty departments and an empty employee table. The TypeScript example passed strict TypeScript 6.0.3 checking and recorded exactly the expected message when executed. No example files, dependencies or application data were created.
- Those checks validate illustrative examples only, not an installed SQL runner, PostgreSQL behavior, hosted infrastructure or a substitute for editorial review. Application lint/typecheck/unit/build, CI, browser and database suites were **not rerun for this documentation-only task**; no new application test pass or accessibility/render certification is claimed.

## 15. Hallmark evaluation of the proposed experience

Review posture: **existing-brand app screens**, not a landing-page theme build. The defining object is the recall-before-reveal explanation/rubric, supported by a curriculum and realistic query data. Do not turn this into a hero, four fabricated mastery cards and a generic question table.

| Hallmark lens | Design decision / weakness addressed | Implementation proof still required |
| --- | --- | --- |
| Purpose and hierarchy | Overview chooses a subject/task; reader explains; session recalls; SQL compares. Each screen has one primary job instead of competing dashboards. | Squint/read-through test with new-student and returning-student tasks. |
| Earned app familiarity | Reuse sidebar/topbar, row anatomy, original notes and task dialogs. Collapse the internal topic rail before prose becomes cramped. | Desktop reference comparison and all-width reflow. |
| Truthful product state | No “Run,” “Saved,” “mastered” or due counts without the corresponding capability/receipt. Split 05A from persisted 05B flags. | Real failed-save/uncertain/reconciliation tests and copy review. |
| Density and finish | Readable 16px prose, 12–14px metadata, 44px actions, restrained containment; no repeated promotional banner. | Computed bounds/contrast, long-text and keyboard checks. |
| Reveal and active recall | Learn and Recall are distinct; solution stays hidden only in recall, then rubric supports a self-report. | Accessible-tree leakage, focus and repeated-assessment tests. |
| Interaction states | Content, personal overlays and SQL have separate states; a network failure is not zero knowledge. | Loading/empty/error/full and saving/conflict/offline/uncertain captures. |
| Authentic material | System diagrams, original code and defined SQL rows, not decorative stock art or invented user statistics. | Diagram text alternatives and correct fixture outputs. |
| Restraint | No new design system, AI, notifications, broad scheduler refactor or execution service in the smallest release. | Final diff/scope review. |

Three proposal risks were resolved in this design: a combined learn/recall surface could reveal answers prematurely; “Saved” without a valid Core persistence target would be misleading; a decorative Run button could falsely imply execution. Separate modes, explicit persistence gates and manual SQL comparison address those issues before code is written.

Keep the project's Inter/Georgia, forest/lime/off-white, approved serif emphasis/eyebrow conventions and existing app spacing when Hallmark house preferences disagree. Do not apply an 80-word marketing screen budget, replace Radix with another dialog system, force theme breakpoints or add global `overflow-x: clip` merely to satisfy its rules. Hallmark's render/static gates cannot certify this Markdown wireframe; run an app-scoped evaluation against the real new routes only after implementation. No “0 FAIL,” screenshot approval or accessibility certification is asserted here.

## 16. Risks, open decisions and owner approval checklist

| Decision or risk | Recommended resolution before implementation |
| --- | --- |
| Are durable Saved/Needs practice flags essential on day one? | Approve 05A alone, or explicitly authorize 05B's small additive contract. Never pretend the zero-migration option includes them. |
| Who technically reviews and licenses original content? | Name a reviewer/process and choose the curriculum license. Draft examples must not acquire invented reviewer names or dates. |
| PostgreSQL authoring versus SQLite execution | Approve PostgreSQL-first manual exercises now. Require a measured, labeled dialect/isolation spike before any runner. |
| OOP language breadth | TypeScript-first with explicit Java/C++ comparisons; add full language variants only when author/reviewer capacity exists. |
| Personal progress expectations | Approve session-only assessments and current-list task indicators; no subject mastery percentage or cross-browser recall resume in 05A. |
| Canonical task/note URLs across preview/dev/production | Use existing validated app-origin configuration and known routes; missing origin means no auto-generated persistent link. No new environment/config change is authorized by this plan. |
| Nested routes regress navigation | Add Core-only route recognition and test sidebar/topbar/Back behavior; keep unrelated placeholders unchanged. |
| B widens data contracts | Review RLS, watermark/CAS, old note-save behavior, Demo versioning and rollback as one contract, not isolated table additions. |
| Curriculum changes after flags/history exist | Permanent IDs, version notices and retained unavailable references; no automatic history deletion/backfill. |
| Mobile explanation and SQL density | Reading measure, rail disclosure, equivalent diagram text and independent bounded code/result scrolling; verify on actual devices later. |

**Approval requested:** accept the five-subject curriculum direction, six screen designs and 05A boundary; choose whether 05B organization is deferred; confirm the initial SQL dialect/OOP language and content-review ownership. These defaults allow an implementation task to start without another broad discovery phase, but do not authorize one now.

**Smallest genuinely useful first release:** publish a small, reviewed set across the five subjects, make each concept explainable with an example, provide answer-hidden recall and honest SQL comparison, and let students deliberately save their next study task and original notes through the systems they already use. Earn durable concept tracking and query execution with explicit requirements and integrity/security review, rather than hiding a backend expansion inside a question-bank screen.
