"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AnswerText from "./AnswerText";
import Finder from "./Finder";
import Headline from "./Headline";
import Pile from "./Pile";
import Stage from "./Stage";
import { NODES, SIZES, nodeNamedIn, questionFor, shortName, troubled, upstream, viewOf } from "./network";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const EXAMPLES = [
  ["Mexico fire", "Which products are affected by the fire at the Mexico chip sub-fab, and how long until it resolves?"],
  ["Aurora Smartphone", "Which suppliers, at every tier, does the Aurora Smartphone depend on?"],
  ["Taiwan strike", "How long will the Taiwan strike likely last, based on similar past events?"],
];
const ROUTE_LABELS = {
  graph: "Found by following supplier links (graph traversal)",
  vector: "Found in the disruption reports (semantic search)",
  hybrid: "Found by following supplier links and reading the disruption reports",
};
const STEP = 620;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// How many blocks fit in a tier on this screen.
const roomFor = () => {
  const phone = matchMedia("(max-width: 48rem)").matches;
  if (phone) return { phone, cap: Math.max(...SIZES) <= 5 ? 5 : 4 };
  return { phone, cap: Math.max(5, Math.min(7, Math.floor((innerHeight - 395) / 80))) };
};

export default function Home() {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [focus, setFocus] = useState(null);
  const [depth, setDepth] = useState(-1);
  const [pile, setPile] = useState(null);
  const [room, setRoom] = useState({ phone: false, cap: 6 });
  const [moving, setMoving] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const timers = useRef([]);
  const touched = useRef(false);

  const view = useMemo(() => viewOf(focus ? focus.id : null, room.cap, room.phone), [focus, room]);

  useEffect(() => {
    const fit = () => setRoom((now) => {
      const next = roomFor();
      return next.cap === now.cap && next.phone === now.phone ? now : next;
    });
    fit();
    if (calm()) setMoving(false);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!loading) return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [loading]);

  /** Brings one chain on screen, then shuts it down tier by tier. */
  const show = useCallback((node) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setFocus(node);
    setPile(null);
    setDepth(-1);
    if (!node || node.col === 3) return;
    if (calm()) return setDepth(3);
    for (let d = 0; d <= 3 - node.col; d++) timers.current.push(setTimeout(() => setDepth(d), 450 + d * STEP));
  }, []);

  useEffect(() => {
    if (calm()) return;
    const demo = setTimeout(() => !touched.current && show(troubled[0]), 2600);
    const undo = setTimeout(() => !touched.current && show(null), 8600);
    return () => {
      clearTimeout(demo);
      clearTimeout(undo);
      timers.current.forEach(clearTimeout);
    };
  }, [show]);

  function pick(node) {
    touched.current = true;
    const next = node && node === focus ? null : node;
    show(next);
    setQuestion(next ? questionFor(next) : "");
    setResult(null);
    setError(null);
  }

  async function askQuestion(q) {
    const text = q ?? question;
    if (!text.trim()) return;
    touched.current = true;
    setLoading(true);
    setError(null);
    setResult(null);
    setAsked(text);
    const about = nodeNamedIn(text);
    if (about && about !== focus) show(about);
    try {
      const res = await fetch(`${API_URL}/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: text }) });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      setResult(await res.json());
    } catch (err) {
      setError("Couldn't reach the backend. It may be waking up from sleep (free tier). Try again in about 30 seconds.");
    } finally {
      setLoading(false);
    }
  }

  const hits = focus && focus.col < 3 && depth >= 3 - focus.col ? view.counts[3] : 0;
  let first = `${troubled.length} suppliers in trouble.`;
  let second = "Pick one to see what breaks.";
  if (focus?.col === 3) {
    first = `${focus.name} needs`;
    second = `${[...upstream(focus.id)].filter((id) => NODES[id].col < 2).length} suppliers to exist.`;
  } else if (focus) {
    first = `${shortName(focus)} ${focus.col === 2 ? "runs out." : "stops."}`;
    second = `${hits} of ${SIZES[3]} products hit.`;
  }

  return (
    <main className="yard">
      <header className="top">
        <p className="wordmark">SupplyGraph</p>
        <Finder onPick={(n) => { touched.current = true; if (n !== focus) pick(n); }} />
        {focus && <button type="button" className="plain" onClick={() => pick(null)}>Show all</button>}
        <button type="button" className="plain top__motion" onClick={() => setMoving((m) => !m)}>{moving ? "Pause motion" : "Play motion"}</button>
      </header>

      <Headline first={first} second={second} stopped={hits > 0} />

      <Stage view={view} focus={focus} depth={depth} running={moving} hurry={loading} onPick={pick} onOpen={(b) => { touched.current = true; setPile(b); }} />

      <div className="dock">
        <form className="ask" onSubmit={(e) => { e.preventDefault(); askQuestion(); }}>
          <label htmlFor="question">{focus && !result ? (focus.col === 3 ? "Now ask about it" : "Now ask why") : "Ask the supply chain"}</label>
          <div className="ask__row">
            <textarea id="question" name="question" rows={2} value={question} onChange={(e) => { touched.current = true; setQuestion(e.target.value); }} placeholder="Which products would be impacted if Northline Chips stopped operating?" />
            <button type="submit" className="go" disabled={loading} aria-busy={loading}>{loading ? "Thinking…" : "Ask"}</button>
          </div>
          <div className="tries">
            <span>Try</span>
            {EXAMPLES.map(([label, q]) => (
              <button key={label} type="button" className="plain" title={q} disabled={loading} onClick={() => { setQuestion(q); askQuestion(q); }}>{label}</button>
            ))}
          </div>
        </form>

        <div className="reply" aria-live="polite">
          {loading && (
            <>
              <p className="reply__text">
                {seconds < 8
                  ? "Following the supply chain."
                  : "Still working. The server sleeps when nobody is using it, so the first answer can take a minute or two."}
              </p>
              <p className="reply__note" aria-hidden="true">{seconds} s</p>
            </>
          )}
          {error && (
            <>
              <p className="reply__text reply__text--fault">{error}</p>
              <button type="button" className="plain" onClick={() => askQuestion(asked)}>Try again</button>
            </>
          )}
          {result && (
            <>
              <div className="reply__text"><AnswerText text={result.answer} /></div>
              <p className="reply__note">{ROUTE_LABELS[result.route] || `Route: ${result.route}`}</p>
            </>
          )}
          {!loading && !error && !result && (
            <p className="reply__note">The answer lands here. This is a sample supply chain, and red text marks a disruption already reported.</p>
          )}
        </div>
      </div>

      <Pile block={pile} onPick={(n) => { if (n !== focus) pick(n); else setPile(null); }} onClose={() => setPile(null)} />
    </main>
  );
}
