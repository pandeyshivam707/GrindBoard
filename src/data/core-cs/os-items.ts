import { learningPreview, reference } from "./authoring";

const textbook = (section: string) =>
  reference(
    "Operating Systems: Three Easy Pieces",
    "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    section,
    "Online textbook; conceptual OS model",
  );

export const OS_EXPANSION = [
  learningPreview({
    id: "core:os:context-switching",
    subject: "os",
    topicId: "processes",
    subtopicId: "context-switching",
    slug: "context-switching",
    order: 1,
    title: "Context switching and scheduling",
    objective:
      "Separate choosing the next runnable task from transferring execution to it.",
    prompt:
      "What happens during a context switch, and how is that different from a scheduling decision?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: ["Processes, threads and per-thread execution state."],
    prerequisiteIds: ["core:os:process-thread"],
    shortAnswer:
      "Scheduling chooses which runnable execution context should run; a context switch carries out a transfer by saving enough state of the outgoing context and restoring the incoming one. The saved state includes registers and a continuation point such as the program counter. Blocking, preemption and voluntary yielding can lead to a switch, but entering the kernel does not automatically mean another task runs. The precise work depends on the architecture, OS and whether address spaces change.",
    explanationMarkdown: `### Policy and mechanism do different jobs
A **runnable** task can execute when a processor is available. A blocked task is waiting for something, such as I/O, and is not simply another ready candidate. The scheduler applies a policy to runnable tasks; context-switch machinery performs the actual transfer. This article discusses OS-scheduled tasks, not a promise that every language-level coroutine is an OS thread.

### Save a continuation, not an entire program
Registers hold current execution values, while the program counter identifies the continuation point. The kernel keeps the required scheduling/execution state so a task can resume rather than restart. A process's entire heap is not copied just to switch execution. A different process may require changing address-space context; threads sharing an address space can avoid some of that work.

### Why execution changes hands
A running task might block while waiting for input, yield voluntarily, or be preempted. An interrupt or system call transfers control to kernel code, but the kernel can return to the same task. A **mode transition** and a **task switch** are different events.

### Discuss costs without inventing measurements
Saving/restoring state and changes in cache/TLB behavior can add overhead. TLBs cache address translations; architecture features can preserve tagged translations across some switches. Neither “every switch flushes everything” nor a universal microsecond cost is a sound answer. Measure the actual workload if a performance claim matters.`,
    workedExamples: [
      {
        title: "Resume rather than restart",
        diagram: null,
        markdown: `Conceptual trace, not a measured kernel trace:

| Step | Execution | What is retained |
| --- | --- | --- |
| 1 | Thread A runs, then blocks for input | A's registers and continuation |
| 2 | Scheduler selects runnable B | B's saved context is restored |
| 3 | Input makes A runnable again | It may wait before being selected |
| 4 | A is selected | A resumes its continuation, not program entry |

Becoming runnable does not necessarily mean immediate execution. A scheduler can choose another eligible task first.`,
      },
    ],
    misconceptions: [
      {
        claim: "Every system call switches to another process.",
        correction:
          "A system call enters kernel mode; the same task may continue afterward.",
      },
      {
        claim: "The scheduler and context switch are the same thing.",
        correction:
          "The scheduler selects a task; switching is the mechanism that transfers execution.",
      },
      {
        claim: "A context switch copies the whole process memory.",
        correction:
          "Execution and address-space state are managed; the whole heap is not copied simply to switch tasks.",
      },
    ],
    recallChecklist: [
      "Distinguish runnable from blocked.",
      "Explain policy versus mechanism.",
      "Name saved execution state and a reason for switching.",
      "Separate a mode transition from a task switch.",
    ],
    followups: [
      "Why might switching between address spaces differ from switching threads in one process?",
      "Which measurements would you collect before blaming context switches for poor throughput?",
    ],
    relatedIds: ["core:os:process-thread", "core:os:virtual-memory"],
    sources: [
      textbook("CPU Virtualization: Mechanisms; CPU Scheduling"),
      reference(
        "Linux man-pages: getrusage(2)",
        "https://man7.org/linux/man-pages/man2/getrusage.2.html",
        "Voluntary and involuntary context-switch counters",
        "Linux resource accounting",
      ),
    ],
  }),
  learningPreview({
    id: "core:os:race-conditions",
    subject: "os",
    topicId: "synchronization",
    subtopicId: "critical-sections",
    slug: "race-conditions",
    order: 2,
    title: "Race conditions, critical sections and mutexes",
    objective:
      "Protect a shared invariant with a complete, consistently used synchronization protocol.",
    prompt:
      "How can two increments lose an update, and what must a mutex protect to prevent that outcome?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: ["Threads can share mutable memory."],
    prerequisiteIds: ["core:os:process-thread"],
    shortAnswer:
      "A race condition makes an outcome depend on competing operations' timing. A critical section contains work that must preserve a shared invariant without conflicting interference. For a shared increment, a mutex protocol must protect the whole read-modify-write sequence, and every relevant access must follow the same protocol. Protecting only the final store is insufficient. Correct mutual exclusion does not by itself guarantee fairness, freedom from deadlock or correct application logic.",
    explanationMarkdown: `### State the invariant first
An **invariant** is a condition that should remain true at the boundaries of an operation. If two successful increments start from 4, the intended final count is 6. Reading, computing and writing are separate conceptual steps; the word “increment” does not make an ordinary shared variable atomic.

### Protect the operation, not just its last line
A **mutex** allows one owner at a time to enter protected work. The critical section must cover the state observation and the change that depends on it. All competing readers/writers that require this invariant must use a compatible protocol. A lock used by only one caller does not protect against callers that ignore it.

### Separate two kinds of language
The trace below is a conceptual interleaving, not executable unsynchronized C/C++. In C/C++, conflicting ordinary memory accesses without the required synchronization can be a **data race** and cause undefined behavior. A race condition is a broader design notion; not every timing-dependent application bug is a language-level data race.

### A lock is not a complete design
Release it on every appropriate control-flow path, avoid unnecessary blocking while holding it, and define an ordering if several locks are needed. A mutex need not guarantee that every waiter eventually wins. Atomic operations can fit some invariants, but replacing a multi-field protocol with a single atomic variable is not automatically correct.`,
    workedExamples: [
      {
        title: "Serialize the whole update",
        diagram: null,
        markdown: `Pseudocode; lock/unlock stand for a correctly implemented mutex, not a hand-written boolean spinlock.

\`\`\`text
lock(m)
  old = counter
  counter = old + 1
unlock(m)
\`\`\`

Starting at 4, A performs the protected operation and writes 5. B then reads 5 and writes 6. Without mutual exclusion, both could conceptually read 4 and write 5. Locking only around the write would still allow both to compute from the same stale observation.`,
      },
    ],
    misconceptions: [
      {
        claim: "Declaring shared data volatile makes the operation safe.",
        correction:
          "Volatile is not a universal mutual-exclusion mechanism. Its language-specific rules do not replace the required synchronization protocol.",
      },
      {
        claim: "Locking only the assignment prevents a lost update.",
        correction:
          "The observation and dependent update must be coordinated as one critical operation.",
      },
      {
        claim: "A mutex guarantees fairness and prevents deadlock.",
        correction:
          "Ownership excludes competing execution; liveness depends on additional ordering, scheduling and implementation assumptions.",
      },
    ],
    recallChecklist: [
      "State the shared invariant.",
      "Trace the stale read-modify-write interleaving.",
      "Identify the complete critical section.",
      "Explain why every relevant caller must cooperate.",
    ],
    followups: [
      "What changes when two related fields must be updated together?",
      "How can a lock be used correctly for safety but still cause poor liveness?",
    ],
    relatedIds: ["core:os:process-thread", "core:os:deadlock-starvation"],
    sources: [
      textbook("Threads: An Introduction; Locks"),
      reference(
        "The Open Group: pthread_mutex_lock",
        "https://pubs.opengroup.org/onlinepubs/9799919799/functions/pthread_mutex_lock.html",
        "Mutex ownership, blocking and return conditions",
        "POSIX.1-2024; language/runtime rules remain relevant",
      ),
    ],
  }),
  learningPreview({
    id: "core:os:deadlock-starvation",
    subject: "os",
    topicId: "synchronization",
    subtopicId: "liveness",
    slug: "deadlock-starvation",
    order: 3,
    title: "Deadlock versus starvation",
    objective:
      "Identify who cannot progress and which resource or scheduling rule causes it.",
    prompt:
      "How is deadlock different from starvation, and how does consistent lock ordering help?",
    level: "Applied",
    kind: "Compare",
    prerequisites: ["Mutual exclusion and blocking for a resource."],
    prerequisiteIds: ["core:os:race-conditions"],
    shortAnswer:
      "In deadlock, a set of participants cannot progress because of a circular dependency on resources or actions held by one another. In starvation, a participant can wait indefinitely while others keep progressing. In the usual reusable-resource model, mutual exclusion, hold-and-wait, no preemption and circular wait are necessary conditions for deadlock. Consistent global lock ordering can prevent circular wait in that model; it does not automatically provide fair scheduling or starvation freedom.",
    explanationMarkdown: `### Ask whether anyone else is progressing
**Deadlock** concerns a dependency cycle that cannot be resolved under the current rules. **Starvation** concerns indefinite denial to a participant, even though the system is doing useful work for others. **Livelock** is another distinction: participants can keep changing state or retrying without accomplishing their intended work.

### Understand the classic conditions
For ordinary reusable exclusive resources, the Coffman conditions are mutual exclusion (not freely shared), hold-and-wait (holding one resource while requesting another), no preemption (resources cannot simply be taken away), and circular wait. Preventing a necessary condition prevents deadlock within that model. Do not treat this as a substitute for analyzing every kind of distributed dependency.

### Break a cycle deliberately
A global acquisition order, such as always taking L before R, rules out the two-lock cycle below if every participant follows it. Releasing resources before waiting or redesigning ownership can also change the conditions. A timeout can detect or interrupt a wait, but a retry strategy still needs a progress argument.

### Fairness is a separate question
A low-priority task can starve while higher-priority work repeatedly runs. Fair queues or priority aging can help under their scheduling assumptions. Never claim that arbitrary locking or retries guarantee every task will finish. Safety of shared state and eventual progress are distinct properties.`,
    workedExamples: [
      {
        title: "A dependency cycle and a separate starvation case",
        diagram: null,
        markdown: `Conceptual wait graph:

\`\`\`text
A owns L, waits for R (owned by B)
B owns R, waits for L (owned by A)
A -> B -> A
\`\`\`

Neither releases its lock under these rules. If both must acquire L before R, B cannot reach the state of owning R while A owns L.

Contrast a queue that always selects newly arrived high-priority work: an older low-priority task might never be selected even while other tasks complete. That is starvation, not this two-lock deadlock.`,
      },
    ],
    misconceptions: [
      {
        claim: "Any long wait is deadlock.",
        correction:
          "A slow but progressing operation or a starved task is not necessarily in a circular dependency.",
      },
      {
        claim: "Lock ordering guarantees fairness.",
        correction:
          "It addresses circular wait; it does not by itself control which waiter or runnable task is selected.",
      },
      {
        claim: "Timeout and retry always solve liveness.",
        correction:
          "Participants can repeatedly collide or exhaust resources. Progress needs an explicit strategy and assumptions.",
      },
    ],
    recallChecklist: [
      "Distinguish deadlock, starvation and livelock.",
      "Draw the two-lock wait cycle.",
      "Explain which condition lock ordering breaks.",
      "State the limits of a fairness claim.",
    ],
    followups: [
      "What happens if one caller ignores the global lock order?",
      "Can a system be free of deadlock and still have poor fairness?",
    ],
    relatedIds: ["core:os:race-conditions", "core:os:context-switching"],
    sources: [
      textbook("Concurrency Bugs; Locks"),
      reference(
        "Linux kernel locking documentation",
        "https://docs.kernel.org/locking/lockdep-design.html",
        "Lock dependency chains and deadlock detection",
        "Kernel lockdep design; implementation-specific reference",
      ),
    ],
  }),
  learningPreview({
    id: "core:os:virtual-memory",
    subject: "os",
    topicId: "memory",
    subtopicId: "paging",
    slug: "virtual-memory",
    order: 4,
    title: "Virtual memory and page faults",
    objective:
      "Trace address translation without treating every translation miss as disk I/O.",
    prompt:
      "How does a virtual address reach physical memory, and why does a page fault not always mean reading from disk?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: [
      "Processes have address spaces; memory is addressed in bytes.",
    ],
    prerequisiteIds: ["core:os:process-thread"],
    shortAnswer:
      "Virtual memory lets execution use an address space mapped to physical memory under OS-managed permissions. In a paged system, translation combines a virtual page's mapped physical frame with the address's page offset, often accelerated by a TLB. A page fault transfers control to the OS when an access cannot be completed normally. A valid demand fault might allocate a zero-filled page, load file data or handle copy-on-write; an invalid or forbidden access can instead fail. A TLB miss alone is not necessarily a page fault.",
    explanationMarkdown: `### Translate a page number and an offset
A **page** is a fixed-size unit in the assumed translation scheme; a **frame** is a corresponding unit of physical memory. The virtual page number selects mapping/permission information, while the offset identifies a byte within that page. Actual page sizes, table structures and address widths vary by architecture.

### Cache translations, not application values
A **TLB** caches address translations. If an entry is absent, hardware or software can walk the page-table structures, depending on the architecture. A successful walk can fill the TLB without fetching data from a disk or invoking a demand-page fault.

### Classify a fault before predicting work
An access to a valid but not-yet-backed anonymous page may be satisfied with zero-filled memory. A file-backed page may require obtaining file data, possibly already cached. Copy-on-write can require a private copy when a process writes. Conversely, an invalid mapping or disallowed access need not be repaired; the OS can report an access error to the process.

### Avoid the “extra disk RAM” definition
Virtual memory provides mappings, protection and address-space abstraction even when no swap is used. Mapping large address spaces does not promise unlimited physical capacity. Demand paging, backing storage and isolation are related mechanisms, not interchangeable definitions.`,
    workedExamples: [
      {
        title: "A small translation example",
        diagram: null,
        markdown: `Assume 4 KiB (4,096-byte) pages, a valid mapping and permission to read. These are illustrative addresses, not an actual machine trace.

\`\`\`text
Virtual address: 0x1234 = 4,660
Virtual page:   1
Offset:         0x234 = 564
Page-table mapping: virtual page 1 -> physical frame 0xA
Physical address: 0xA * 4096 + 0x234 = 0xA234 = 41,524
\`\`\`

If the mapping is valid but requires demand allocation, the OS may establish backing memory and retry the access. If permission is invalid, this arithmetic does not grant access. Changing the assumed page size changes the split.`,
      },
    ],
    misconceptions: [
      {
        claim: "A TLB miss always reads from disk.",
        correction:
          "A page-table walk can find an already resident mapping; a TLB miss and a page fault are distinct.",
      },
      {
        claim: "Every page fault is an error that terminates the program.",
        correction:
          "Some faults implement valid demand allocation or copy-on-write; invalid accesses can fail instead.",
      },
      {
        claim: "Virtual memory only exists to extend RAM using disk.",
        correction:
          "Address translation, permissions and address-space abstraction remain useful without swapping.",
      },
    ],
    recallChecklist: [
      "Split a virtual address into page number and offset.",
      "Describe what a TLB caches.",
      "Give one fault resolution that needs no disk read.",
      "Distinguish valid demand paging from forbidden access.",
    ],
    followups: [
      "Why is the page offset unchanged in this example?",
      "How can two processes map different physical frames at the same virtual address?",
    ],
    relatedIds: ["core:os:process-thread", "core:os:context-switching"],
    sources: [
      textbook("Address Spaces; Paging: Introduction; Beyond Physical Memory"),
      reference(
        "Linux memory-management concepts",
        "https://docs.kernel.org/admin-guide/mm/concepts.html",
        "Virtual memory, page tables and demand paging",
        "Linux documentation; kernel source retrieval was rate-limited",
      ),
    ],
  }),
];
