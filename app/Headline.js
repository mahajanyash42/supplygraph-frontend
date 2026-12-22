import { useLayoutEffect, useRef } from "react";

/**
 * A headline that always runs edge to edge. The type stretches along its width axis (62 to 125)
 * first, and only then changes size, so short lines go wide and long lines go narrow.
 */
function Line({ children, tall }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => {
      const room = el.parentElement.clientWidth;
      const widthAt = (stretch) => {
        el.style.fontStretch = `${stretch}%`;
        return el.scrollWidth;
      };
      el.style.fontSize = `${tall()}px`;
      const narrow = widthAt(62), wide = widthAt(125);
      const stretch = Math.min(125, Math.max(62, 62 + ((room - narrow) / (wide - narrow)) * 63));
      const now = widthAt(stretch);
      if (now > room || stretch < 125) el.style.fontSize = `${(tall() * room) / now}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el.parentElement);
    document.fonts?.ready.then(fit);
    return () => watch.disconnect();
  });
  return <span ref={ref}>{children}</span>;
}

const oneLine = () => Math.min(innerWidth * 0.07, innerHeight * 0.125);
const twoLines = () => innerWidth * 0.125;

export default function Headline({ first, second, stopped }) {
  return (
    <h1 className={stopped ? "is-stopped" : undefined}>
      <span className="visually-hidden">{`${first} ${second}`}</span>
      <span className="headline headline--wide" aria-hidden="true">
        <Line tall={oneLine}>{`${first} ${second}`}</Line>
      </span>
      <span className="headline headline--phone" aria-hidden="true">
        <Line tall={twoLines}>{first}</Line>
        <Line tall={twoLines}>{second}</Line>
      </span>
    </h1>
  );
}
