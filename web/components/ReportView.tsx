"use client";

import { money, percent, type Report } from "@/lib/api";

const signed = (cents: number) => `${cents >= 0 ? "+" : "−"}${money(Math.abs(cents))}`;
const change = (share: number | null) => (share === null ? "n/a" : `${share >= 0 ? "+" : ""}${percent(share)}`);

const PLAIN: Record<Report["verdict"]["label"], string> = {
  "Great deal": "Great deal — the asking price looks well under what similar homes are worth around here.",
  Good: "Good deal — the asking price is a bit under what similar homes are worth around here.",
  Fair: "Fair price — the asking price is about what similar homes are worth around here.",
  Overpriced: "Overpriced — the asking price looks higher than what similar homes are worth around here.",
};

export function ReportSummary({
  report,
  askingCents,
  detailsOpen,
  onToggleDetails,
}: {
  report: Report;
  askingCents: number;
  detailsOpen: boolean;
  onToggleDetails: () => void;
}) {
  const { valuation: v, verdict } = report;
  const span = v.high_cents - v.low_cents || 1;
  const at = (cents: number) => `${Math.min(100, Math.max(0, ((cents - v.low_cents) / span) * 100))}%`;
  const verdictClass = verdict.label.toLowerCase().replace(" ", "-");

  return (
    <section className="band" id="report">
      <div className="wrap">
        <div className="band-grid">
          <div>
            <p className={`status ${verdictClass}`}>{verdict.label === "Good" ? "Good deal" : verdict.label}</p>
            <p className="lead">{PLAIN[verdict.label]}</p>
            <p className="kicker">Our estimate of a fair price</p>
            <p className="figure">{money(v.fair_cents)}</p>
            <p className="lead">The listing asks {money(askingCents)}.</p>
            <button type="button" className="text-toggle" onClick={onToggleDetails} aria-expanded={detailsOpen}>
              {detailsOpen ? "Hide details" : "More details"}
            </button>
          </div>
          {detailsOpen && (
            <div>
              <p className="lead detail-math">
                Asking is {money(Math.abs(verdict.gap_cents))} ({percent(Math.abs(verdict.gap_share))})
                {verdict.gap_cents >= 0 ? " above" : " below"} the estimate. Most similar homes fall between{" "}
                {money(v.low_cents)} and {money(v.high_cents)}.
              </p>
              <div className="range" aria-label={`Usual price range ${money(v.low_cents)} to ${money(v.high_cents)}`}>
                <span className="marker fair" style={{ left: at(v.fair_cents) }} title="Fair value" />
                <span className="marker asking" style={{ left: at(askingCents) }} title="Asking" />
              </div>
              <p className="range-labels">
                <span>{money(v.low_cents)}</span>
                <span><i className="key fair" /> fair value <i className="key asking" /> asking</span>
                <span>{money(v.high_cents)}</span>
              </p>
            </div>
          )}
        </div>
        {report.notes.map((n) => <p key={n} className="note">{n}</p>)}
      </div>
    </section>
  );
}

export function ReportDetails({ report }: { report: Report }) {
  const { valuation: v, market, costs, investor } = report;

  return (
    <article className="report">
      <section className="block">
        <h2>Why this estimate</h2>
        <ul className="reasons">
          {v.reasons.map((r) => (
            <li key={r.text}>
              <span className={r.dollars_cents >= 0 ? "up" : "down"}>{signed(r.dollars_cents)}</span>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
        <p className="muted">
          {v.reasons.length ? "Compared with" : "This is the benchmark price of"} a typical home in this
          market ({money(v.benchmark_cents)} in {v.benchmark_month}).
          {report.price_per_sqft_cents !== null && report.fair_per_sqft_cents !== null &&
            ` Asking ${money(report.price_per_sqft_cents)}/sq ft against fair ${money(report.fair_per_sqft_cents)}/sq ft.`}
        </p>
      </section>

      {report.red_flags.length > 0 && (
        <section className="block">
          <h2>Things to double-check</h2>
          <ul className="flags">{report.red_flags.map((f) => <li key={f}>{f}</li>)}</ul>
        </section>
      )}

      <section className="block">
        <h2>Market</h2>
        <dl>
          <dt>Area prices, past year</dt><dd>{change(market.hpi.change_1y)}</dd>
          <dt>Past five years</dt><dd>{change(market.hpi.change_5y)}</dd>
          <dt>From the {market.hpi.peak_month} peak</dt><dd>{change(market.hpi.from_peak)}</dd>
          {market.area && (
            <>
              <dt>{market.area.area}, {market.area.month}</dt>
              <dd>{market.area.balance} (sales vs new listings {market.area.snlr}%)</dd>
              <dt>Average days on market</dt><dd>{market.area.avg_days_on_market}</dd>
              <dt>Sold vs asking</dt><dd>{percent(market.area.sale_to_list, 0)}</dd>
            </>
          )}
        </dl>
      </section>

      <section className="block">
        <h2>Cost to own</h2>
        <dl>
          <dt>Down payment</dt><dd>{money(costs.down_payment_cents)}</dd>
          <dt>Mortgage insurance (if under 20% down)</dt><dd>{money(costs.cmhc_premium_cents)}</dd>
          <dt>Mortgage</dt><dd>{money(costs.mortgage_cents)}</dd>
          <dt>Monthly payment</dt><dd><strong>{money(costs.monthly_payment_cents)}</strong></dd>
          <dt>Land transfer tax (closing cost)</dt><dd>{money(costs.land_transfer_tax_cents)}</dd>
          {costs.stress_test && (
            <>
              <dt>Bank stress test at {percent(costs.stress_test.qualifying_rate, 2)}</dt>
              <dd>
                {costs.stress_test.passes ? "Passes" : "Fails"} (housing costs {percent(costs.stress_test.gds)} of
                income, all debts {percent(costs.stress_test.tds)})
              </dd>
            </>
          )}
        </dl>
      </section>

      {investor && (
        <section className="block">
          <h2>As a rental</h2>
          <dl>
            <dt>Rent</dt>
            <dd>
              {money(investor.rent_cents)}/mo
              {investor.rent_source !== "you" &&
                ` (area average from CMHC, ${investor.rent_source.survey})`}
            </dd>
            <dt>Gross yield</dt><dd>{percent(investor.gross_yield)}</dd>
            <dt>Monthly cash flow</dt><dd className={investor.cash_flow_cents >= 0 ? "up" : "down"}>{signed(investor.cash_flow_cents)}</dd>
          </dl>
          {investor.rent_source !== "you" && (
            <p className="muted">That rent average is for apartments, so for a house treat it as a low end.</p>
          )}
        </section>
      )}
    </article>
  );
}
