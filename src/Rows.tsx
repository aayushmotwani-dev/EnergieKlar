import { type ReactNode } from "react";

export function Rows({ rows }: { rows: [string, ReactNode, string?][] }) {
  return (
    <dl>
      {rows.map(([key, v, tone]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd className={tone}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
