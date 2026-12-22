// The sample supply network the backend was loaded with.
// Mirrors data/generate_data.py in supplygraph-rag. Update both together.
//
// tier: 0 upstream supplier, 1 supplier, 2 part, 3 product.
// event and site: a reported disruption, short for the map and spelled out for questions.
// aliases: other ways a question may name it.
const ITEMS = {
  S06: { tier: 0, name: "Del Rio Semiconductors", event: "Fire in Mexico", site: "fire at the Mexico chip sub-fab", aliases: ["Mexico chip sub-fab"] },
  S05: { tier: 0, name: "Lithium Mine Corp.", event: "Flood in Vietnam", site: "flood at the Vietnam lithium mine", aliases: ["Vietnam lithium mine"] },
  S01: { tier: 1, name: "PowerCell Inc.", aliases: ["Vietnam battery plant"] },
  S02: { tier: 1, name: "Northline Chips", event: "Strike in Taiwan", site: "strike at the Taiwan chip fab", aliases: ["Taiwan chip fab", "Taiwan strike"] },
  S03: { tier: 1, name: "Delta Wiring Co.", aliases: ["Mexico wiring plant"] },
  S04: { tier: 1, name: "Vantage Displays", aliases: ["South Korea display plant"] },
  S07: { tier: 1, name: "Ganges Casings Ltd.", event: "Port closure in India", site: "port closure near the India casing plant", aliases: ["India casing plant"] },
  CM1: { tier: 2, name: "Battery Cell" },
  CM2: { tier: 2, name: "Processor Chip" },
  CM3: { tier: 2, name: "Wiring Harness" },
  CM4: { tier: 2, name: "Display Panel" },
  CM5: { tier: 2, name: "Phone Casing" },
  P01: { tier: 3, name: "Aurora Smartphone" },
  P02: { tier: 3, name: "NimbusBook Laptop" },
  P03: { tier: 3, name: "Orion Tablet" },
};

// Who feeds whom, following the goods.
const FEEDS = {
  S05: ["S01"], S06: ["S02"],
  S01: ["CM1"], S02: ["CM2"], S03: ["CM3"], S04: ["CM4"], S07: ["CM5"],
  CM1: ["P01", "P02"], CM2: ["P01", "P02", "P03"], CM3: ["P02"], CM4: ["P01", "P03"], CM5: ["P03"],
};

const codes = Object.keys(ITEMS);
export const NODES = codes.map((code, id) => ({ id, code, col: ITEMS[code].tier, ...ITEMS[code] }));
export const EDGES = Object.entries(FEEDS).flatMap(([from, to]) => to.map((t) => [codes.indexOf(from), codes.indexOf(t)]));
