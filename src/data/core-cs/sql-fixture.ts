import type { SqlTable } from "@/features/core-cs/sql-model";
import { EMPLOYEE_FIXTURE_SQL } from "./examples";

/** Display projection of the existing original fixture; SQL/row parity is tested. */
export const SQL_PRACTICE_FIXTURE = {
  id: "departments-employees-v1" as const,
  setupSql: EMPLOYEE_FIXTURE_SQL,
  tables: [
    {
      name: "departments",
      columns: [
        { name: "id", definition: "INTEGER PRIMARY KEY" },
        { name: "name", definition: "TEXT NOT NULL" },
      ],
      rows: [
        [10, "Engineering"],
        [20, "Support"],
        [30, "Research"],
      ],
    },
    {
      name: "employees",
      columns: [
        { name: "id", definition: "INTEGER PRIMARY KEY" },
        { name: "name", definition: "TEXT NOT NULL" },
        {
          name: "department_id",
          definition: "INTEGER, nullable; references departments(id)",
        },
        { name: "salary", definition: "INTEGER, nullable" },
      ],
      rows: [
        [1, "Aarav", 10, 60000],
        [2, "Diya", 10, 60000],
        [3, "Meera", 20, null],
        [4, "Kabir", null, 50000],
      ],
    },
  ] satisfies SqlTable[],
};
