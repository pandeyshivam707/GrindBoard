/** Original teaching fixtures only. Never run these against application data. */
export const EMPLOYEE_FIXTURE_SQL = `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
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
  (4, 'Kabir', NULL, 50000);`;

export const DEPARTMENT_COUNTS_SQL = `SELECT d.id, d.name, COUNT(e.id) AS employee_count
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;`;

export const INDEX_SELECTION_SQL = `CREATE INDEX employees_department_idx ON employees (department_id);
EXPLAIN SELECT id FROM employees WHERE department_id = 10;`;

export const DEPARTMENT_COUNTS = [
  { id: 10, name: "Engineering", employee_count: 2 },
  { id: 20, name: "Support", employee_count: 1 },
  { id: 30, name: "Research", employee_count: 0 },
];

export const NOTIFIER_TYPESCRIPT = `interface MessageSender {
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
const notifier = new Notifier({
  send: (text) => { recorded.push(text); },
});
notifier.notify("Review processes and threads");
// recorded: ["Review processes and threads"]
// No real notification was sent.`;
