import type { Summary } from "@storypointer/contracts";
import { compare } from "./compare.ts";
import css from "./wrap.module.css";

export function Comparison({ deck, item }: { deck: string[]; item: Summary["items"][number] }) {
  const data = compare(deck, item.attempts);
  if (!data) return null;
  return (
    <table className={css.comparison}>
      <caption>Last two reveals</caption>
      <thead>
        <tr>
          <th scope="col">Card</th>
          {data.columns.map((c) => (
            <th key={c.round} scope="col">
              Round {c.round}
              <small>
                {c.votes} {c.votes === 1 ? "vote" : "votes"} · {c.abstentions} abstained
              </small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {row.counts.map((n, i) => (
              <td key={i}>
                <div>
                  <span aria-hidden="true">
                    <i style={{ width: (100 * n) / data.scale + "%" }} />
                  </span>
                  {n}
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
