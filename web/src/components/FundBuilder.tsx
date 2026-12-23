import { useEffect, useState } from 'preact/hooks';
import { householdPerYear, perPersonPerYear, type FundPlan, type Population } from '../../../index/payouts.ts';
import { fmtNumber } from '../lib/format.ts';

/** Choose a fund size and payout rate; see the monthly check. Arithmetic in index/payouts.ts. */
export interface FundBuilderProps {
  population: Population;
  startFundUsd: number;
  startRate: number;
}

/** Fund sizes from $10B to $50T on a log slider. */
const LO = 10;
const HI = Math.log10(50_000_000_000_000);

const usd = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString('en-US')}` : `$${v.toFixed(2)}`);

export default function FundBuilder({ population, startFundUsd, startRate }: FundBuilderProps) {
  const [fund, setFund] = useState(startFundUsd);
  const [rate, setRate] = useState(startRate);
  const [people, setPeople] = useState(1);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const plan: FundPlan = { id: 'custom', name: 'Your fund', kind: 'fund', fundUsd: fund, payoutRate: rate, eligible: 'everyone', recurring: true };
  const month = perPersonPerYear(plan, population) / 12;
  const house = householdPerYear(plan, population, { adults: people, children: 0 }) / 12;
  return (
    <div class="fund">
      <div class="sim-row">
        <div class="sim-row-head"><label for="fund-size">Fund size</label><span class="num">{fmtNumber(fund, 'USD')}</span></div>
        <input id="fund-size" type="range" disabled={!ready} min={LO} max={HI} step="0.001" value={Math.log10(fund)} aria-valuetext={fmtNumber(fund, 'USD')}
          onInput={(e) => setFund(Math.round(10 ** Number((e.currentTarget as HTMLInputElement).value)))} />
      </div>
      <div class="sim-row">
        <div class="sim-row-head"><label for="fund-rate">Paid out each year</label><span class="num">{(rate * 100).toFixed(1)}%</span></div>
        <input id="fund-rate" type="range" disabled={!ready} min={0.01} max={0.1} step="0.005" value={rate}
          onInput={(e) => setRate(Number((e.currentTarget as HTMLInputElement).value))} />
      </div>
      <div class="sim-row">
        <div class="sim-row-head"><label for="fund-people">People in your household</label><span class="num">{people}</span></div>
        <input id="fund-people" type="range" disabled={!ready} min={1} max={10} step="1" value={people}
          onInput={(e) => setPeople(Number((e.currentTarget as HTMLInputElement).value))} />
      </div>
      <p class="fund-out" aria-live="polite">
        <span class="sim-big num accent">{usd(month)}</span> per person per month
        {people > 1 ? <>, <span class="num">{usd(house)}</span> for your household</> : null}.
      </p>
    </div>
  );
}
