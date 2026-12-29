/* North vs Up — rulebook.md, read into blocks.
 *
 * Reads the Markdown the rulebook uses and nothing more: headings, paragraphs,
 * bullet and numbered lists, block quotes, rules, and bold, italic and `term`
 * inline.  Two pages are drawn from what comes back: the printed rulebook
 * (tools/rulebook.mjs) and the one in the web game (app/src/ui/Rulebook.tsx).
 * It touches no files, because the web game runs it in the browser.
 */

/** The rules version, and the rulebook's blocks without its title and version line. */
export function readRulebook(md) {
  const m = md.match(/^Rules version:\s*(\S+)\s*$/m);
  if (!m) throw new Error('rulebook.md has no "Rules version:" line');
  const body = md.replace(/^# .*\n/, "").replace(/^Rules version:.*\n/m, "");
  return { version: m[1], blocks: parse(body) };
}

/* ---------------------------------------------------------------- inline */

/** A line of rulebook text, split where its bold, italic and `term` marks are. */
export function inlineParts(s) {
  const out = [];
  const text = (t) => {
    if (t) out.push({ type: "text", text: t.replace(/ -- /g, " – ").replace(/\.\.\./g, "…") });
  };
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  for (let m; (m = re.exec(s)); ) {
    text(s.slice(last, m.index));
    if (m[1] !== undefined) out.push({ type: "term", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "strong", parts: inlineParts(m[2]) });
    else out.push({ type: "em", parts: inlineParts(m[3]) });
    last = m.index + m[0].length;
  }
  text(s.slice(last));
  return out;
}

/* ----------------------------------------------------------------- blocks */

function parse(md) {
  const lines = md.split("\n");
  const blocks = [];
  let i = 0;
  const para = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para.length = 0;
  };
  while (i < lines.length) {
    const line = lines[i];
    let m;
    if (line.trim() === "") {
      flush();
      i++;
    } else if (/^---+\s*$/.test(line)) {
      flush();
      blocks.push({ type: "hr" });
      i++;
    } else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      flush();
      blocks.push({ type: "h", level: m[1].length, text: m[2].trim() });
      i++;
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flush();
      const q = [];
      while (i < lines.length && (m = lines[i].match(/^>\s?(.*)$/))) {
        q.push(m[1]);
        i++;
      }
      blocks.push({ type: "quote", blocks: parse(q.join("\n")) });
    } else if ((m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))) {
      flush();
      const ordered = /\d/.test(m[2]);
      const items = [];
      while (i < lines.length && (m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))) {
        if (/\d/.test(m[2]) !== ordered) break;
        let item = m[3];
        i++;
        while (i < lines.length && /^\s+\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s/.test(lines[i])) {
          item += " " + lines[i].trim();
          i++;
        }
        items.push(item);
      }
      blocks.push({ type: "list", ordered, items });
    } else {
      para.push(line.trim());
      i++;
    }
  }
  flush();
  return blocks;
}
