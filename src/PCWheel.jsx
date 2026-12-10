// From Uiverse.io by Z4drus - https://uiverse.io/Z4drus/tough-sloth-76
// MIT License, Copyright (c) Z4drus (Z4drus)
// From Uiverse.io by byllzz - https://uiverse.io/byllzz/little-wombat-0
// MIT License, Copyright (c) byllzz (Bilal Malik)

import React, { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import "@fontsource/inter/latin-800.css";
import "@fontsource/inter/latin-900.css";
import "@fontsource/noto-sans-thai/thai-800.css";
import "@fontsource/noto-sans-thai/thai-900.css";
import "./pc-wheel.css";

const pixelsPerPerson = 32;
const degreesPerPerson = 24;

export default function PCWheel({ district, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const [dragPosition, setDragPosition] = useState(null);
  const id = useId();
  const trigger = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const { pcs } = district;
  const index = Math.max(0, pcs.findIndex(pc => pc.id === selected));
  const position = dragPosition ?? index;

  function step(direction) {
    const next = Math.max(0, Math.min(pcs.length - 1, index + direction));
    if (next !== index) onSelect(pcs[next]);
  }

  const stepWhileOpen = useEffectEvent(step);

  useEffect(() => {
    if (!open) return;
    let accumulated = 0;
    let last = 0;
    let previousDirection = 0;
    let stepped = false;

    function wheel(event) {
      if (event.ctrlKey) return;
      event.preventDefault();
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (!direction || drag.current) return;
      if (now - last > 140 || direction !== previousDirection) {
        accumulated = 0;
        stepped = false;
      }
      previousDirection = direction;
      last = now;
      const magnitude = Math.abs(event.deltaY);
      const detent = event.deltaMode !== 0 || magnitude === 100 || magnitude === 120;
      if (detent) {
        stepWhileOpen(direction);
        stepped = true;
      } else if (!stepped) {
        accumulated += magnitude;
        if (accumulated >= 32) {
          stepWhileOpen(direction);
          stepped = true;
        }
      }
    }

    function keydown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        stepWhileOpen(event.key === "ArrowDown" ? 1 : -1);
      }
    }

    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keydown, true);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keydown, true);
    };
  }, [open]);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { id: event.pointerId, y: event.clientY, position: index };
    event.target.setPointerCapture(event.pointerId);
    suppressClick.current = false;
  }

  function move(event) {
    if (drag.current?.id !== event.pointerId) return;
    const gesture = drag.current;
    const distance = gesture.y - event.clientY;
    if (!suppressClick.current && Math.abs(distance) < 4) return;
    suppressClick.current = true;
    gesture.y = event.clientY;
    gesture.position = Math.max(0, Math.min(pcs.length - 1, gesture.position + distance / pixelsPerPerson));
    setDragPosition(gesture.position);
  }

  function end(event) {
    const gesture = drag.current;
    if (event.pointerId !== gesture?.id) return;
    drag.current = null;
    setDragPosition(null);
    if (suppressClick.current && event.type === "pointerup") {
      const snap = Math.round(gesture.position);
      if (snap !== index) onSelect(pcs[snap]);
    }
  }

  return (
    <div className="employee-wheel">
      {open && <div className="employee-wheel__scrim" aria-hidden="true" onClick={() => setOpen(false)} />}
      <div className="fab-wrap">
        <div className="menu-pop" id={id} data-open={open} inert={!open}>
          <div className="wheel-selector">
            <span className="hint-pop">เลื่อนเพื่อเลือก</span>
            <div className="radio-input" role="radiogroup" aria-label={`พนักงานใน${district.name}`}
              data-dragging={dragPosition !== null}
              style={{ "--dial-angle": `${position * degreesPerPerson}deg` }}
              onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
              onLostPointerCapture={end} onClickCapture={event => {
                if (!suppressClick.current) return;
                event.preventDefault();
                event.stopPropagation();
                suppressClick.current = false;
              }}>
              <span className="glass-overlay" aria-hidden="true" />
              <span key={selected} className="wheel-indicator" aria-hidden="true" />
              {pcs.map((pc, optionIndex) => {
                const optionId = `${id}-${optionIndex}`;
                const offset = optionIndex - position;
                const distance = Math.min(1, Math.abs(offset));
                return <React.Fragment key={pc.id}>
                  <input id={optionId} type="radio" name={id} checked={optionIndex === index}
                    aria-label={pc.name} onChange={() => onSelect(pc)} />
                  <label className="wheel-label" htmlFor={optionId} title={pc.name}
                    data-near={Math.abs(offset) <= 1.5}
                    style={{ "--angle": `${-Math.max(-3, Math.min(3, offset)) * degreesPerPerson}deg`,
                      "--inset": `${10 * (1 - distance)}px`, "--strength": Math.max(.1, 1 - Math.abs(offset) * .62),
                      "--blur": `${distance * .8}px` }}>
                    <span className="num">{district.name}</span>
                    <span className="label">{pc.name}</span>
                  </label>
                </React.Fragment>;
              })}
            </div>
          </div>
        </div>
        <button className="button-3d" type="button" aria-label="เลือกพนักงาน" aria-controls={id}
          aria-expanded={open} ref={trigger} onClick={() => setOpen(value => !value)}>
          <span className="button-top">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
            </svg>
          </span>
          <span className="button-bottom" />
          <span className="button-base" />
        </button>
      </div>
    </div>
  );
}
