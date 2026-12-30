import { equityText, type OfferView, WORK_LABELS } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { decideText, money, teamText, yearOneText } from './format.ts';

interface Row {
  label: string;
  cell: (v: OfferView, mixed: boolean) => ReactNode;
}

function LevelCell({ v }: { v: OfferView }) {
  return <>{v.levelName ?? '—'}{v.askedFor && <> <span className="offer-warning">(asked for {v.askedFor})</span></>}</>;
}

function EquityCell({ v }: { v: OfferView }) {
  const { main, terms } = equityText(v.offer.equity);
  return <>{main}{terms && <span className="hint offer-terms">{terms}</span>}</>;
}

function YearOneCell({ v, mixed }: { v: OfferView; mixed: boolean }) {
  const { total, extra, hint } = yearOneText(v.yearOne, v.offer.currency, mixed);
  return <><b>{total}</b>{extra}{hint && <span className="hint offer-terms">{hint}</span>}</>;
}

const ROWS: readonly Row[] = [
  { label: 'Level on your scale', cell: (v) => <LevelCell v={v} /> },
  { label: 'Base', cell: (v, m) => money(v.offer.base, v.offer.currency, m) },
  { label: 'Bonus target', cell: (v) => (v.offer.bonusPercent === null ? '—' : `${v.offer.bonusPercent}%`) },
  { label: 'Equity', cell: (v) => <EquityCell v={v} /> },
  { label: 'Sign-on', cell: (v, m) => money(v.offer.signOn, v.offer.currency, m) },
  { label: 'Year 1 total (est.)', cell: (v, m) => <YearOneCell v={v} mixed={m} /> },
  { label: 'Team', cell: (v) => teamText(v.offer) },
];
const WORK_ROW: Row = { label: 'Where you work', cell: (v) => (v.offer.work ? WORK_LABELS[v.offer.work] : '—') };
const DECIDE_ROW: Row = { label: 'Decide by', cell: (v) => decideText(v.offer.decideBy, v.daysLeft) };

/** The side-by-side comparison (FR-001, wireframe note 1): offers are columns, terms are rows. */
export function OfferTable({ offers, mixed }: { offers: readonly OfferView[]; mixed: boolean }) {
  const rows = [...ROWS, ...(offers.some((v) => v.offer.work !== null) ? [WORK_ROW] : []), DECIDE_ROW];
  return (
    <div className="table-wrap offer-table-wrap">
      <table className="question-table offer-table">
        <caption className="visually-hidden">Your offers side by side</caption>
        <thead>
          <tr>
            <td />
            {offers.map((v) => <th key={v.offer.slug} scope="col"><Link to={`/roles/${encodeURIComponent(v.role.slug)}`}>{v.head}</Link></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {offers.map((v) => <td key={v.offer.slug}>{r.cell(v, mixed)}</td>)}
            </tr>
          ))}
          <tr>
            <th scope="row"><span className="visually-hidden">Edit</span></th>
            {offers.map((v) => <td key={v.offer.slug}><Link to={`/offers/${encodeURIComponent(v.offer.slug)}/edit`} aria-label={`Edit ${v.role.company} offer`}>Edit</Link></td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
