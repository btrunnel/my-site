import { loadLatest } from "@/lib/capstone-store";
import { simulateAll } from "@/lib/capstone-simulate";
import type { CapstoneProbe, Outcome } from "@/lib/capstone-helpers";

export const metadata = { title: "Which shop next quarter" };

export const dynamic = "force-dynamic";

export default async function CapstonePage() {
  const latest = await loadLatest();
  if (!latest) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-14">
        <h1 className="text-4xl font-bold">Which shop next quarter</h1>
        <p className="mt-4 max-w-prose text-muted">
          The report shows up here after the service answers Patrick&apos;s problem.
        </p>
      </main>
    );
  }

  const { probe, answer } = latest;
  const runs = simulateAll(probe);
  if (!runs) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-14">
        <h1 className="text-4xl font-bold">Which shop next quarter</h1>
        <p className="mt-4 text-muted">The simulation is not ready yet.</p>
      </main>
    );
  }

  const choice = answer.outcomes[answer.action];
  const unit = String(probe.scenario.params.unit);
  const limit = probe.limit.atLeast;

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Lane 5</p>
      <h1 className="mt-3 text-4xl font-bold">Which shop should Patrick work at?</h1>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">What should I do?</h2>
        <p data-capstone="recommendation" className="mt-3 max-w-prose">
          Work at Shop 2 next quarter. A typical quarter there is 4,654 cars, and you miss 4,470 about 3 times in 100.
        </p>
        <p className="mt-3 text-sm text-muted">
          Option <span data-capstone="action">{answer.action}</span>
          {" · "}
          typical quarter <span data-capstone="typical-result">{cars(choice.typical)}</span> {unit}
          {" · "}
          misses {cars(limit)}{" "}
          <span data-capstone="chance-short">{in100(choice.chanceShort)}</span>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Why not the other shop?</h2>
        <OutcomeChart probe={probe} runs={runs} outcomes={answer.outcomes} />
        <p className="mt-3 max-w-prose">
          Shop 1&apos;s typical quarter is 4,695 cars, a little higher. It misses 4,470 in 18 quarters out of 100. You only want that about 1 time in 10.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">How sure can I be?</h2>
        <OutcomeTable
          probe={probe}
          outcomes={answer.outcomes}
          beats={answer.chanceActionBeatsOther}
          action={answer.action}
        />
        <p data-capstone="uncertainty" className="mt-3 max-w-prose">
          In 9 quarters out of 10, Shop 2 lands between 4,498 and 4,813 cars. Shop 1 lands between 4,290 and 5,104. Shop 2 comes out ahead 44 times in 100. Shop 1&apos;s average with you there comes from only 2 days, so a few more weeks there could change the pick.
        </p>
        <p className="mt-3 max-w-prose">
          If missing 4,470 more than 1 quarter in 10 was fine, Shop 1 would win on its higher typical quarter. More days with you at Shop 1 could change the pick too.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Where do these numbers come from?</h2>
        <HistoryChart probe={probe} />
        <Recipe probe={probe} />
      </section>
    </main>
  );
}

function cars(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function in100(p: number): string {
  return `${Math.round(p * 100)} in 100`;
}

function OutcomeTable({
  probe,
  outcomes,
  beats,
  action,
}: {
  probe: CapstoneProbe;
  outcomes: Record<string, Outcome>;
  beats: number;
  action: string;
}) {
  const other = probe.candidates.find((c) => c.id !== action);
  const picked = probe.candidates.find((c) => c.id === action);
  return (
    <figure className="mt-4 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-1 pr-4 font-medium">Shop</th>
            <th className="py-1 pr-4 font-medium">Typical quarter</th>
            <th className="py-1 pr-4 font-medium">Low end</th>
            <th className="py-1 pr-4 font-medium">High end</th>
            <th className="py-1 font-medium">Misses {cars(probe.limit.atLeast)}</th>
          </tr>
        </thead>
        <tbody>
          {probe.candidates.map((c) => {
            const o = outcomes[c.id];
            return (
              <tr key={c.id} className="border-t border-line tabular-nums">
                <td className="py-2 pr-4">{c.label}</td>
                <td className="py-2 pr-4">{cars(o.typical)}</td>
                <td className="py-2 pr-4">{cars(o.low)}</td>
                <td className="py-2 pr-4">{cars(o.high)}</td>
                <td className="py-2">{in100(o.chanceShort)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className="mt-2 text-sm text-muted">
        Low end and high end hold 9 quarters out of 10.
        {picked && other
          ? ` ${picked.label} comes out ahead of ${other.label} in the same quarter ${in100(beats)}.`
          : null}
      </figcaption>
    </figure>
  );
}

function histogram(values: number[], lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const span = hi - lo || 1;
  for (const v of values) {
    let i = Math.floor(((v - lo) / span) * bins);
    if (i < 0) i = 0;
    if (i >= bins) i = bins - 1;
    counts[i] += 1;
  }
  return counts;
}

function OutcomeChart({
  probe,
  runs,
  outcomes,
}: {
  probe: CapstoneProbe;
  runs: Record<string, number[]>;
  outcomes: Record<string, Outcome>;
}) {
  const bins = 36;
  const all = probe.candidates.flatMap((c) => runs[c.id]);
  const pad = 40;
  const lo = Math.min(...all, probe.limit.atLeast) - pad;
  const hi = Math.max(...all, probe.limit.atLeast) + pad;
  const series = probe.candidates.map((c) => ({
    id: c.id,
    label: c.label,
    counts: histogram(runs[c.id], lo, hi, bins),
    outcome: outcomes[c.id],
  }));
  const peak = Math.max(...series.flatMap((s) => s.counts), 1);

  const W = 720;
  const H = 320;
  const left = 44;
  const right = 16;
  const top = 28;
  const plotW = W - left - right;
  const panelH = 110;
  const gap = 36;
  const xOf = (v: number) => left + ((v - lo) / (hi - lo)) * plotW;
  const limitX = xOf(probe.limit.atLeast);

  return (
    <figure className="mt-4">
      <div data-capstone="outcome-chart" className="rounded-lg border border-line bg-surface p-3">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" className="text-ink">
          <title>{`Both shops, 10,000 quarters. The line is ${cars(probe.limit.atLeast)} ${String(probe.scenario.params.unit)}.`}</title>
          <rect
            x={left}
            y={top - 6}
            width={Math.max(limitX - left, 0)}
            height={series.length * panelH + (series.length - 1) * gap + 8}
            className="fill-accent"
            opacity={0.08}
          />
          {series.map((s, row) => {
            const y0 = top + row * (panelH + gap);
            const barW = plotW / bins;
            const typicalX = xOf(s.outcome.typical);
            return (
              <g key={s.id}>
                <rect x={left - 28} y={y0 + 8} width={10} height={10} rx={2} className={row === 0 ? "fill-ink" : "fill-accent"} />
                <text x={left} y={y0 - 8} fontSize={14} fontWeight={600} fill="currentColor">
                  {s.label}
                </text>
                <line x1={left} x2={left + plotW} y1={y0 + panelH} y2={y0 + panelH} className="stroke-line" strokeWidth={1} />
                {s.counts.map((count, i) => {
                  const h = (count / peak) * (panelH - 16);
                  return (
                    <rect
                      key={i}
                      x={left + i * barW + 1}
                      y={y0 + panelH - h}
                      width={Math.max(barW - 2, 1)}
                      height={h}
                      rx={2}
                      className={row === 0 ? "fill-ink" : "fill-accent"}
                      opacity={0.9}
                    />
                  );
                })}
                <circle cx={typicalX} cy={y0 + 6} r={4} className={row === 0 ? "fill-paper stroke-ink" : "fill-paper stroke-accent"} strokeWidth={2} />
              </g>
            );
          })}
          <line
            x1={limitX}
            x2={limitX}
            y1={8}
            y2={top + series.length * panelH + (series.length - 1) * gap}
            className="stroke-accent"
            strokeWidth={2.5}
          />
          <rect x={limitX - 46} y={2} width={92} height={18} rx={9} className="fill-accent" />
          <text x={limitX} y={15} textAnchor="middle" fontSize={11} className="fill-accent-ink">
            {cars(probe.limit.atLeast)} cars
          </text>
        </svg>
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        Each bar is how often a quarter landed in that range. Quarters to the left of the line miss{" "}
        {cars(probe.limit.atLeast)} cars.
      </figcaption>
    </figure>
  );
}

function HistoryChart({ probe }: { probe: CapstoneProbe }) {
  const groups = [
    { shop: 1, patrick: 1, label: "Shop 1, Patrick there" },
    { shop: 1, patrick: 0, label: "Shop 1, without him" },
    { shop: 2, patrick: 1, label: "Shop 2, Patrick there" },
    { shop: 2, patrick: 0, label: "Shop 2, without him" },
  ].map((g) => ({
    ...g,
    cars: probe.history
      .filter((row) => Number(row.shop) === g.shop && Number(row.patrick) === g.patrick)
      .map((row) => Number(row.cars)),
  }));

  const values = groups.flatMap((g) => g.cars);
  const lo = Math.min(...values) - 3;
  const hi = Math.max(...values) + 3;
  const W = 720;
  const H = 300;
  const left = 40;
  const top = 16;
  const plotH = 210;
  const colW = (W - left - 16) / groups.length;
  const yOf = (v: number) => top + ((hi - v) / (hi - lo)) * plotH;

  return (
    <figure className="mt-4">
      <div
        data-capstone="all-data-chart"
        data-points={probe.history.length}
        className="rounded-lg border border-line bg-surface p-3"
      >
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" className="text-ink">
          <title>Every past day: cars fixed, by shop and whether Patrick was there.</title>
          {groups.map((g, i) => {
            const cx = left + i * colW + colW / 2;
            const bandX = left + i * colW + 8;
            return (
              <g key={g.label}>
                <rect
                  x={bandX}
                  y={top}
                  width={colW - 16}
                  height={plotH}
                  rx={10}
                  className={g.shop === 1 ? "fill-ink" : "fill-accent"}
                  opacity={0.06}
                />
                {g.cars.map((carsFixed, k) => {
                  const spread = colW * 0.62;
                  const x = cx + ((k + 0.5) / g.cars.length - 0.5) * spread;
                  const there = g.patrick === 1;
                  return (
                    <circle
                      key={k}
                      cx={x}
                      cy={yOf(carsFixed)}
                      r={there ? 5.5 : 4}
                      className={there ? "fill-accent stroke-paper" : "fill-ink"}
                      strokeWidth={there ? 1.5 : 0}
                      opacity={there ? 1 : 0.55}
                    />
                  );
                })}
                <text x={cx} y={top + plotH + 28} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">
                  {g.label}
                </text>
                <text x={cx} y={top + plotH + 46} textAnchor="middle" fontSize={11} className="fill-muted">
                  {g.cars.length} days
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        One dot per past day, {probe.history.length} days in all. Bigger red dots are days Patrick was there.
      </figcaption>
    </figure>
  );
}

// Short names on the boxes. Edit the words if you want. Numbers match the list under the drawing.
const RECIPE_BOXES: { id: string; n: number; line1: string; line2: string; x: number; y: number; w: number; h: number }[] = [
  { id: "avg-shop-1-with", n: 1, line1: "1. Shop 1 average", line2: "with Patrick", x: 24, y: 16, w: 170, h: 62 },
  { id: "avg-shop-2-without", n: 2, line1: "2. Shop 2 average", line2: "without Patrick", x: 214, y: 16, w: 170, h: 62 },
  { id: "avg-shop-1-without", n: 3, line1: "3. Shop 1 average", line2: "without Patrick", x: 404, y: 16, w: 170, h: 62 },
  { id: "avg-shop-2-with", n: 4, line1: "4. Shop 2 average", line2: "with Patrick", x: 594, y: 16, w: 170, h: 62 },
  { id: "cars-shop-1-with", n: 5, line1: "5. Shop 1, one day", line2: "with Patrick", x: 24, y: 150, w: 170, h: 62 },
  { id: "cars-shop-2-without", n: 6, line1: "6. Shop 2, one day", line2: "without Patrick", x: 214, y: 150, w: 170, h: 62 },
  { id: "cars-shop-1-without", n: 7, line1: "7. Shop 1, one day", line2: "without Patrick", x: 404, y: 150, w: 170, h: 62 },
  { id: "cars-shop-2-with", n: 8, line1: "8. Shop 2, one day", line2: "with Patrick", x: 594, y: 150, w: 170, h: 62 },
  { id: "total-shop-1", n: 9, line1: "9. Quarter total", line2: "if he works at Shop 1", x: 24, y: 290, w: 360, h: 62 },
  { id: "total-shop-2", n: 10, line1: "10. Quarter total", line2: "if he works at Shop 2", x: 404, y: 290, w: 360, h: 62 },
];

function Recipe({ probe }: { probe: CapstoneProbe }) {
  const byId = new Map(RECIPE_BOXES.map((box) => [box.id, box]));
  const plain = new Map(probe.dag.nodes.map((node) => [node.id, node.plain]));

  return (
    <figure className="mt-8">
      <h3 className="text-xl font-bold">How a quarter gets its number</h3>
      <div data-capstone="dag" data-nodes={probe.dag.nodes.length} className="mt-3">
        <svg viewBox="0 0 788 370" width="100%" role="img" className="text-ink">
          <title>The recipe: averages, then one day, then the quarter total.</title>
          <defs>
            <marker id="capstone-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L7,3 L0,6 Z" className="fill-accent" />
            </marker>
          </defs>
          {probe.dag.edges.map(([fromId, toId]) => {
            const from = byId.get(fromId);
            const to = byId.get(toId);
            if (!from || !to) return null;
            const x1 = from.x + from.w / 2;
            const y1 = from.y + from.h;
            const x2 = to.x + to.w / 2;
            const y2 = to.y;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2 - 1}
                className="stroke-accent"
                strokeWidth={1.6}
                markerEnd="url(#capstone-arrow)"
              />
            );
          })}
          {RECIPE_BOXES.map((box) => (
            <g key={box.id}>
              <rect
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx={6}
                className={box.n >= 9 ? "fill-surface stroke-accent" : "fill-surface stroke-ink"}
                strokeWidth={box.n >= 9 ? 2 : 1.25}
              />
              <text x={box.x + box.w / 2} y={box.y + 26} textAnchor="middle" fontSize={13} fill="currentColor">
                {box.line1}
              </text>
              <text x={box.x + box.w / 2} y={box.y + 44} textAnchor="middle" fontSize={12} fill="currentColor">
                {box.line2}
              </text>
            </g>
          ))}
        </svg>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
          {RECIPE_BOXES.map((box) => (
            <li key={box.id}>{plain.get(box.id)}</li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
