// Renders the small part of Markdown the model uses: paragraphs, lists and bold.

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    /^\*\*[^*]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

export default function AnswerText({ text }) {
  const blocks = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      blocks.push(null);
      continue;
    }
    const item = /^(?:([-*•])|\d+[.)])\s+(.*)$/.exec(line);
    const type = !item ? "p" : item[1] ? "ul" : "ol";
    const content = item ? item[2] : line.replace(/^#{1,6}\s+/, "");
    const last = blocks[blocks.length - 1];
    if (last && last.type === type && type !== "p") last.lines.push(content);
    else blocks.push({ type, lines: [content] });
  }

  return blocks.filter(Boolean).map((b, i) => {
    if (b.type === "p") return <p key={i}>{inline(b.lines[0])}</p>;
    const List = b.type;
    return (
      <List key={i}>
        {b.lines.map((l, j) => <li key={j}>{inline(l)}</li>)}
      </List>
    );
  });
}
