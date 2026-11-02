import { learningPreview, reference } from "./authoring";
import { FRAMING_TYPESCRIPT } from "./practice-examples";

const transportSource = (name: "tcp" | "udp") =>
  reference(
    `Linux ${name}(7) manual`,
    `https://man7.org/linux/man-pages/man7/${name}.7.html`,
    "Transport semantics; upstream Linux man-pages source excerpts consulted",
    "Linux sockets; not a portable application API specification",
    "2026-11-02",
  );

export const CN_EXPANSION = [
  learningPreview({
    id: "core:cn:tcp-framing",
    subject: "cn",
    topicId: "transport",
    subtopicId: "byte-streams",
    slug: "tcp-framing",
    order: 1,
    title: "TCP byte streams and message framing",
    objective:
      "Recover application messages without assuming socket reads match writes.",
    prompt:
      "A sender writes two messages to a TCP connection. Why might the receiver get one read, two reads or several reads? Design a simple framing rule.",
    level: "Applied",
    kind: "Trace",
    prerequisites: [
      "An application exchanges bytes through a transport connection.",
    ],
    prerequisiteIds: [],
    shortAnswer:
      "TCP exposes a reliable, ordered byte stream, not application message boundaries. A read may contain part of a write, several writes or any available prefix of the stream. The application protocol needs framing, such as a fixed size, an escaped delimiter or a length prefix. A receiver buffers incomplete frames, extracts all complete frames and validates lengths. Transport delivery does not prove the peer application processed a message successfully.",
    explanationMarkdown: `### Segments are not messages
A **byte stream** is a sequence of bytes with ordering, not a sequence of user-defined records. Network segmentation, buffering and read sizes can change the chunks your code sees. TCP preserves stream order and suppresses transport duplicates; it does not promise that one send corresponds to one receive. A connection can also fail before all intended bytes arrive.

### State the protocol precisely
This teaching protocol starts each message with an unsigned four-byte big-endian length, measured in **payload bytes**, followed by that many UTF-8 bytes. The receiver first waits for four header bytes, then for the complete payload. After extracting a message it checks whether more frames remain. An incomplete frame at end-of-stream is an error, not a partial successful message.

Validate the declared length before allocating or waiting indefinitely. A real implementation also needs resource bounds across connections, timeouts, cancellation, backpressure and an explicit policy for malformed encodings. A delimiter protocol needs escaping if the delimiter can appear in data. Measuring JavaScript string length is not a substitute for measuring UTF-8 bytes.

### Scope of the example
The TypeScript example below handles a finite collection of chunks, has a 1,024-byte teaching limit and rejects malformed UTF-8. It repeatedly copies buffers for clarity; it is not an optimized production socket server. Even a complete decoded message still needs application validation and, where required, an application-level acknowledgement or deduplication strategy.`,
    workedExamples: [
      {
        title: "A split header and a split payload",
        diagram: null,
        markdown: `TypeScript with ES2022 and TextDecoder (Node.js 22+ or a modern browser):
\`\`\`typescript
${FRAMING_TYPESCRIPT}
\`\`\`
Expected result: ["hello"]. The first chunk is not even a full header. The second supplies the rest of the header and the first payload byte. Only the last completes the message. Tests also cover coalesced messages, empty frames, oversized declarations, invalid UTF-8 and truncated input. No network service is started.`,
      },
    ],
    misconceptions: [
      {
        claim: "Every socket read returns exactly one sent message.",
        correction:
          "A TCP read exposes stream bytes; the application must delimit messages.",
      },
      {
        claim: "A successful send proves the peer processed the request.",
        correction:
          "It does not establish application-level completion or exactly-once effects.",
      },
      {
        claim: "A length prefix makes input safe automatically.",
        correction:
          "Lengths, total buffering, timing and payload validity still require limits and validation.",
      },
    ],
    recallChecklist: [
      "Predict a message split across three reads.",
      "Describe the receiver's header and payload states.",
      "Explain why the length is in bytes, not characters.",
      "Separate transport reliability from application success.",
    ],
    followups: [
      "What happens if two complete frames arrive together?",
      "Which resources could a malicious length declaration exhaust?",
    ],
    relatedIds: ["core:cn:tcp-udp", "core:cn:http-retries"],
    sources: [transportSource("tcp")],
  }),
  learningPreview({
    id: "core:cn:tcp-udp",
    subject: "cn",
    topicId: "transport",
    subtopicId: "transport-choice",
    slug: "tcp-udp",
    order: 2,
    title: "TCP versus UDP: practical trade-offs",
    objective:
      "Choose transport properties from application requirements, not speed slogans.",
    prompt:
      "When would you choose TCP or UDP? Explain ordering, datagram boundaries, loss and the responsibilities a UDP application may need to provide.",
    level: "Foundation",
    kind: "Compare",
    prerequisites: [
      "Applications send data over a network that may lose or reorder packets.",
    ],
    prerequisiteIds: [],
    shortAnswer:
      "TCP provides a connection-oriented reliable ordered byte stream, with flow and congestion control. UDP provides datagrams with preserved message boundaries but no built-in delivery, duplicate-suppression or ordering guarantee. UDP can suit applications where stale data is less valuable than timely data, or protocols that implement their own transport behavior. Neither is universally faster; requirements, loss, congestion and protocol design determine the result. Encryption is not an inherent TCP or UDP guarantee.",
    explanationMarkdown: `### Compare the service, not just the header
TCP retransmits lost data and exposes bytes in order. Later received bytes may wait for a missing earlier portion before becoming readable in the stream: **head-of-line blocking** within that stream. TCP flow control considers the receiver's capacity; congestion control responds to network conditions. Applications still need message framing and deadlines.

A UDP **datagram** is one transport message. It may be lost, duplicated or arrive out of order. A receiving API with an undersized buffer can truncate a datagram; do not assume the remainder will be returned by the next read like a TCP stream. Very large datagrams can encounter fragmentation or path-size problems, so bounded message sizing matters.

### Decide which failures the application can tolerate
Live position updates might prefer a fresh state over retransmission of an old state. File transfer usually needs every byte. A UDP application that requires reliability, ordering or acknowledgements must supply them or use an established higher-level protocol. It must also behave responsibly under congestion rather than sending without bounds.

UDP is not synonymous with “no connections” at every layer. QUIC runs over UDP but adds connection management, security and reliable streams; HTTP/3 is therefore not proof that web applications can ignore reliability. DNS often uses UDP but also supports TCP and other transports. TLS over TCP and QUIC's use of TLS demonstrate that transport choice alone does not decide confidentiality or authentication.`,
    workedExamples: [
      {
        title: "Decide what to do with a missing update",
        diagram: null,
        markdown: `Conceptual trace, not a benchmark:
\`\`\`text
Sender: position update 41, then 42, then 43
Network: loses 42; delivers 43 before a delayed copy of 41
\`\`\`
A UDP-based application might attach sequence numbers and discard stale 41, accepting 43. That is application logic, not UDP's guarantee. A TCP application receives its stream in order or observes connection failure, and must decide how deadlines affect its own messages. For a downloadable source file, silently omitting the bytes of 42 would be unacceptable. Choose the requirement first; do not claim this trace measures either transport's latency.`,
      },
    ],
    misconceptions: [
      {
        claim: "UDP is always faster and TCP is always slow.",
        correction:
          "Workload, network conditions and required application mechanisms determine performance.",
      },
      {
        claim: "UDP datagrams are delivered exactly once in order.",
        correction: "Loss, duplicates and reordering are possible.",
      },
      {
        claim: "Using TCP encrypts the payload.",
        correction:
          "Encryption and peer authentication require a security protocol, not TCP alone.",
      },
    ],
    recallChecklist: [
      "Contrast a stream with a datagram.",
      "Name a timeliness requirement and a completeness requirement.",
      "Explain flow control versus congestion control.",
      "Describe one responsibility added by a reliable UDP-based protocol.",
    ],
    followups: [
      "Why might a UDP receive buffer truncate a message?",
      "What additional capabilities does QUIC provide beyond UDP?",
    ],
    relatedIds: ["core:cn:tcp-framing", "core:cn:https-request"],
    sources: [
      transportSource("tcp"),
      transportSource("udp"),
      reference(
        "RFC 9000: QUIC",
        "https://www.rfc-editor.org/rfc/rfc9000.html",
        "Sections 1–2: connection-oriented transport over UDP and streams",
        "QUIC v1",
      ),
    ],
  }),
  learningPreview({
    id: "core:cn:dns-resolution",
    subject: "cn",
    topicId: "naming",
    subtopicId: "resolution-caching",
    slug: "dns-resolution",
    order: 3,
    title: "DNS resolution, caching and TTL",
    objective:
      "Trace a cache miss and explain why a DNS change is not instant everywhere.",
    prompt:
      "How does a recursive resolver find an address for a hostname, and what does TTL mean for cached answers and DNS changes?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: ["A hostname and an IP address identify different things."],
    prerequisiteIds: [],
    shortAnswer:
      "A client commonly asks a recursive resolver, which can answer from cache or follow DNS delegations toward authoritative data. On a cold lookup it may use root, top-level-domain and authoritative servers, following aliases as needed. A record's TTL bounds how long an ordinary cached copy remains usable without refresh, counting down from receipt; it is not a global propagation timer. Caches, aliases, negative answers and implementation policies affect what a particular client observes.",
    explanationMarkdown: `### Separate the participants
A **stub resolver** on the client normally delegates resolution to a **recursive resolver**. The recursive resolver obtains an answer on the client's behalf. An **authoritative server** serves data for a zone; it is not authoritative for every name in the DNS tree. A **delegation** points toward servers responsible for another zone. These roles can coexist in software but have different responsibilities.

### Follow a cold lookup
Ignoring caches and resolver optimizations, a resolver asks a root server about api.example.com, receives a delegation toward .com, then toward example.com's authoritative servers. It asks for the required type, such as A or AAAA. An alias can require additional lookups. Root servers do not normally return the final address for every hostname. In practice a cached delegation can skip several steps.

### Interpret TTL carefully
The **time to live** is a duration in seconds carried with DNS records. Suppose a resolver receives an address with TTL 300 at 10:00. At 10:02 it has roughly 180 seconds of ordinary cache lifetime left; a client using that cached answer should not receive a fresh 300 seconds merely because it asked again. Updating the authoritative record does not directly invalidate those existing copies.

Lowering a TTL shortly before a planned change does not shorten copies already cached under the old TTL. Negative answers can also be cached under separate rules. Resolver caps, prefetching and standards-defined stale-answer mechanisms mean TTL is not a guarantee that every user changes address simultaneously. DNS resolves records; it does not establish TLS identity, replace HTTP routing or guarantee application availability. This is a protocol trace, not a live lookup or a change to GrindBoard's DNS.`,
    workedExamples: [
      {
        title: "Two resolvers observe a planned change",
        diagram: null,
        markdown: `Illustrative clock values, not measured propagation:
\`\`\`text
10:00 Resolver A caches old address with TTL 300.
10:02 Authoritative answer changes to new address, TTL 60.
10:03 A can still use its old cached address (about 120 s left).
10:03 Cold resolver B can obtain the new address.
10:05 A's ordinary cache lifetime ends; a new query can refresh it.
\`\`\`
The changed TTL is not retroactive. Browser, OS and recursive caches can make a real request's path more involved. “Wait five minutes” is not a universal diagnosis for every DNS failure; inspect the actual record type, delegation, cached lifetime and resolver behavior.`,
      },
    ],
    misconceptions: [
      {
        claim: "A root server knows the final IP of every hostname.",
        correction:
          "It commonly returns a delegation; the resolver continues down the hierarchy.",
      },
      {
        claim: "Changing the TTL immediately invalidates all old answers.",
        correction:
          "Existing cached copies retain their previously received lifetime under ordinary caching rules.",
      },
      {
        claim: "TTL guarantees all users switch at the same instant.",
        correction:
          "Caches begin at different times and may apply additional standards-based policies.",
      },
    ],
    recallChecklist: [
      "Distinguish stub, recursive and authoritative roles.",
      "Trace a cold delegation chain.",
      "Compute a remaining TTL without resetting it.",
      "Explain a DNS change without promising instant global invalidation.",
    ],
    followups: [
      "Why might a cached CNAME and its target have different remaining lifetimes?",
      "What is different about caching a negative answer?",
    ],
    relatedIds: ["core:cn:https-request"],
    sources: [
      reference(
        "RFC 1034: Domain Names — Concepts and Facilities",
        "https://www.rfc-editor.org/rfc/rfc1034.html",
        "Sections 4.3 and 5: resolution, caching and resolver behavior",
        "DNS core specification; later updates apply",
      ),
      reference(
        "RFC 1035: Domain Names — Implementation and Specification",
        "https://www.rfc-editor.org/rfc/rfc1035.html",
        "Section 3.2.1: resource-record TTL",
        "DNS core specification",
      ),
      reference(
        "RFC 8767: Serving Stale Data to Improve DNS Resiliency",
        "https://www.rfc-editor.org/rfc/rfc8767.html",
        "Stale-answer exception to ordinary TTL caching",
        "2020 standards update",
      ),
    ],
  }),
  learningPreview({
    id: "core:cn:http-retries",
    subject: "cn",
    topicId: "web-requests",
    subtopicId: "http-semantics",
    slug: "http-retries",
    order: 4,
    title: "HTTP methods, idempotency and safe retries",
    objective: "Reason about retry safety when a response is lost.",
    prompt:
      "What is the difference between a safe HTTP method and an idempotent one? Why is retrying a timed-out POST different from retrying a PUT?",
    level: "Applied",
    kind: "Trace",
    prerequisites: [
      "An HTTP request can succeed at the server even if its response is lost.",
    ],
    prerequisiteIds: [],
    shortAnswer:
      "Safe methods have intended read-only semantics. Idempotent methods have the same intended server effect when an identical request is repeated as when it is applied once. Safe methods, PUT and DELETE are idempotent by HTTP semantics; POST is not generally so. Idempotency does not promise identical responses, no logging or no interaction with concurrent changes. After an uncertain non-idempotent request, retry only when the application has a reliable deduplication or outcome-reconciliation contract.",
    explanationMarkdown: `### Intended effect is the key distinction
HTTP defines GET, HEAD, OPTIONS and TRACE as safe. Servers can still log requests or perform incidental accounting; clients did not request those effects. A GET endpoint that intentionally charges a card violates safe semantics even though the method string says GET.

An **idempotent** operation can be repeated with the same intended effect. PUT replaces the target representation according to its contract; repeating the same request does not ask for an additional creation elsewhere. DELETE can first return success and later “not found,” yet both requests intend the resource's absence. Response equality is not the definition. A PATCH or POST can be designed with additional idempotency guarantees, but those are not universal method guarantees.

### A timeout is not a rollback
The server may commit a purchase and then lose the response. Blindly resubmitting the POST could create another purchase. A server-supported idempotency key can bind retries to one operation if its ownership, payload matching, storage, concurrency and expiry behavior are specified correctly. Merely sending a header with that name does not create a guarantee.

Even an idempotent retry needs bounded attempts, appropriate backoff and awareness of authentication, preconditions and concurrent writers. An old PUT might overwrite newer work unless a conditional request protects the version. Transport reliability cannot answer whether an application transaction committed. These are protocol semantics, not authorization to change GrindBoard's confirmed-only cloud mutation and uncertain-outcome behavior.`,
    workedExamples: [
      {
        title: "The response disappears after commit",
        diagram: null,
        markdown: `Conceptual API contract:
\`\`\`text
Client -> POST /orders : create an order
Server -> commits order 517
Network -> response lost
Client -> outcome unknown, not "definitely failed"
\`\`\`
A second ordinary POST could create order 518. Under a documented server deduplication contract, retrying the same operation key and payload could instead retrieve order 517. A PUT of the same complete representation to a known resource has different intended semantics, but still needs version preconditions if concurrent edits matter. No real payment or network request is executed in this lesson.`,
      },
    ],
    misconceptions: [
      {
        claim: "Idempotent means every response is identical.",
        correction:
          "It describes the intended effect of repeated requests, not response equality.",
      },
      {
        claim: "A timeout proves the server did not commit.",
        correction:
          "The outcome can be unknown; repeating a non-idempotent operation can duplicate effects.",
      },
      {
        claim: "Adding any idempotency header makes POST safe to retry.",
        correction:
          "The server must implement and document the required deduplication contract.",
      },
    ],
    recallChecklist: [
      "Distinguish safe from idempotent.",
      "Explain why DELETE can return different responses and still be idempotent.",
      "Trace the lost-response uncertainty.",
      "Name a concurrency protection needed beyond method semantics.",
    ],
    followups: [
      "Why can an old PUT still overwrite a newer representation?",
      "What should happen if one idempotency key is reused with a different payload?",
    ],
    relatedIds: ["core:cn:tcp-framing", "core:dbms:transactions-isolation"],
    sources: [
      reference(
        "RFC 9110: HTTP Semantics",
        "https://www.rfc-editor.org/rfc/rfc9110.html",
        "Sections 9.2.1–9.2.2: safe and idempotent methods; HTTP Working Group source excerpts consulted",
        "HTTP core semantics, 2022",
        "2026-11-02",
      ),
    ],
  }),
];
