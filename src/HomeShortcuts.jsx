// From Uiverse.io by GreyD097 - https://uiverse.io/GreyD097/spicy-ape-9
// MIT License, Copyright (c) GreyD097

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./home-shortcuts.css";

const gearPath = "M793.6 678.4c29.866667-51.2 81.066667-76.8 132.266667-72.533333 8.533333-29.866667 12.8-64 12.8-98.133334 0-29.866667-4.266667-59.733333-8.533334-85.333333-51.2 8.533333-106.666667-21.333333-136.533333-72.533333-29.866667-51.2-25.6-115.2 8.533333-153.6-46.933333-42.666667-98.133333-72.533333-157.866666-93.866667-17.066667 51.2-68.266667 85.333333-132.266667 85.333333s-110.933333-34.133333-132.266667-85.333333c-59.733333 21.333333-110.933333 55.466667-157.866666 98.133333 34.133333 42.666667 38.4 102.4 8.533333 153.6-29.866667 51.2-85.333333 76.8-136.533333 68.266667-4.266667 29.866667-8.533333 59.733333-8.533334 89.6 0 34.133333 4.266667 64 12.8 93.866667 51.2-4.266667 102.4 21.333333 132.266667 72.533333 25.6 51.2 25.6 106.666667-4.266667 149.333333 46.933333 42.666667 98.133333 72.533333 157.866667 89.6 21.333333-46.933333 68.266667-76.8 128-76.8s106.666667 29.866667 128 76.8c59.733333-17.066667 110.933333-51.2 157.866667-89.6-29.866667-42.666667-34.133333-98.133333-4.266667-149.333333z m-281.6 17.066667c-102.4 0-183.466667-81.066667-183.466667-183.466667S409.6 328.533333 512 328.533333s183.466667 81.066667 183.466667 183.466667-81.066667 183.466667-183.466667 183.466667z";

const shortcuts = [
  { id: "pc", label: "จัดการพนักงาน", path: "M10 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2H3ZM20 8v6m-3-3h6" },
  { id: "district", label: "จัดการเขต", path: "M10 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2H3ZM20 8v6m-3-3h6M9 13l1 1.5 1-1.5m-1 1.5-1.2 3 1.2 1.5 1.2-1.5-1.2-3" },
  { id: "presentation", label: "โหมดนำเสนอ", path: "M3 4h18v13H3z M12 17v4 M7 22l5-3 5 3 M6 13l4-4 3 2 5-5" },
  { id: "targets", label: "กรอกเป้ารายเดือน", short: "เป้ารายเดือน", path: "M12 3a9 9 0 1 0 9 9m-9-5a5 5 0 1 0 5 5m-5 0 8-8m-4 0h4v4" },
  { id: "excel", label: "นำเข้า–ส่งออก Excel", short: "Excel", path: "M7 3h8l4 4v14H5V3h2m8 0v5h4M9 11l6 6m0-6-6 6" },
  { id: "all", label: "จัดการเขตและ PC", path: gearPath },
];

export default function HomeShortcuts({ children, current, presentation, onHome, onSelect }) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(null);
  const press = useRef(null);
  const skipClick = useRef(false);
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  function close() {
    setHighlight(null);
    setOpen(false);
  }

  useEffect(() => () => clearTimeout(press.current?.timer), []);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!panel.current.contains(event.target) && !trigger.current.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function shortcutAt({ clientX, clientY }) {
    const rect = panel.current.getBoundingClientRect();
    if (clientY < rect.top || clientY >= rect.bottom || clientX < rect.left || clientX >= rect.right) return null;
    return shortcuts[Math.floor((clientX - rect.left) / rect.width * shortcuts.length)].id;
  }

  function select(shortcut) {
    close();
    trigger.current.focus({ preventScroll: true });
    onSelect(shortcut);
  }

  function startPress(event) {
    if (!event.isPrimary || event.button !== 0) return;
    skipClick.current = false;
    if (open) return;
    const state = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, held: false };
    state.timer = setTimeout(() => {
      state.held = true;
      setOpen(true);
    }, 450);
    press.current = state;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function movePress(event) {
    const state = press.current;
    if (state?.pointerId !== event.pointerId) return;
    if (state.held) {
      state.overShortcut = shortcutAt(event);
      setHighlight(state.overShortcut);
    } else if (Math.hypot(event.clientX - state.x, event.clientY - state.y) > 12) {
      clearTimeout(state.timer);
      skipClick.current = true;
    }
  }

  function endPress(event) {
    const state = press.current;
    if (state?.pointerId !== event.pointerId) return;
    clearTimeout(state.timer);
    press.current = null;
    if (!state.held) return;

    skipClick.current = true;
    const shortcut = state.overShortcut === undefined ? shortcutAt(event) : state.overShortcut;
    if (shortcut) {
      select(shortcut);
    } else if (!trigger.current.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      close();
    }
  }

  function cancelPress(event) {
    const state = press.current;
    if (state?.pointerId !== event.pointerId) return;
    clearTimeout(state.timer);
    press.current = null;
    skipClick.current = true;
    close();
  }

  function handleKey(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
      trigger.current.focus({ preventScroll: true });
    }
    if (event.key === "ArrowUp" && event.currentTarget === trigger.current) {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => panel.current?.querySelector("button")?.focus());
    }
  }

  return (
    <>
      <button className="nav-button home-trigger" type="button" ref={trigger}
        aria-current={current ? "page" : undefined} aria-expanded={open}
        aria-controls={id} aria-keyshortcuts="ArrowUp"
        onPointerDown={startPress} onPointerMove={movePress} onPointerUp={endPress}
        onPointerCancel={cancelPress} onLostPointerCapture={cancelPress}
        onContextMenu={(event) => event.preventDefault()} onKeyDown={handleKey}
        onClick={(event) => {
          if (event.detail !== 0 && skipClick.current) {
            skipClick.current = false;
            return;
          }
          close();
          onHome();
        }}>
        {children}
      </button>

      {createPortal(
        <div id={id} className="home-shortcuts" ref={panel} data-open={open} data-presentation={presentation} inert={!open}
          role="group" aria-label="เมนูย่อยหน้าแรก" onKeyDown={handleKey}>
          {shortcuts.map(({ id, label: defaultLabel, short, path }) => {
            const label = id === "presentation" && presentation ? "ออกจากโหมดนำเสนอ" : defaultLabel;
            return (
            <button key={id} type="button" className="home-shortcuts__zone" data-option={id}
              data-highlight={highlight === id} aria-label={label} title={label} onClick={() => select(id)}>
              <span className="home-shortcuts__tile">
                <svg viewBox={id === "all" ? "0 0 1024 1024" : "0 0 24 24"} aria-hidden="true">
                  <path d={path} fill={id === "all" ? "currentColor" : "none"}
                    stroke={id === "all" ? undefined : "currentColor"} strokeWidth="1.65"
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {id === "presentation" && <small>{presentation ? "ออกโหมด" : "นำเสนอ"}</small>}
              {short && <small>{short}</small>}
            </button>
          );})}
        </div>,
        document.body,
      )}
    </>
  );
}
