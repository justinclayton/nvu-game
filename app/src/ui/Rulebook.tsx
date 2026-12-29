/* The rulebook, opened over whatever is on screen.
 *
 * `RulebookButton` is the whole feature: put it anywhere and it opens the page.
 * The page only reads. It holds no run state and sends no command, so opening
 * it mid-turn leaves the table, and a payment in progress, as they were. */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { RULEBOOK } from "@content/rulebook";
import {
  inlineParts,
  type InlinePart,
  type RulebookBlock,
} from "../../../tools/rulebook-blocks.mjs";
import { StatWords } from "./StatWords";
import "./rulebook.css";

export function RulebookButton({ className = "button" }: { readonly className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        Rulebook
      </button>
      {/* Drawn at the end of the page, so a menu that closes behind it doesn't take it along. */}
      {open
        ? createPortal(
            <RulebookPage
              onClose={() => {
                setOpen(false);
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function RulebookPage({ onClose }: { readonly onClose: () => void }) {
  const page = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const id = useId();
  const headingId = (index: number) => `${id}-${String(index)}`;

  /* `showModal` puts the page over everything, whatever its z-index, keeps the
   * keyboard inside it, and closes it on Escape or a phone's back gesture. */
  useEffect(() => {
    if (page.current && !page.current.open) page.current.showModal();
    text.current?.focus(); // so the arrow keys scroll the text at once
  }, []);
  const close = () => {
    page.current?.close();
  };

  const jumpTo = (target: string) => {
    const heading = document.getElementById(target);
    heading?.scrollIntoView();
    heading?.focus({ preventScroll: true });
  };

  const body = useMemo(
    () =>
      RULEBOOK.blocks.map((block, i) => (
        <Block key={i} block={block} id={block.type === "h" ? `${id}-${String(i)}` : undefined} />
      )),
    [id],
  );

  return (
    <dialog
      className="rulebook"
      ref={page}
      aria-label="Rulebook"
      onClose={onClose}
      onClick={(e) => {
        /* The page's children fill it, so a click on the dialog itself is outside the page. */
        if (e.target === e.currentTarget) close();
      }}
    >
      <header className="rulebook__head">
        <h2>Rulebook</h2>
        <span className="rulebook__version" title="Rules version">
          {RULEBOOK.version}
        </span>
        <select
          className="rulebook__jump"
          aria-label="Jump to a section"
          value=""
          onChange={(e) => {
            jumpTo(e.target.value);
          }}
        >
          <option value="" disabled hidden>
            Jump to…
          </option>
          {RULEBOOK.blocks.map((block, i) =>
            block.type === "h" && block.level <= 3 ? (
              <option key={i} value={headingId(i)}>
                {block.level === 3 ? "\u2003" : ""}
                {plain(inlineParts(block.text))}
              </option>
            ) : null,
          )}
        </select>
        <button type="button" className="button rulebook__close" onClick={close}>
          Close
        </button>
      </header>
      <div className="rulebook__text" ref={text} tabIndex={0} role="document">
        {body}
      </div>
    </dialog>
  );
}

/** Where the rulebook still owes a picture; it writes some of these as headings. */
const OWED_PICTURE = /^placeholder for diagram/i;

function Block({ block, id }: { readonly block: RulebookBlock; readonly id?: string | undefined }) {
  switch (block.type) {
    case "p":
      return (
        <p className={OWED_PICTURE.test(block.text) ? "rulebook__placeholder" : undefined}>
          <Inline text={block.text} />
        </p>
      );
    case "hr":
      return <hr />;
    case "h": {
      if (OWED_PICTURE.test(block.text)) {
        return <p className="rulebook__placeholder">{block.text}</p>;
      }
      /* One level down: the page's own title is the h2. */
      const Heading = block.level <= 2 ? "h3" : block.level === 3 ? "h4" : "h5";
      return (
        <Heading id={id} tabIndex={-1}>
          <Inline text={block.text} />
        </Heading>
      );
    }
    case "quote":
      return (
        <blockquote>
          {block.blocks.map((inner, i) => (
            <Block key={i} block={inner} />
          ))}
        </blockquote>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </List>
      );
    }
  }
}

/** A line of rulebook text, with its bold, italic and `term` marks and the stats' names drawn. */
export function Inline({ text }: { readonly text: string }) {
  return inlineParts(text).map(drawPart);
}

function drawPart(part: InlinePart, key: number): ReactNode {
  switch (part.type) {
    case "text":
      return <StatWords key={key} text={part.text} />;
    case "term": {
      const who =
        part.text === "Red" || part.text === "Gray" ? ` is-${part.text.toLowerCase()}` : "";
      return (
        <span className={`rulebook__term${who}`} key={key}>
          <StatWords text={part.text} />
        </span>
      );
    }
    case "strong":
      return <strong key={key}>{part.parts.map(drawPart)}</strong>;
    case "em":
      return <em key={key}>{part.parts.map(drawPart)}</em>;
  }
}

const plain = (parts: readonly InlinePart[]): string =>
  parts.map((p) => ("text" in p ? p.text : plain(p.parts))).join("");
