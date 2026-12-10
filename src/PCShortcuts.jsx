import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import "./pc-shortcuts.css";

export default function PCShortcuts({ onEntry, expanded, onDaily, detailsId }) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(null);
  const press = useRef(null);
  const suppressClick = useRef(false);
  const trigger = useRef(null);
  const options = useRef(null);
  const root = useRef(null);
  const id = useId();
  const focusOnOpen = useRef(false);

  function close() {
    setOpen(false);
    setHighlight(null);
  }

  function run(action) {
    close();
    trigger.current.focus({ preventScroll: true });
    action();
  }

  useEffect(() => () => clearTimeout(press.current?.timer), []);
  useLayoutEffect(() => {
    if (open && focusOnOpen.current) {
      options.current.querySelector("button")?.focus({ preventScroll: true });
      focusOnOpen.current = false;
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!root.current.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (open) return;
    const gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, held: false };
    gesture.timer = setTimeout(() => {
      gesture.held = true;
      suppressClick.current = true;
      setOpen(true);
    }, 450);
    press.current = gesture;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function optionAt(event) {
    const option = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-pc-shortcut]");
    return option && root.current.contains(option) ? option : null;
  }

  function move(event) {
    const gesture = press.current;
    if (gesture?.id !== event.pointerId) return;
    if (gesture.held) setHighlight(optionAt(event)?.dataset.pcShortcut ?? null);
    else if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 12) {
      clearTimeout(gesture.timer);
      suppressClick.current = true;
    }
  }

  function finish(event, cancelled = false) {
    const gesture = press.current;
    if (gesture?.id !== event.pointerId) return;
    clearTimeout(gesture.timer);
    press.current = null;
    if (cancelled) { close(); return; }
    if (!gesture.held) return;
    const option = optionAt(event);
    if (option) option.click();
  }

  return <div className="pc-shortcuts" ref={root} onKeyDown={event => {
    if (!open || event.key !== "Escape") return;
    event.stopPropagation();
    close();
    trigger.current.focus();
  }}>
    <div className="pc-shortcuts__options" id={id} ref={options} data-open={open} inert={!open} role="group" aria-label="คำสั่งกราฟรายคน">
      <button type="button" data-pc-shortcut="entry" data-highlight={highlight === "entry"} onClick={() => run(onEntry)}>กรอกยอด</button>
      <button type="button" data-pc-shortcut="daily" data-highlight={highlight === "daily"} aria-expanded={expanded}
        aria-controls={detailsId} onClick={() => run(onDaily)}>{expanded ? "ซ่อนรายวัน" : "ดูรายวัน"}</button>
    </div>
    <button className="pc-shortcuts__trigger" type="button" ref={trigger} aria-label="เมนูลัด" aria-expanded={open} aria-controls={id}
      onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => finish(event, true)}
      onContextMenu={event => event.preventDefault()}
      onClick={event => {
        if (event.detail !== 0 && suppressClick.current) { suppressClick.current = false; return; }
        if (open) close();
        else {
          focusOnOpen.current = event.detail === 0;
          setOpen(true);
        }
      }}>
      <span aria-hidden="true">•••</span>
    </button>
  </div>;
}
