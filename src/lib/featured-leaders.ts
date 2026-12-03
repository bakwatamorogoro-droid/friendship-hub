/**
 * Nyadhifa zinazoonyeshwa kwenye sehemu ya "Kutana na Viongozi Wetu".
 * "Waziri Mkuu" ni jina la umma la "Katibu Mkuu" katika mfumo huu, kwa hiyo
 * tunakubali majina yote mawili ili data ya zamani na mpya ionekane.
 */
const FEATURED_POSITION_ORDER = [
  "Makamu wa Rais",
  "Waziri Mkuu",
  "Katibu Mkuu",
  "Katibu",
] as const;

type FeaturedLeader = {
  position: string;
  sort_order: number;
};

function rank(position: string): number {
  const index = FEATURED_POSITION_ORDER.indexOf(
    position as (typeof FEATURED_POSITION_ORDER)[number],
  );
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function sortFeaturedLeaders<T extends FeaturedLeader>(leaders: T[]): T[] {
  const seenRanks = new Set<number>();
  return leaders
    .filter((leader) => rank(leader.position) !== Number.MAX_SAFE_INTEGER)
    .sort((a, b) => rank(a.position) - rank(b.position) || a.sort_order - b.sort_order)
    .filter((leader) => {
      const leaderRank = rank(leader.position);
      if (seenRanks.has(leaderRank)) return false;
      seenRanks.add(leaderRank);
      return true;
    });
}
