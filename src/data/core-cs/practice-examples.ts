/** Original teaching snippets. These constants are never an application query/execution API. */
export const NULL_EMPLOYEES_SQL = `SELECT id, name
FROM employees
WHERE department_id IS NULL
ORDER BY id;`;

export const GROUP_FILTER_SQL = `SELECT department_id, COUNT(*) AS headcount,
       COUNT(salary) AS known_salaries, AVG(salary) AS average_salary
FROM employees
GROUP BY department_id
HAVING COUNT(*) >= 2
ORDER BY department_id;`;

export const EMPTY_DEPARTMENTS_SQL = `SELECT d.id, d.name
FROM departments AS d
WHERE NOT EXISTS (
  SELECT 1 FROM employees AS e
  WHERE e.department_id = d.id
)
ORDER BY d.id;`;

export const SECOND_SALARY_SQL = `WITH ranked AS (
  SELECT id, name, salary,
         DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank
  FROM employees
  WHERE salary IS NOT NULL
)
SELECT name, salary
FROM ranked
WHERE salary_rank = 2
ORDER BY id;`;

export const INNER_DEPARTMENTS_SQL = `SELECT d.id, d.name AS department, e.name AS employee
FROM departments AS d
INNER JOIN employees AS e ON e.department_id = d.id
ORDER BY d.id, e.id;`;
export const LEFT_DEPARTMENTS_SQL = `SELECT d.id, d.name AS department, e.name AS employee
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
ORDER BY d.id, e.id;`;

export const LEARNERS_SCHEMA_SQL = `CREATE TABLE learners (
  id INTEGER PRIMARY KEY,
  email TEXT UNIQUE,
  department_id INTEGER REFERENCES departments(id)
);
INSERT INTO learners VALUES (1, 'mira@example.test', 10);
INSERT INTO learners VALUES (2, NULL, NULL), (3, NULL, 20);`;

export const NORMALIZED_SCHEMA_SQL = `CREATE TABLE study_students (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE study_courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE study_enrollments (
  student_id INTEGER REFERENCES study_students(id),
  course_id INTEGER REFERENCES study_courses(id),
  PRIMARY KEY (student_id, course_id)
);
INSERT INTO study_students VALUES (1, 'Mira');
INSERT INTO study_courses VALUES (10, 'OS'), (20, 'DBMS');
INSERT INTO study_enrollments VALUES (1, 10), (1, 20);
SELECT s.id, s.name, c.title
FROM study_enrollments e
JOIN study_students s ON s.id = e.student_id
JOIN study_courses c ON c.id = e.course_id
ORDER BY c.id;`;

export const TRANSFER_SQL = `CREATE TABLE teaching_accounts (id INTEGER PRIMARY KEY, balance INTEGER CHECK (balance >= 0));
INSERT INTO teaching_accounts VALUES (1, 50), (2, 50);
-- Run the two updates in ONE transaction, not independent auto-commits.
UPDATE teaching_accounts SET balance = balance - 10 WHERE id = 1;
UPDATE teaching_accounts SET balance = balance + 10 WHERE id = 2;
SELECT id, balance FROM teaching_accounts ORDER BY id;`;

export const FRAMING_TYPESCRIPT = `function decodeFrames(chunks: readonly Uint8Array[]): string[] {
  let pending: Uint8Array = new Uint8Array(0);
  const messages: string[] = [];
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (const chunk of chunks) {
    pending = new Uint8Array([...pending, ...chunk]);
    while (pending.length >= 4) {
      const length = new DataView(
        pending.buffer, pending.byteOffset, 4,
      ).getUint32(0, false); // four-byte, big-endian byte length
      if (length > 1024) throw new RangeError("Teaching frame too large");
      if (pending.length < 4 + length) break;
      messages.push(decoder.decode(pending.subarray(4, 4 + length)));
      pending = pending.slice(4 + length);
    }
  }
  if (pending.length) throw new Error("Incomplete frame at end of input");
  return messages;
}

const messages = decodeFrames([
  new Uint8Array([0, 0]),
  new Uint8Array([0, 5, 104]),
  new Uint8Array([101, 108, 108, 111]),
]);
// messages: ["hello"]`;

export const ENCAPSULATION_TYPESCRIPT = `class SeatPool {
  #available: number;
  constructor(available: number) {
    if (!Number.isSafeInteger(available) || available < 0)
      throw new RangeError("Expected a non-negative safe integer");
    this.#available = available;
  }
  reserve(): boolean {
    if (this.#available === 0) return false;
    this.#available -= 1;
    return true;
  }
  get available(): number { return this.#available; }
}
const seats = new SeatPool(1);
const reservations = [seats.reserve(), seats.reserve(), seats.available];
// reservations: [true, false, 0]`;

export const POLYMORPHISM_TYPESCRIPT = `interface Greeter { greet(name: string): string; }
class FormalGreeter implements Greeter {
  greet(name: string): string { return "Hello, " + name; }
}
class FriendlyGreeter implements Greeter {
  greet(name: string): string { return "Hi, " + name; }
}
function greetings(implementations: readonly Greeter[], name: string): string[] {
  return implementations.map((greeter) => greeter.greet(name));
}
const replies = greetings([new FormalGreeter(), new FriendlyGreeter()], "Mira");
// replies: ["Hello, Mira", "Hi, Mira"]`;

export const SUBSTITUTION_TYPESCRIPT = `interface AreaShape { area(): number; }
class RectangleShape implements AreaShape {
  constructor(readonly width: number, readonly height: number) {}
  area(): number { return this.width * this.height; }
}
class SquareShape implements AreaShape {
  constructor(readonly side: number) {}
  area(): number { return this.side * this.side; }
}
function totalArea(shapes: readonly AreaShape[]): number {
  return shapes.reduce((sum, shape) => sum + shape.area(), 0);
}
const area = totalArea([new RectangleShape(10, 5), new SquareShape(5)]);
// area: 75; this contract has no independent width/height setters.`;

export const OVERLOAD_TYPESCRIPT = `function describe(value: string): string;
function describe(value: number): string;
function describe(value: string | number): string {
  return typeof value === "string" ? "text:" + value : "number:" + value;
}
const descriptions = [describe("hi"), describe(7)];
// descriptions: ["text:hi", "number:7"]`;

export const OVERLOAD_JAVA = `class Base {
  String choose(Object value) { return "Base:Object"; }
}
class Derived extends Base {
  @Override String choose(Object value) { return "Derived:Object"; }
  String choose(String value) { return "Derived:String"; }
}
class Main {
  public static void main(String[] args) {
    Base reference = new Derived();
    System.out.println(reference.choose("hi"));
  }
}
// Expected output: Derived:Object (Java 17 language rules).`;
