/** Best total impact achievable within capacity (items are few, so every combination is checked). */
export function bestPlan(items: { effort: number; impact: number }[], capacity: number): { impact: number; picks: number[] } {
  let best = { impact: 0, picks: [] as number[] };
  for (let mask = 0; mask < 1 << items.length; mask++) {
    let effort = 0;
    let impact = 0;
    const picks: number[] = [];
    items.forEach((it, i) => {
      if (mask & (1 << i)) {
        effort += it.effort;
        impact += it.impact;
        picks.push(i);
      }
    });
    if (effort <= capacity && impact > best.impact) best = { impact, picks };
  }
  return best;
}
