import { percentFromBps } from "../data/bulk";

export interface BulkSaving {
  name: string;
  percent: number;
  qty: number;
  listEach: number;
  paidEach: number;
  saved: number;
}

interface Line {
  name: string;
  qty: number;
  unitPrice: number;
  effectiveUnitPrice: number;
  bulkPercentBps: number;
  total: number;
}

/** What each product's bulk discount took off. Colours of one product share a line, as they share the discount. */
export function bulkSavings(lines: Line[]): BulkSaving[] {
  const found = new Map<string, BulkSaving>();
  for (const line of lines) {
    if (line.bulkPercentBps <= 0) continue;
    const key = `${line.name}:${line.unitPrice}:${line.bulkPercentBps}`;
    const saving = found.get(key) ?? {
      name: line.name,
      percent: percentFromBps(line.bulkPercentBps),
      qty: 0,
      listEach: line.unitPrice,
      paidEach: line.effectiveUnitPrice,
      saved: 0,
    };
    saving.qty += line.qty;
    saving.saved += line.unitPrice * line.qty - line.total;
    found.set(key, saving);
  }
  return [...found.values()].filter((s) => s.saved > 0);
}
