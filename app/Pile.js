import { useEffect, useMemo, useRef, useState } from "react";
import { NODES, reach } from "./network";

/** Opens a folded block: everything inside it, by country, with a filter. */
export default function Pile({ block, onPick, onClose }) {
  const box = useRef(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (block) {
      setFilter("");
      box.current.showModal();
      box.current.focus(); // not the filter, which would open the keyboard on phones
    } else box.current.close();
  }, [block]);

  const groups = useMemo(() => {
    if (!block) return [];
    const q = filter.trim().toLowerCase();
    const by = new Map();
    for (const id of block.ids) {
      const n = NODES[id];
      if (q && !`${n.name} ${n.event || n.country || ""}`.toLowerCase().includes(q)) continue;
      const g = n.country || "";
      by.set(g, [...(by.get(g) || []), n]);
    }
    return [...by].sort((a, b) => b[1].length - a[1].length);
  }, [block, filter]);

  return (
    <dialog className="pile" ref={box} tabIndex={-1} aria-labelledby="pile-title" onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()}>
      <div className="pile__head">
        <h2 id="pile-title">{block?.label}</h2>
        <input id="pile-filter" type="text" aria-label="Filter this list" placeholder="Filter this list" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" className="plain" onClick={() => box.current.close()}>Close</button>
      </div>
      <div className="pile__body">
        {groups.map(([country, items]) => (
          <section key={country}>
            {country && <h3>{country}, {items.length}</h3>}
            <ul>
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => onPick(n)}>
                    <span>{n.name}</span>
                    <span className={n.event ? "pile__event" : "pile__reach"}>{n.event ? n.event.split(" in ")[0] : n.col < 3 ? `${reach[n.id]} ${reach[n.id] === 1 ? "product" : "products"}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && <p>Nothing matches that filter.</p>}
      </div>
    </dialog>
  );
}
