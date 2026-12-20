export interface OfferInput {
  id: string;
  company: string;
  role: string;
  currency: string;
  base: number;
  bonusPct: number; // e.g., 15 means 15%
  annualEquity: number;
  signOn: number;
  commuteCostYear: number;
  ptoDays: number;
  weeklyHours: number;
}

export interface OfferComputed {
  bonusCash: number;
  ongoingAnnual: number;
  yearOneTotal: number;
  netAfterCommute: number;
  effectiveHourly: number;
}

export function computeOfferTotals(offer: OfferInput): OfferComputed {
  const base = Math.max(0, Number(offer.base) || 0);
  const bonusPct = Math.max(0, Number(offer.bonusPct) || 0);
  const annualEquity = Math.max(0, Number(offer.annualEquity) || 0);
  const signOn = Math.max(0, Number(offer.signOn) || 0);
  const commute = Math.max(0, Number(offer.commuteCostYear) || 0);
  const pto = Math.max(0, Math.min(60, Number(offer.ptoDays) || 0));
  const weeklyHours = Math.max(10, Math.min(80, Number(offer.weeklyHours) || 40));

  const bonusCash = Math.round(base * (bonusPct / 100));
  const ongoingAnnual = Math.round(base + bonusCash + annualEquity);
  const yearOneTotal = Math.round(ongoingAnnual + signOn);
  const netAfterCommute = Math.round(ongoingAnnual - commute);

  const workWeeks = Math.max(1, 52 - pto / 5);
  const annualHours = workWeeks * weeklyHours;
  const effectiveHourly = annualHours > 0 ? Math.round(netAfterCommute / annualHours) : 0;

  return {
    bonusCash,
    ongoingAnnual,
    yearOneTotal,
    netAfterCommute,
    effectiveHourly,
  };
}
