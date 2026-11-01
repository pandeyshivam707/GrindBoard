import type { CoreStudyItem } from "@/features/core-cs/model";

type DiagramId = NonNullable<
  CoreStudyItem["workedExamples"][number]["diagram"]
>;

/** Fixed first-party semantic diagrams. No arbitrary SVG, HTML or remote assets. */
export function SystemDiagram({ id }: { id: DiagramId }) {
  return id === "thread-sharing" ? (
    <figure
      className="core-system-diagram"
      aria-label="Shared process resources and separate thread execution state"
    >
      <div className="core-process-resources">
        <strong>One process</strong>
        <span>Shared address space, heap and open files</span>
      </div>
      <div className="core-thread-pair">
        <div>
          <strong>Thread A</strong>
          <span>Registers, program counter, stack A</span>
        </div>
        <div>
          <strong>Thread B</strong>
          <span>Registers, program counter, stack B</span>
        </div>
      </div>
      <figcaption>
        Threads share process resources, while each carries its own execution
        state. Separate stacks are not memory-isolation boundaries.
      </figcaption>
    </figure>
  ) : (
    <figure
      className="core-system-diagram"
      aria-label="Simplified fresh HTTPS over TCP connection"
    >
      <ol className="core-request-steps">
        <li>
          <strong>DNS</strong>
          <span>Obtain an address</span>
        </li>
        <li>
          <strong>TCP</strong>
          <span>Connect endpoints</span>
        </li>
        <li>
          <strong>TLS</strong>
          <span>Protect and authenticate</span>
        </li>
        <li>
          <strong>HTTP</strong>
          <span>Exchange messages</span>
        </li>
      </ol>
      <figcaption>
        A simplified new HTTP/1.1 or HTTP/2 connection. Caches and reuse can
        skip work; HTTP/3 uses QUIC over UDP instead.
      </figcaption>
    </figure>
  );
}
