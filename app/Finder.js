import { useMemo, useState } from "react";
import { reach, search } from "./network";

const KIND = ["Upstream supplier", "Supplier", "Part", "Product"];

/** Type a few letters, jump to any name in the network. */
export default function Finder({ onPick }) {
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const found = useMemo(() => search(text), [text]);
  const showing = open && text.trim() !== "";

  const choose = (n) => {
    onPick(n);
    setText("");
    setOpen(false);
  };

  return (
    <div className="finder" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input
        id="finder"
        type="text"
        role="combobox"
        autoComplete="off"
        aria-label="Find a supplier, part or product"
        aria-expanded={showing}
        aria-controls="finder-list"
        aria-activedescendant={showing && found[at] ? `found-${found[at].id}` : undefined}
        placeholder="Find a supplier, part or product"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setAt(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, found.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter" && found[at]) { e.preventDefault(); choose(found[at]); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {showing && (
        <ul id="finder-list" role="listbox" aria-label="Matches">
          {found.map((n, i) => (
            <li key={n.id} id={`found-${n.id}`} role="option" aria-selected={i === at} onPointerDown={(e) => { e.preventDefault(); choose(n); }} onPointerEnter={() => setAt(i)}>
              <span>{n.name}</span>
              <span className="finder__kind">{n.event || KIND[n.col]}{n.col < 3 && `, ${reach[n.id]} ${reach[n.id] === 1 ? "product" : "products"}`}</span>
            </li>
          ))}
          {!found.length && <li className="finder__none">Nothing by that name. Try a place, like Taiwan.</li>}
        </ul>
      )}
    </div>
  );
}
