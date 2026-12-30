type Fact = { en: string; id: string };
type Group = { aliases: string[]; words: Set<string>; facts: Record<string, string> };

const fullCatalogLimit = 32;
const groupLimit = 6;
const topics: Record<string, string> = {
  project: 'project projects proyek',
  exp: 'experience pengalaman',
  channel: 'playground channel',
};

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Keep each project's summary, stack, status and detail together. Ties use
// publication order, so broad questions favor the curated projects.
export function createFactSelector(knowledge: Record<string, Fact>, studies: { slug: string; title: string }[]) {
  const full = Object.fromEntries(Object.entries(knowledge).map(([key, fact]) => [key, fact.en]));
  if (Object.keys(full).length <= fullCatalogLimit) return () => full;

  const profile: Record<string, string> = {};
  const titles = new Map(studies.map(({ slug, title }) => [slug, title]));
  const groups = new Map<string, Group>();
  for (const [key, fact] of Object.entries(knowledge)) {
    const [kind, slug] = key.split('.');
    if (kind === 'profile' || kind === 'piko') {
      profile[key] = fact.en;
      continue;
    }
    const id = kind + '.' + slug;
    let group = groups.get(id);
    if (!group) {
      const title = kind === 'project' ? titles.get(slug) : fact.en.split(' (')[0];
      const aliases = [slug, title || slug].map(normalize).filter(Boolean);
      group = { aliases, words: new Set(normalize(topics[kind] + ' ' + slug).split(' ')), facts: {} };
      groups.set(id, group);
    }
    group.facts[key] = fact.en;
    for (const word of normalize(fact.en + ' ' + fact.id).split(' ')) group.words.add(word);
  }

  const entries = [...groups.values()];
  const frequency = new Map<string, number>();
  for (const group of entries) {
    for (const word of group.words) frequency.set(word, (frequency.get(word) ?? 0) + 1);
  }

  return ({ question, history }: { question: string; history: string[] }) => {
    // Rare terms carry more weight. Exact names outrank incidental matches,
    // and each older question contributes half as much as the next one.
    const scores = entries.map(group => ({ group, score: 0 }));
    for (const [index, text] of [question, ...history.slice().reverse()].entries()) {
      const phrase = ' ' + normalize(text) + ' ';
      const words = new Set(phrase.trim().split(' '));
      for (const item of scores) {
        const named = item.group.aliases.some(alias => phrase.includes(' ' + alias + ' '));
        let overlap = 0;
        for (const word of words) {
          if (item.group.words.has(word)) overlap += 1 / frequency.get(word)!;
        }
        item.score += ((named ? 10 : 0) + Math.min(overlap, 4)) / (2 ** index);
      }
    }
    scores.sort((a, b) => b.score - a.score);
    const selected = { ...profile };
    for (const { group } of scores.slice(0, groupLimit)) Object.assign(selected, group.facts);
    return selected;
  };
}
