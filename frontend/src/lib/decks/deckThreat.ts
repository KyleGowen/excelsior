export const MAX_TOTAL_THREAT = 76; // Display denominator; eligibility is server-owned.
export function formatThreatDisplay(total:number):string { return total > MAX_TOTAL_THREAT ? `${total}/${MAX_TOTAL_THREAT}` : String(total); }
export function formatThreatTooltip(total:number):string { return `Threat: ${formatThreatDisplay(total)}`; }

export function formatDeckEditorThreatTooltip(total: number): string {
  const remaining = MAX_TOTAL_THREAT - total;
  return `${formatThreatTooltip(total)}.  Remaining: ${remaining}`;
}
