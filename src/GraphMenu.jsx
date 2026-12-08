import React, { useId } from "react";
import "./graph-menu.css";

export default function GraphMenu({ districts, expanded, onExpand, onGraph, onRemove,
  showPCs = true, canRemoveDistrict = true }) {
  const listId = useId();
  const activeIndex = showPCs ? districts.findIndex(({ id }) => id === expanded) : -1;

  return (
    <div className="graph-menu" role="group" aria-label="เขตและพนักงาน"
      data-active={activeIndex >= 0} style={{ "--active-district": Math.max(activeIndex, 0) }}>
      <div className="graph-menu__track" aria-hidden="true"><span className="graph-menu__glider" /></div>
      {districts.length === 0 && <p>{onRemove ? "ยังไม่มีเขต" : "ยังไม่มีเขต เพิ่มเขตได้จากเมนูฟันเฟือง"}</p>}
      {districts.map((district) => {
        const open = expanded === district.id;
        const id = `${listId}-${district.id}`;
        return (
          <div className="graph-menu__district" key={district.id}>
            <div className="graph-menu__row">
              {showPCs ? (
                <button type="button" className="graph-menu__district-button" aria-expanded={open}
                  aria-controls={id} onClick={() => onExpand(open ? null : district.id)}>
                  <span className="graph-menu__district-name" title={district.name}>{district.name}</span>
                </button>
              ) : (
                <span className="graph-menu__district-button">{district.name}</span>
              )}
              {onRemove && canRemoveDistrict && (
                <button type="button" className="graph-menu__remove" aria-label={`ลบเขต ${district.name}`}
                  onClick={() => onRemove(district)}>ลบ</button>
              )}
            </div>
            {showPCs && <div id={id} className="graph-menu__children" data-open={open} inert={!open}>
              <div className="graph-menu__children-content">
                <ul className="graph-menu__pcs">
                  {district.pcs.length === 0 && <li>ยังไม่มี PC ในเขตนี้</li>}
                  {district.pcs.map((pc) => (
                    <li className="graph-menu__row" key={pc.id}>
                      {onGraph ? (
                        <button type="button" className="graph-menu__pc" onClick={() => onGraph(district, pc)}>
                          {pc.name}
                        </button>
                      ) : (
                        <span className="graph-menu__pc">{pc.name}</span>
                      )}
                      {onRemove && (
                        <button type="button" className="graph-menu__remove" aria-label={`ลบ ${pc.name} จาก ${district.name}`}
                          onClick={() => onRemove(district, pc)}>ลบ</button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>}
          </div>
        );
      })}
    </div>
  );
}
