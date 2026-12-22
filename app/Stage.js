import { useEffect, useRef } from "react";
import { SIZES, TIERS } from "./network";
import { createFlow } from "./flow";

const count = (n) => n.toLocaleString("en-US");

/** Draws one view. depth: how far the shutdown has travelled, by tier; -1 when everything runs. */
export default function Stage({ view, focus, depth, running, hurry, onPick, onOpen }) {
  const stage = useRef(null);
  const canvas = useRef(null);
  const flow = useRef(null);
  const latest = useRef(view);
  latest.current = view;

  const isDown = (b) => focus && focus.col < 3 && b.on && !b.spared && b.col >= focus.col && b.col - focus.col <= depth && (b.col > focus.col || b.ids[0] === focus.id);

  const measure = () => {
    const root = stage.current;
    const vertical = matchMedia("(max-width: 48rem)").matches;
    const box = {};
    for (const li of root.querySelectorAll("li[data-key]")) {
      const slab = li.firstElementChild;
      box[li.dataset.key] = { x: li.offsetLeft, y: li.offsetTop, w: slab.offsetWidth, h: slab.offsetHeight };
    }
    const links = latest.current.links.map(({ from, to }) => {
      const p = box[from.key], q = box[to.key];
      return vertical
        ? { x1: p.x, y1: p.y + p.h / 2 - 6, x2: q.x, y2: q.y - q.h / 2 + 6 }
        : { x1: p.x + p.w / 2 - 8, y1: p.y, x2: q.x - q.w / 2 + 8, y2: q.y };
    });
    flow.current.layout(root.clientWidth, root.clientHeight, links, vertical, latest.current.key);
  };

  useEffect(() => {
    const css = getComputedStyle(stage.current);
    flow.current = createFlow(canvas.current, { grain: css.getPropertyValue("--color-ink"), spill: css.getPropertyValue("--color-stop") });
    const resize = new ResizeObserver(measure);
    resize.observe(stage.current);
    document.fonts?.ready.then(measure);
    return () => {
      resize.disconnect();
      flow.current.destroy();
    };
  }, []);

  useEffect(measure, [view.key]);

  useEffect(() => {
    const product = focus?.col === 3;
    flow.current.setLinks(
      (e) => !isDown(view.links[e].from),
      (e) => !product || (view.links[e].from.on && view.links[e].to.on)
    );
  }, [view, depth]);

  useEffect(() => {
    if (running) flow.current.play();
    else flow.current.pause();
  }, [running]);

  useEffect(() => flow.current.setRate(hurry ? 3.2 : 1), [hurry]);

  return (
    <section
      className={depth >= 0 ? "stage is-shaken" : "stage"}
      ref={stage}
      aria-label="Sample supply chain"
      onPointerMove={(e) => {
        const r = stage.current.getBoundingClientRect();
        flow.current.setPointer(e.clientX - r.left, e.clientY - r.top);
      }}
      onPointerLeave={() => flow.current.setPointer(-999, -999)}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {view.blocks.map((mine, col) => (
        <div className="tier" key={col} style={{ "--col": col, "--seats": mine.seats }}>
          <h2>{focus && !view.fits ? `${count(view.counts[col])} of ${count(SIZES[col])} ${TIERS[col]}` : `${count(SIZES[col])} ${TIERS[col]}`}</h2>
          <ul>
            {mine.map((b, i) => {
              const down = isDown(b);
              const state = col === 3 ? "Hit" : b.node === focus ? "Shut down" : "Runs dry";
              const cls = ["slab", down && "is-down", !b.node && "slab--pile", (b.spared || (focus?.col === 3 && !b.on)) && "is-quiet", focus && b.node === focus && "is-picked"].filter(Boolean).join(" ");
              return (
                <li key={b.key} data-key={b.key} style={{ "--row": b.row, "--lean": i % 2 ? 1 : -1 }}>
                  <button type="button" className={cls} onClick={() => (b.node ? onPick(b.node) : onOpen(b))}>
                    <span className="slab__name">{b.node ? b.node.name : b.label}</span>
                    {down ? (
                      <span className="slab__state">{b.node ? state : (col === 3 ? "All hit" : "All run dry")}</span>
                    ) : col === 3 && b.node && focus && focus.col < 3 && depth >= 3 - focus.col ? (
                      <span className="slab__state">Still shipping</span>
                    ) : b.node?.event ? (
                      <span className="slab__event">{b.node.event}</span>
                    ) : b.trouble ? (
                      <span className="slab__event">{b.trouble} in trouble</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
