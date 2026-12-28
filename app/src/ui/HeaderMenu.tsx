/* The header's settings, folded behind one button on a screen too small to lay
 * them out in a row. A tap anywhere else, or Escape, puts it away. */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function HeaderMenu({ children }: { readonly children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!(e.target instanceof Node && box.current?.contains(e.target))) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="header-menu" ref={box}>
      <button
        type="button"
        className="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen((was) => !was);
        }}
      >
        Menu
      </button>
      <div
        className="header-menu__panel"
        id={id}
        hidden={!open}
        onClick={(e) => {
          /* A button in the menu does its job and closes it; a setting stays open. */
          if (e.target instanceof Element && e.target.closest("button")) setOpen(false);
        }}
        onChange={(e) => {
          if (e.target instanceof HTMLInputElement && e.target.type === "file") setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
