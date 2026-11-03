import type { SqlCell } from "@/features/core-cs/sql-model";

export function SqlDataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: readonly string[];
  rows: readonly (readonly SqlCell[])[];
}) {
  return (
    <div
      className="core-sql-table-scroll"
      role="region"
      aria-label={`${caption}, horizontally scrollable if needed`}
      tabIndex={0}
    >
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={columns[column]}>
                  {cell === null ? (
                    <span className="core-sql-null">NULL</span>
                  ) : (
                    cell
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p>No rows. This reference does not return a synthetic NULL row.</p>
      )}
    </div>
  );
}
