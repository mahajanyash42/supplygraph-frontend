import { NODES, EDGES } from "./data";

export { NODES };
export const SIZES = [0, 1, 2, 3].map((col) => NODES.filter((n) => n.col === col).length);
export const TIERS = ["upstream suppliers", "suppliers", "parts", "products"];
const ONE = ["supplier", "supplier", "part", "product"];

const out = NODES.map(() => []);
const into = NODES.map(() => []);
for (const [a, b] of EDGES) {
  out[a].push(b);
  into[b].push(a);
}

function walk(start, next) {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) for (const n of next[queue.pop()]) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  return seen;
}
export const downstream = (id) => walk(id, out);
export const upstream = (id) => walk(id, into);
export const inTier = (ids, col) => [...ids].filter((id) => NODES[id].col === col);

// How many products each node touches: what decides who gets a block of its own.
export const reach = NODES.map((n) => (n.col === 3 ? into[n.id].length : inTier(downstream(n.id), 3).length));
export const troubled = NODES.filter((n) => n.event).sort((a, b) => reach[b.id] - reach[a.id]);

const plural = (n, col) => `${n.toLocaleString("en-US")} more ${n === 1 ? ONE[col] : TIERS[col === 0 ? 1 : col]}`;

/**
 * The only thing the screen ever draws: at most `cap` blocks a tier, and the strongest links.
 * focus is a node id, or null for the overview (disrupted suppliers first).
 * A network small enough to fit stays on screen whole; a bigger one narrows to the chain in focus.
 */
export function viewOf(focus, cap, phone = false) {
  const touched = focus === null ? null : new Set([...upstream(focus), ...downstream(focus)]);
  const fits = Math.max(...SIZES) <= cap;
  const chain = fits ? null : touched;
  const blockOf = new Map();
  const blocks = [];
  const counts = [];

  for (let col = 0; col < 4; col++) {
    const all = NODES.filter((n) => n.col === col && (!chain || chain.has(n.id)));
    counts.push(touched ? inTier(touched, col).length : all.length);
    // When everything fits, order never depends on focus: links must keep their place between views.
    all.sort((a, b) => (!fits && (b.id === focus) - (a.id === focus)) || (!chain && !!b.event - !!a.event) || reach[b.id] - reach[a.id] || a.id - b.id);

    // Products the shutdown misses: named if they fit, folded if they don't.
    const missed = chain && col === 3 && NODES[focus].col < 3 ? NODES.filter((n) => n.col === 3 && !chain.has(n.id)) : [];
    const named = all.length + missed.length <= cap;
    const room = cap - (missed.length ? (named ? missed.length : 1) : 0);
    const shown = all.length > room ? all.slice(0, room - 1) : all;
    const rest = all.slice(shown.length);

    const mine = shown.map((n) => ({ key: `n${n.id}`, col, node: n, ids: [n.id] }));
    if (rest.length) mine.push({ key: `g${col}`, col, label: plural(rest.length, col), trouble: rest.filter((n) => n.event).length, ids: rest.map((n) => n.id) });
    mine.forEach((b) => b.ids.forEach((id) => blockOf.set(id, b)));
    if (named) missed.forEach((n) => mine.push({ key: `n${n.id}`, col, node: n, spared: true, ids: [n.id] }));
    else if (missed.length) mine.push({ key: "spared", col, label: `${missed.length} still shipping`, spared: true, ids: missed.map((n) => n.id) });
    blocks.push(mine);
  }

  // Thousands of links fold into one per pair of blocks.
  const pairs = new Map();
  for (const [a, b] of EDGES) {
    const p = blockOf.get(a), q = blockOf.get(b);
    if (!p || !q) continue;
    const key = `${p.key}>${q.key}`;
    const pair = pairs.get(key) || { key, from: p, to: q, weight: 0 };
    pair.weight++;
    pairs.set(key, pair);
  }
  const ranked = [...pairs.values()].sort((a, b) => b.weight - a.weight);
  const links = new Set();
  for (const b of blocks.flat()) { // nobody is left unconnected
    const o = ranked.find((p) => p.from === b), i = ranked.find((p) => p.to === b);
    if (o) links.add(o);
    if (i) links.add(i);
  }
  for (const p of ranked) if (links.size < 20) links.add(p);

  // Order each tier by where its goods come from, folded blocks last.
  const seat = new Map();
  const longest = Math.max(...blocks.map((mine) => mine.length));
  blocks.forEach((mine) => {
    const pull = (b) => {
      const from = [...links].filter((l) => l.to === b).map((l) => seat.get(l.from) ?? 0);
      return from.length ? from.reduce((x, y) => x + y, 0) / from.length : 0;
    };
    const rank = new Map(mine.map((b) => [b, b.spared ? 99 : b.node ? pull(b) : 98]));
    if (mine[0]?.col) mine.sort((a, b) => rank.get(a) - rank.get(b));
    // Phones set each tier to its own count; wider screens keep one rhythm across tiers.
    mine.seats = phone ? (mine.length > 4 ? 5 : 4) : Math.max(longest, 5);
    const step = 80 / (mine.seats - 1);
    mine.forEach((b, i) => {
      b.row = 50 + (i - (mine.length - 1) / 2) * step;
      seat.set(b, b.row);
    });
  });

  for (const b of blocks.flat()) b.on = !touched || touched.has(b.ids[0]);
  return { key: `${fits ? "all" : focus}/${cap}/${phone}`, fits, blocks, counts, links: [...links] };
}

export function search(text, limit = 7) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const score = (n) => {
    const name = n.name.toLowerCase();
    if (name.startsWith(q)) return 3;
    if (name.includes(` ${q}`)) return 2;
    if (name.includes(q)) return 1;
    return [n.event, ...(n.aliases || [])].some((s) => s?.toLowerCase().includes(q)) ? 0.5 : 0;
  };
  return NODES.map((n) => [score(n), n]).filter(([s]) => s).sort((a, b) => b[0] - a[0] || reach[b[1].id] - reach[a[1].id]).slice(0, limit).map(([, n]) => n);
}

export const shortName = (n) => n.name.replace(/( Inc| Co| Ltd| Corp)?\.$/, "");

/** The first item a question names, by name or by its site. */
export function nodeNamedIn(text) {
  const t = text.toLowerCase();
  let best = null;
  let bestAt = Infinity;
  for (const n of NODES) {
    for (const name of [shortName(n), ...(n.aliases || [])]) {
      const at = t.indexOf(name.toLowerCase());
      if (at >= 0 && at < bestAt) {
        best = n;
        bestAt = at;
      }
    }
  }
  return best;
}

/**
 * A question worth asking about an item. The wording follows eval/eval_questions.json
 * in supplygraph-rag, where these question styles are the ones the agent answers well.
 */
export function questionFor(n) {
  if (n.site) return `Which products are impacted by the ${n.site}, and how long until it's resolved?`;
  if (n.col === 3) return `Which suppliers, at every tier, does the ${n.name} depend on?`;
  if (n.col === 2) return `If something goes wrong with the supplier providing our ${n.name.toLowerCase()}, which products suffer?`;
  return `Which products would be impacted if ${n.name} stopped operating?`;
}
