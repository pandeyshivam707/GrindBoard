import { learningPreview, reference } from "./authoring";
import {
  ENCAPSULATION_TYPESCRIPT,
  OVERLOAD_JAVA,
  OVERLOAD_TYPESCRIPT,
  POLYMORPHISM_TYPESCRIPT,
  SUBSTITUTION_TYPESCRIPT,
} from "./practice-examples";

const handbook = (section: string) =>
  reference(
    "TypeScript Handbook: Classes",
    "https://www.typescriptlang.org/docs/handbook/2/classes.html",
    section,
    "TypeScript with strict checking; JavaScript runtime semantics",
  );

export const OOP_EXPANSION = [
  learningPreview({
    id: "core:oop:encapsulation-abstraction",
    subject: "oop",
    topicId: "object-design",
    subtopicId: "encapsulation",
    slug: "encapsulation-abstraction",
    order: 1,
    title: "Encapsulation versus abstraction",
    objective: "Protect an invariant while offering a useful public operation.",
    prompt:
      "How do encapsulation and abstraction differ? Explain why private fields alone do not guarantee a well-designed object.",
    level: "Foundation",
    kind: "Compare",
    prerequisites: ["An object has state and methods."],
    prerequisiteIds: [],
    shortAnswer:
      "Abstraction exposes the operations a caller needs while omitting irrelevant implementation details. Encapsulation places state and behavior behind a controlled boundary so callers cannot casually violate its invariants. A reservation operation can be an abstraction; keeping the seat count private and validating every state change helps encapsulate it. Private fields with unrestricted setters can still expose the wrong contract. Neither concept requires an inheritance hierarchy.",
    explanationMarkdown: `### Start with the promise
An **invariant** is a condition intended to remain true at the object's observable boundaries. Here the available-seat count must be a non-negative safe integer, and a successful reservation consumes exactly one seat. The caller should ask to reserve, not read a count, subtract and write it back.

The abstraction is the small interface: reserve returns whether a seat was obtained, and available reports the current count. The caller need not know the storage representation. Encapsulation supports that promise by preventing arbitrary outside writes and by validating the constructor and every mutating operation.

### Hiding is a mechanism, not the whole design
A setter that accepts any number would reopen the invariant even if the field itself were private. Returning a mutable reference to internal state can similarly leak control. Good boundaries explain legal transitions, failure and ownership, not just visibility keywords.

In TypeScript, ordinary private is primarily a type-checker restriction; JavaScript #private fields have runtime privacy semantics. Neither is a replacement for authorization, database constraints or concurrency control across processes. The example uses #available and synchronous operations within one JavaScript execution context. A real booking service needs transaction and contention handling at its shared data boundary.

Abstraction is not synonymous with an abstract class, and encapsulation is not synonymous with creating getters for every field. Functions and modules can also provide useful abstractions and encapsulated state.`,
    workedExamples: [
      {
        title: "Reserve without exposing a writable counter",
        diagram: null,
        markdown: `TypeScript, ES2022, strict mode:
\`\`\`typescript
${ENCAPSULATION_TYPESCRIPT}
\`\`\`
The first reservation succeeds, the second fails and the count remains zero. Invalid constructor input throws. This is a single-process teaching example, not an atomic multi-server seat-allocation algorithm. Ask which invariant would be broken by adding an unrestricted setter.`,
      },
    ],
    misconceptions: [
      {
        claim:
          "Encapsulation means generating a getter and setter for every field.",
        correction:
          "An unrestricted setter can defeat the invariant the boundary should protect.",
      },
      {
        claim: "An abstract class is required for abstraction.",
        correction:
          "A small function, interface or module can expose an abstraction too.",
      },
      {
        claim: "TypeScript private is an account-security boundary.",
        correction:
          "Compile-time visibility is not authorization or a substitute for runtime data isolation.",
      },
    ],
    recallChecklist: [
      "State an observable invariant.",
      "Separate the public abstraction from its storage mechanism.",
      "Explain how a setter could break the contract.",
      "Distinguish TypeScript private from JavaScript #private.",
    ],
    followups: [
      "How could a returned mutable array leak internal control?",
      "Where would a distributed booking invariant need enforcement?",
    ],
    relatedIds: [
      "core:oop:composition-injection",
      "core:oop:runtime-polymorphism",
    ],
    sources: [
      handbook("Member visibility; private and JavaScript private fields"),
    ],
  }),
  learningPreview({
    id: "core:oop:runtime-polymorphism",
    subject: "oop",
    topicId: "polymorphism",
    subtopicId: "interfaces-dispatch",
    slug: "runtime-polymorphism",
    order: 2,
    title: "Interfaces and runtime polymorphism",
    objective:
      "Explain which behavior is chosen at runtime and which checks disappear.",
    prompt:
      "How can one function use different object implementations through an interface? What remains of a TypeScript interface at runtime?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: ["Objects can expose methods to callers."],
    prerequisiteIds: ["core:oop:encapsulation-abstraction"],
    shortAnswer:
      "Runtime polymorphism lets client code invoke a shared operation while the actual object's implementation supplies the behavior. An interface describes the expected shape; it does not need to contain implementation or require a shared base class. TypeScript checks interfaces structurally and erases them from emitted JavaScript. The runtime object and its method call remain; an interface is not a runtime validator, an instanceof target or a guarantee about external data.",
    explanationMarkdown: `### Program against a small contract
A **contract** states the operation's inputs, outputs and expected behavior. A Greeter accepts a name and returns a greeting. FormalGreeter and FriendlyGreeter satisfy that shape, so greetings can accept either without a branch on a class name. At runtime greeter.greet invokes the method on each actual object.

This is **subtype polymorphism**, not method overloading: the function calls the same operation through different objects. In Java, an interface is a nominal language construct with different runtime facilities; do not transfer every Java rule to TypeScript. In TypeScript, an object literal with a compatible public shape can satisfy an interface without an implements declaration.

### Know what the compiler did not prove
Type checking verifies the declared structure, not every behavioral expectation. An implementation that returns a string but ignores an important business promise can still type-check. JSON read from a network is not validated simply because code annotates it as Greeter. Validate untrusted data at runtime before relying on its shape, and do not attempt instanceof Greeter when Greeter exists only as an interface.

Prefer the smallest useful contract. An interface with unrelated methods forces implementations to pretend they support operations they do not need. The example is synchronous and side-effect-free; real asynchronous operations would need an explicit Promise, failure and cancellation contract. It demonstrates dispatch, not authentication, message delivery or automatic dependency registration.`,
    workedExamples: [
      {
        title: "Same client, two implementations",
        diagram: null,
        markdown: `TypeScript, ES2022, strict mode:
\`\`\`typescript
${POLYMORPHISM_TYPESCRIPT}
\`\`\`
The returned array is ["Hello, Mira", "Hi, Mira"]. The function does not choose a branch based on a class name; each object's method supplies the result. A compatible object literal would also work. Inspecting the emitted JavaScript shows the interface declaration is absent, while the classes and method calls remain.`,
      },
    ],
    misconceptions: [
      {
        claim:
          "Every implementation must inherit from the same concrete class.",
        correction:
          "A shared interface can be satisfied without a common implementation base.",
      },
      {
        claim: "A TypeScript interface validates incoming JSON at runtime.",
        correction:
          "The interface is erased; runtime validation is a separate responsibility.",
      },
      {
        claim:
          "Matching method signatures proves all behavior is substitutable.",
        correction:
          "Behavioral contracts can impose promises beyond structural typing.",
      },
    ],
    recallChecklist: [
      "Trace both method calls to their actual objects.",
      "Explain structural compatibility.",
      "State what interface erasure means.",
      "Name one behavioral promise not captured by the return type.",
    ],
    followups: [
      "How would the contract change for an asynchronous greeter?",
      "Could a plain object implement this shape without a class?",
    ],
    relatedIds: [
      "core:oop:composition-injection",
      "core:oop:composition-inheritance",
      "core:oop:overriding-overloading",
    ],
    sources: [
      reference(
        "TypeScript Handbook: Object Types",
        "https://www.typescriptlang.org/docs/handbook/2/objects.html",
        "Interfaces and structural object types",
        "TypeScript strict mode",
      ),
      handbook("Class members and implementation of interfaces"),
    ],
  }),
  learningPreview({
    id: "core:oop:composition-inheritance",
    subject: "oop",
    topicId: "object-design",
    subtopicId: "substitutability",
    slug: "composition-inheritance",
    order: 3,
    title: "Composition, inheritance and substitutability",
    objective:
      "Choose a reuse relationship that preserves a behavioral contract.",
    prompt:
      "When is inheritance appropriate rather than composition? Use a mutable rectangle/square contract to explain behavioral substitutability.",
    level: "Applied",
    kind: "Compare",
    prerequisites: [
      "An interface describes operations available to client code.",
    ],
    prerequisiteIds: ["core:oop:runtime-polymorphism"],
    shortAnswer:
      "Use inheritance when the subtype can honor the base type's behavioral promises wherever the base is expected, not merely when code can be reused. Composition delegates work to contained collaborators without declaring that the containing object is their subtype. A square cannot preserve a mutable rectangle contract that promises independently adjustable width and height. A narrower read-only area contract can accommodate both. The right abstraction depends on client expectations, not just a real-world taxonomy.",
    explanationMarkdown: `### Reuse and subtyping are different questions
Implementation inheritance can reuse code, but declaring a subtype also creates expectations for clients. **Behavioral substitutability**, associated with the Liskov substitution principle, asks whether properties promised for the base remain valid with the subtype. A subtype should not unexpectedly require stronger preconditions or provide weaker postconditions; invariants and history constraints matter too.

Suppose a mutable rectangle promises that setWidth changes only width and setHeight changes only height. A square that silently changes both violates that promise. A client that sets width to 10 and height to 5 expects area 50. A square maintaining equal sides cannot satisfy both independent setters. This is a contract conflict, not proof that geometric squares are unrelated to rectangles.

### Change the contract, not the facts
If clients only ask for area, a read-only AreaShape interface can support both shapes without independent setters. The example intentionally uses that narrower contract. Composition is another option when an object uses a collaborator for one responsibility but should not expose all of its operations as its own.

The earlier dependency-injection lesson is about supplying a collaborator instead of constructing it internally. This lesson concerns **whether a subtype relationship is valid at all**. Composition does not automatically fix every design, and inheritance is not always wrong. Evaluate the client-visible promises, coupling and legitimate variation. TypeScript's structural compatibility alone cannot prove these semantic guarantees; tests and clear contracts are still needed.`,
    workedExamples: [
      {
        title: "An area-only client",
        diagram: null,
        markdown: `TypeScript, ES2022, strict mode; dimensions in this small fixture are positive:
\`\`\`typescript
${SUBSTITUTION_TYPESCRIPT}
\`\`\`
The total is 50 + 25 = 75. No caller is promised independent setters. TypeScript readonly prevents ordinary checked assignments; it is not a deep runtime freeze. A reusable production shape library should also define validation for negative, non-finite or overflowing dimensions instead of silently inheriting this teaching fixture's assumptions.`,
      },
    ],
    misconceptions: [
      {
        claim:
          "An is-a relationship in everyday language always justifies inheritance.",
        correction:
          "The actual client-visible behavioral contract determines valid subtyping.",
      },
      {
        claim: "Composition means the same thing as dependency injection.",
        correction:
          "Composition is a relationship; injection is one way to supply a dependency.",
      },
      {
        claim: "If it compiles, the substitution principle is proved.",
        correction:
          "Type compatibility does not prove all preconditions, postconditions and invariants.",
      },
    ],
    recallChecklist: [
      "State the mutable rectangle's independent-setter promise.",
      "Show why preserving square sides violates it.",
      "Explain why area-only clients avoid that conflict.",
      "Distinguish reuse, subtyping and dependency injection.",
    ],
    followups: [
      "When would a shared abstract implementation be useful?",
      "What would a subtype that throws for a previously valid operation do to its contract?",
    ],
    relatedIds: [
      "core:oop:composition-injection",
      "core:oop:runtime-polymorphism",
    ],
    sources: [
      reference(
        "Liskov and Wing: A Behavioral Notion of Subtyping",
        "https://www.cs.cmu.edu/~wing/publications/LiskovWing94.pdf",
        "Behavioral subtyping, specifications and constraints",
        "ACM TOPLAS, 1994; original paper reference",
      ),
      handbook("Class heritage and member compatibility"),
    ],
  }),
  learningPreview({
    id: "core:oop:overriding-overloading",
    subject: "oop",
    topicId: "polymorphism",
    subtopicId: "method-dispatch",
    slug: "overriding-overloading",
    order: 4,
    title: "Overriding versus overloading: Java and TypeScript",
    objective:
      "Separate compile-time signature selection from runtime method dispatch.",
    prompt:
      "How do method overloading and overriding differ in Java? Why are TypeScript overload signatures not separate runtime implementations?",
    level: "Applied",
    kind: "Trace",
    prerequisites: ["A base reference can hold a subtype object."],
    prerequisiteIds: ["core:oop:runtime-polymorphism"],
    shortAnswer:
      "In Java, overloading declares methods with the same name but different parameter lists; compile-time types help select the applicable signature. Overriding supplies subtype behavior for an inherited instance method, with runtime dispatch choosing the implementation of the selected signature. TypeScript overload signatures describe permitted calls at compile time but share one implementation body. JavaScript does not dispatch between separate bodies based on TypeScript parameter types, which are erased.",
    explanationMarkdown: `### Two decisions in a Java call
First, Java resolves a method invocation using the receiver's compile-time type and argument expressions, including applicable overloads. Then an ordinary overridable instance call dispatches to the actual object's implementation of that selected signature. Runtime argument classes do not restart overload selection.

In the example, reference has declared type Base. Its visible choose method accepts Object. Derived's choose(String) overload is not selected through that Base reference. The object is a Derived, so its override of choose(Object) runs. Return type alone does not distinguish Java overloads. Static methods are hidden rather than dynamically overridden; private and final method rules also matter. This example concerns ordinary accessible instance methods, not every Java invocation form.

### TypeScript is not Java with different syntax
TypeScript permits several call signatures followed by one compatible implementation. The implementation uses ordinary JavaScript control flow, such as typeof, to distinguish runtime values. The implementation signature is not an extra publicly callable overload. A caller must satisfy an exposed overload signature; union-typed arguments can require a different signature design.

Use a union parameter instead when it expresses the contract more clearly. Adding overload declarations should clarify valid input/output relationships, not simulate multiple runtime functions with the same name. Overriding a JavaScript class method still replaces inherited behavior, but TypeScript overload signatures do not create a type-directed runtime dispatcher.`,
    workedExamples: [
      {
        title: "Java: selection first, dispatch second",
        diagram: null,
        markdown: `Java 17 language baseline. Expected output follows the stated JLS rules; the Java compiler is not part of GrindBoard's toolchain.
\`\`\`java
${OVERLOAD_JAVA}
\`\`\`
Read the declared receiver type before looking at the actual object's class. Calling choose through a Derived-typed reference with a String argument would instead select its String overload.`,
      },
      {
        title: "TypeScript: signatures around one body",
        diagram: null,
        markdown: `TypeScript, ES2022, strict mode:
\`\`\`typescript
${OVERLOAD_TYPESCRIPT}
\`\`\`
The result is ["text:hi", "number:7"]. Only one function body is emitted. A boolean call is rejected by the declared call signatures; runtime checks remain explicit.`,
      },
    ],
    misconceptions: [
      {
        claim: "Java chooses an overload from the runtime argument class.",
        correction:
          "Overload selection happens at compile time; dynamic dispatch then selects an override of that signature.",
      },
      {
        claim: "TypeScript emits one function body per overload signature.",
        correction:
          "The signatures are erased and one compatible JavaScript implementation remains.",
      },
      {
        claim: "Changing only a Java return type creates an overload.",
        correction: "A return-type-only distinction is not a valid overload.",
      },
    ],
    recallChecklist: [
      "Predict Derived:Object and explain both selection steps.",
      "Distinguish hiding a static method from overriding an instance method.",
      "Explain why TypeScript needs one implementation.",
      "Describe an input rejected by the exposed TypeScript overloads.",
    ],
    followups: [
      "When is a union parameter clearer than overload signatures?",
      "What changes if the Java receiver's declared type is Derived?",
    ],
    relatedIds: ["core:oop:runtime-polymorphism"],
    sources: [
      reference(
        "Java Language Specification, Java SE 17",
        "https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html",
        "15.12.2 compile-time method selection; 15.12.4.4 runtime method lookup",
        "Java SE 17",
      ),
      reference(
        "TypeScript Handbook: More on Functions",
        "https://www.typescriptlang.org/docs/handbook/2/functions.html",
        "Function Overloads; Overload Signatures and the Implementation Signature; source excerpts consulted",
        "TypeScript strict mode",
        "2026-11-02",
      ),
    ],
  }),
];
