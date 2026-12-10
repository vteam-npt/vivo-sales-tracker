import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import DailySalesCard from "./DailySalesCard";
import DailySalesForm from "./DailySalesForm";
import IncomeCard from "./IncomeCard";
import HomeShortcuts from "./HomeShortcuts";
import GraphMenu from "./GraphMenu";
import GraphMenuForm from "./GraphMenuForm";
import { loadGraphMenu, saveGraphMenu } from "./graph-menu";
import vivoLogo from "./assets/vivo-logo.webp";
import "./glass.css";
import "./styles.css";
import ReportPreview from "./preview/ReportPreview";
import Presentation from "./Presentation";
import { ExcelTools, MonthlyTargets } from "./SalesTools";
import { dayValues, withDayValues } from "./sales-entry";
import { demoKey, loadDemo, withRecord } from "./preview/demo";

const reportPreview = new URLSearchParams(location.search).get("preview") === "report";

const managementTitles = {
  pc: "จัดการพนักงาน",
  district: "จัดการเขต",
  all: "จัดการเขตและ PC",
};

function Icon({ name }) {
  const paths = {
    menu: "M4 6h16M4 12h16M4 18h16",
    home: "m3 10 9-7 9 7v10H3z M9 20v-6h6v6",
    back: "m15 5-7 7 7 7",
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

function BrandBanner({ compact = false }) {
  return (
    <header className={compact ? "brand-banner brand-banner--compact" : "brand-banner"}>
      <img src={vivoLogo} alt="vivo" width="750" height="375" />
    </header>
  );
}

function DistrictGraph({ district, initialPC, onEntry, shortcutLayer }) {
  const [pc, setPC] = useState(initialPC);
  return (
    <DailySalesCard pc={pc} district={district} onSelectPC={setPC}
      daysShown={reportPreview ? 15 : 7} onEntry={() => onEntry(pc.id)}
      shortcutLayer={shortcutLayer} />
  );
}

function App() {
  const [presentation, setPresentation] = useState(false);
  const ownsFullscreen = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [districts, setDistricts] = useState(reportPreview ? loadDemo : loadGraphMenu);
  const [expandedDistrict, setExpandedDistrict] = useState(null);
  const [modal, setModal] = useState(() => {
    if (!reportPreview) return null;
    const district = districts.find(item => item.pcs.length);
    if (district && new URLSearchParams(location.search).get("view") === "graph") return { type: "graph", district, pc: district.pcs[0] };
    return null;
  });
  const [modalClosing, setModalClosing] = useState(false);
  const [shortcutLayer, setShortcutLayer] = useState(null);
  const menuButton = useRef(null);
  const sidebar = useRef(null);
  const overlay = useRef(null);
  const panel = useRef(null);
  const primaryField = useRef(null);
  const modalOpener = useRef(null);
  const afterModalClose = useRef(null);
  const entryDistrict = ["daily-entry", "copy-report"].includes(modal?.type) ? districts.find(d => d.id === modal.districtId) : null;
  const entryPC = entryDistrict?.pcs.find(p => p.id === modal.pcId);

  useEffect(() => {
    if (reportPreview) {
      try { localStorage.setItem(demoKey, JSON.stringify(districts)); } catch {}
    } else saveGraphMenu(districts);
  }, [districts]);

  function savePreview(districtId, record) {
    const next = districts.map(d => d.id !== districtId ? d : { ...d, pcs: d.pcs.map(p => p.id === record.id ? withRecord(p, record) : p) });
    localStorage.setItem(demoKey, JSON.stringify(next));
    setDistricts(next);
  }

  function closeMenu() {
    if (sidebar.current.contains(document.activeElement)) menuButton.current.focus();
    setMenuOpen(false);
  }

  function showOverview() {
    closeMenu();
    dismissModal();
  }

  function exitPresentation() {
    setPresentation(false);
    if (ownsFullscreen.current && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ownsFullscreen.current = false;
  }

  function togglePresentation() {
    if (presentation) { exitPresentation(); return; }
    showOverview();
    setPresentation(true);
    window.scrollTo(0, 0);
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      ownsFullscreen.current = true;
      document.documentElement.requestFullscreen().catch(() => { ownsFullscreen.current = false; });
    }
  }

  useEffect(() => {
    function handleFullscreen() {
      if (ownsFullscreen.current && !document.fullscreenElement) {
        ownsFullscreen.current = false;
        setPresentation(false);
      }
    }
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  function showMenu() {
    dismissModal(() => setMenuOpen(true));
  }

  function openModal(next) {
    closeMenu();
    if (!modal) modalOpener.current = document.activeElement;
    setModalClosing(false);
    setModal(next);
  }

  function dismissModal(afterClose) {
    if (!modal) {
      afterClose?.();
      return;
    }
    afterModalClose.current = afterClose;
    setModalClosing(true);
  }

  function showManagement(districtId) {
    setExpandedDistrict(districtId);
    setModal({ type: "settings", scope: modal.scope });
  }

  function openManagementAction(type, item) {
    setModal({ type, scope: modal.scope, ...item });
  }

  function closeModal() {
    if (modalClosing) return;
    if (entryPC) {
      setModal({ type: "graph", district: entryDistrict, pc: entryPC });
      return;
    }
    if (modal.type === "delete" || modal.type === "add-district" || modal.type === "add-pc") {
      showManagement(modal.district?.id ?? expandedDistrict);
    } else {
      dismissModal(() => modalOpener.current?.focus({ preventScroll: true }));
    }
  }

  function saveEntry(entry, districtId) {
    if (modal.type === "add-pc") {
      setDistricts((previous) => previous.map((district) => district.id === districtId
        ? { ...district, pcs: [...district.pcs, entry] }
        : district));
      showManagement(districtId);
    } else {
      setDistricts((previous) => [...previous, { ...entry, pcs: [] }]);
      showManagement(entry.id);
    }
  }

  function deleteEntry() {
    const { district, pc } = modal;
    setDistricts((previous) => pc
      ? previous.map((entry) => entry.id === district.id
        ? { ...entry, pcs: entry.pcs.filter(({ id }) => id !== pc.id) }
        : entry)
      : previous.filter(({ id }) => id !== district.id));
    showManagement(pc ? district.id : null);
  }

  function saveDailySales({ districtId, pcId, date, values }) {
    setDistricts((previous) => previous.map((district) => district.id === districtId ? {
      ...district,
      pcs: district.pcs.map((pc) => pc.id === pcId
        ? withDayValues(pc, date, { ...dayValues(pc, date), ...values })
        : pc),
    } : district));
  }

  function saveTargets(districtId, month, targets) {
    setDistricts(previous => previous.map(district => district.id !== districtId ? district : {
      ...district,
      pcs: district.pcs.map(pc => {
        if (!targets.has(pc.id)) return pc;
        const monthlyTargets = { ...pc.monthlyTargets };
        if (targets.get(pc.id) == null) delete monthlyTargets[month];
        else monthlyTargets[month] = targets.get(pc.id);
        return { ...pc, monthlyTargets };
      }),
    }));
  }

  function importDistricts(next) {
    if (reportPreview) localStorage.setItem(demoKey, JSON.stringify(next));
    else saveGraphMenu(next, true);
    setDistricts(next);
  }

  useEffect(() => {
    if (!modal) return;
    panel.current.scrollTop = 0;
    (primaryField.current ?? panel.current.querySelector("button"))?.focus({ preventScroll: true });
  }, [modal]);

  useEffect(() => {
    if (!modalClosing) return;
    let active = true;
    function finish() {
      if (!active) return;
      const afterClose = afterModalClose.current;
      afterModalClose.current = null;
      setModal(null);
      setModalClosing(false);
      afterClose?.();
    }

    const animation = overlay.current.getAnimations().find(({ animationName }) => animationName === "sales-backdrop-exit");
    if (animation) {
      animation.finished.then(finish, finish);
    } else {
      finish();
    }
    return () => { active = false; };
  }, [modalClosing]);

  useEffect(() => {
    if (!menuOpen) return;
    const activeTool = sidebar.current.querySelector('.graph-menu__district-button[aria-expanded="true"]')
      ?? sidebar.current.querySelector(".graph-menu__district-button");
    activeTool?.focus();
    function handleEscape(event) {
      if (event.key === "Escape") closeMenu();
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  return (
    <div className="workspace" data-presentation={presentation}>
      <main className="workspace-main" inert={!!modal}>
        <BrandBanner />
        {presentation ? <Presentation districts={districts} demo={reportPreview} onExit={exitPresentation}
          onGraph={(district, pc) => openModal({ type: "graph", district, pc })} /> : <div className="workspace-content">
          <IncomeCard districts={districts} daysShown={reportPreview ? 15 : 7} />
        </div>}
      </main>

      <div className="menu-scrim" data-open={menuOpen} onClick={closeMenu} aria-hidden="true" />
      <aside className="side-menu" id="side-menu" ref={sidebar} data-open={menuOpen} inert={!menuOpen} aria-labelledby="menu-heading">
        <BrandBanner compact />
        <div className="side-menu__content">
          <h2 id="menu-heading">พื้นที่รับผิดชอบ</h2>
          <GraphMenu districts={districts} expanded={expandedDistrict} onExpand={setExpandedDistrict}
            onGraph={(district, pc) => openModal({ type: "graph", district, pc })} />
        </div>
      </aside>

      <div role={modal ? "dialog" : undefined} aria-modal={modal ? true : undefined}
        aria-labelledby={modal ? "tool-heading" : undefined}
        onKeyDown={(event) => {
          if (modal && event.key === "Escape") closeModal();
        }}>
        <div className="sales-overlay" ref={overlay} hidden={!modal} data-closing={modalClosing}
          inert={modalClosing}
          onClick={(event) => {
            if (modal && event.target === event.currentTarget) closeModal();
          }}>
          <div className="sales-dialog" ref={panel}>
            {modal?.type === "graph" && (
              <DistrictGraph key={modal.district.id} initialPC={modal.pc} district={modal.district}
                onEntry={pcId => openModal({ type: "daily-entry", pcId, districtId: modal.district.id })}
                shortcutLayer={modalClosing ? null : shortcutLayer} />
            )}
            {entryPC && modal.type === "copy-report" && <ReportPreview district={entryDistrict} pc={entryPC} onSave={savePreview} onClose={closeModal} />}
            {entryPC && modal.type === "daily-entry" && (
              <DailySalesForm district={entryDistrict} pc={entryPC} fieldRef={primaryField}
                onSave={saveDailySales} onClose={closeModal}
                onReport={reportPreview ? () => setModal({ ...modal, type: "copy-report" }) : undefined} />
            )}
            {modal?.type === "targets" && <MonthlyTargets districts={districts} onSave={saveTargets} onClose={closeModal} />}
            {modal?.type === "excel" && <ExcelTools districts={districts} onImport={importDistricts} onClose={closeModal} />}
            {modal?.type === "settings" && (
              <section className="graph-form graph-settings">
                <div className="graph-form__header">
                  <h2 id="tool-heading">{managementTitles[modal.scope]}</h2>
                  <button type="button" ref={primaryField} onClick={closeModal}>ปิด</button>
                </div>
                <div className="graph-form__actions">
                  {modal.scope !== "pc" && (
                    <button type="button" onClick={() => openManagementAction("add-district")}>เพิ่มเขต</button>
                  )}
                  {modal.scope !== "district" && (
                    <button type="button" onClick={() => openManagementAction("add-pc")}>เพิ่ม PC</button>
                  )}
                </div>
                <GraphMenu districts={districts} expanded={expandedDistrict} onExpand={setExpandedDistrict}
                  showPCs={modal.scope !== "district"} canRemoveDistrict={modal.scope !== "pc"}
                  onRemove={(district, pc) => openManagementAction("delete", { district, pc })} />
              </section>
            )}
            {modal?.type === "delete" && (
              <section className="graph-form">
                <h2 id="tool-heading">ลบ {modal.pc?.name ?? modal.district.name}</h2>
                <p>{modal.pc
                  ? `ลบ PC นี้ออกจาก ${modal.district.name} หรือไม่?`
                  : `ลบเขตนี้พร้อม PC ทั้ง ${modal.district.pcs.length} คนหรือไม่?`}</p>
                <div className="graph-form__actions">
                  <button type="button" ref={primaryField} onClick={closeModal}>ยกเลิก</button>
                  <button type="button" className="graph-form__primary" onClick={deleteEntry}>ยืนยันการลบ</button>
                </div>
              </section>
            )}
            {(modal?.type === "add-district" || modal?.type === "add-pc") && (
              <GraphMenuForm key={modal.type} kind={modal.type} districts={districts} districtId={expandedDistrict}
                onSave={saveEntry} onClose={closeModal} fieldRef={primaryField} />
            )}
          </div>
        </div>
        <div ref={setShortcutLayer} />
        <nav className="bottom-nav uiverse-glass" aria-label="แถบนำทาง" data-active={menuOpen ? "menu" : "home"}>
          <button className="nav-button" type="button" ref={menuButton}
            aria-controls="side-menu" aria-expanded={menuOpen} onClick={menuOpen ? closeMenu : showMenu}>
            <Icon name="menu" /><span>เมนู</span>
          </button>
          <HomeShortcuts current={!menuOpen && !modal} presentation={presentation} onHome={showOverview}
            onSelect={scope => {
              if (scope === "presentation") togglePresentation();
              else openModal({ type: ["targets", "excel"].includes(scope) ? scope : "settings", scope });
            }}>
            <Icon name="home" /><span>หน้าแรก</span>
          </HomeShortcuts>
          <button className="nav-button" type="button" onClick={modal ? closeModal : closeMenu}
            aria-disabled={!menuOpen && !modal}>
            <Icon name="back" /><span>กลับ</span>
          </button>
          <span className="glass-glider" aria-hidden="true" />
        </nav>
      </div>
    </div>
  );
}

if (new URLSearchParams(window.location.search).get("motion") === "on") {
  document.documentElement.dataset.previewMotion = "on";
}

createRoot(document.getElementById("root")).render(<App />);
