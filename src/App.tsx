import { useCallback, useMemo, useState } from "react";
import { Activity, BatteryCharging, BookOpen, Boxes, ChevronDown, CircleDollarSign, Factory, Gauge, Grid3X3, Hand, MousePointer2, Pause, Play, Plus, RotateCcw, Settings, Trash2, Zap } from "lucide-react";
import { GameCanvas } from "./game/GameCanvas";
import { MACHINE_CATALOG, type Machine, type MachineType } from "./types";

const initialMachines: Machine[] = [
  { id: "m-1", type: "extractor", name: "Iron Extractor", x: 160, y: 220, level: 1, enabled: true, productionRate: 2, status: "running" },
  { id: "m-2", type: "crusher", name: "Ore Crusher", x: 430, y: 220, level: 1, enabled: true, productionRate: 2, status: "idle" },
  { id: "m-3", type: "smelter", name: "Iron Smelter", x: 700, y: 220, level: 1, enabled: true, productionRate: 1, status: "idle" },
  { id: "m-4", type: "market", name: "Industrial Market", x: 970, y: 220, level: 1, enabled: true, productionRate: 0, status: "idle" }
];

export default function App() {
  const [machines, setMachines] = useState<Machine[]>(initialMachines);
  const [selectedId, setSelectedId] = useState<string | null>("m-1");
  const [money, setMoney] = useState(250);
  const [running, setRunning] = useState(true);
  const [tool, setTool] = useState<"select" | "hand">("select");
  const [showBuild, setShowBuild] = useState(true);
  const selected = machines.find(m => m.id === selectedId) ?? null;
  const selectedDefinition = selected ? MACHINE_CATALOG.find(m => m.type === selected.type) : null;
  const income = useMemo(() => machines.filter(m => m.type === "market").length * 0.5, [machines]);

  const addMachine = useCallback((type: MachineType) => {
    const def = MACHINE_CATALOG.find(m => m.type === type)!;
    if (money < def.cost) return;
    const id = `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const machine: Machine = { id, type, name: def.name, x: 180 + (machines.length % 4) * 210, y: 390 + Math.floor(machines.length / 4) * 150, level: 1, enabled: true, productionRate: type === "extractor" ? 2 : 1, status: "idle" };
    setMachines(current => [...current, machine]);
    setMoney(current => current - def.cost);
    setSelectedId(id);
  }, [machines.length, money]);

  const updateMachine = useCallback((id: string, patch: Partial<Machine>) => {
    setMachines(current => current.map(m => m.id === id ? { ...m, ...patch } : m));
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    setMachines(current => current.filter(m => m.id !== selected.id));
    setSelectedId(null);
  }, [selected]);

  const upgradeSelected = useCallback(() => {
    if (!selected || money < 100 * selected.level) return;
    setMoney(current => current - 100 * selected.level);
    updateMachine(selected.id, { level: selected.level + 1, productionRate: Number((selected.productionRate * 1.25).toFixed(2)) });
  }, [money, selected, updateMachine]);

  const moveMachine = useCallback((id: string, x: number, y: number) => {
    setMachines(current => current.map(m => m.id === id ? { ...m, x, y } : m));
  }, []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Factory size={19}/></div><div><strong>FACTORY<span>OS</span></strong><small>INDUSTRIAL AUTOMATION SYSTEM</small></div></div>
        <div className="top-stats">
          <div className="stat"><CircleDollarSign size={17}/><div><strong>${money.toLocaleString()}</strong><small>AVAILABLE FUNDS</small></div></div>
          <div className="stat"><Activity size={17}/><div><strong>${income.toFixed(2)}/s</strong><small>EST. REVENUE</small></div></div>
          <div className="stat"><Zap size={17}/><div><strong>0 / 100 kW</strong><small>POWER BALANCE</small></div></div>
          <div className="sim-controls"><button className={running ? "icon-button active" : "icon-button"} onClick={() => setRunning(!running)} title={running ? "Pause simulation" : "Start simulation"}>{running ? <Pause size={16}/> : <Play size={16}/>}</button><span>{running ? "RUNNING" : "PAUSED"}</span></div>
        </div>
        <button className="icon-button settings" title="Settings"><Settings size={18}/></button>
      </header>

      <div className="main-layout">
        <aside className="left-sidebar">
          <div className="sidebar-heading"><span>FACTORY</span><span className="online-dot"/> <small>ONLINE</small></div>
          <button className="nav-item active"><Grid3X3 size={16}/> Workspace <span className="nav-count">01</span></button>
          <button className="nav-item"><Boxes size={16}/> Inventory</button>
          <button className="nav-item"><Gauge size={16}/> Statistics</button>
          <button className="nav-item"><BookOpen size={16}/> Research <span className="locked">LOCKED</span></button>
          <div className="sidebar-divider"/>
          <div className="sidebar-heading">BUILD CATALOGUE <button className="tiny-icon" onClick={() => setShowBuild(!showBuild)}><ChevronDown size={14}/></button></div>
          {showBuild && <div className="catalogue">
            {MACHINE_CATALOG.map(item => <button className="catalogue-item" key={item.type} onClick={() => addMachine(item.type)} disabled={money < item.cost}>
              <span className="catalogue-icon" style={{ color: `#${item.color.toString(16).padStart(6, "0")}` }}><Plus size={15}/></span>
              <span className="catalogue-copy"><strong>{item.name}</strong><small>{item.description}</small><em>${item.cost}</em></span>
            </button>)}
          </div>}
          <div className="sidebar-footer"><span className="online-dot"/> LOCAL SESSION <small>BUILD 0.1.0</small></div>
        </aside>

        <section className="workspace">
          <div className="workspace-toolbar">
            <div><span className="crumb">FACILITY 01</span><span className="crumb-sep">/</span><strong>Production floor</strong><span className="autosave">LOCAL SESSION</span></div>
            <div className="toolbar-actions">
              <button className={tool === "select" ? "tool active" : "tool"} onClick={() => setTool("select")} title="Select and move"><MousePointer2 size={16}/></button>
              <button className={tool === "hand" ? "tool active" : "tool"} onClick={() => setTool("hand")} title="Pan workspace"><Hand size={16}/></button>
              <button className="tool" onClick={() => setMachines(initialMachines)} title="Reset layout"><RotateCcw size={16}/></button>
            </div>
          </div>
          <div className="canvas-wrap">
            <GameCanvas machines={machines} selectedId={selectedId} tool={tool} onSelect={setSelectedId} onMove={moveMachine}/>
            <div className="canvas-legend"><span><i className="legend-dot running"/> RUNNING</span><span><i className="legend-dot idle"/> IDLE</span><span><i className="legend-dot selected"/> SELECTED</span></div>
            <div className="canvas-coordinates">GRID SYSTEM · 64 PX · SNAP ENABLED</div>
          </div>
          <div className="workspace-bottom"><span><span className="online-dot"/> SIMULATION {running ? "ACTIVE" : "PAUSED"}</span><span>{machines.length} MACHINES INSTALLED</span><span>LOCAL SAVE · ENABLED</span></div>
        </section>

        <aside className="right-sidebar">
          <div className="panel-title"><span>INSPECTOR</span><span className="panel-id">{selected ? selected.id.toUpperCase() : "NO SELECTION"}</span></div>
          {selected && selectedDefinition ? <>
            <div className="machine-preview"><div className="machine-glyph" style={{ color: `#${selectedDefinition.color.toString(16).padStart(6, "0")}` }}><Factory size={30}/></div><div><strong>{selected.name}</strong><small>{selectedDefinition.name.toUpperCase()} · LEVEL {selected.level}</small></div></div>
            <div className="inspector-section"><label>OPERATING STATUS</label><div className="status-row"><span className={selected.enabled ? "status-pill running" : "status-pill disabled"}>{selected.enabled ? "● OPERATIONAL" : "Ⅱ DISABLED"}</span><button className="text-button" onClick={() => updateMachine(selected.id, { enabled: !selected.enabled, status: selected.enabled ? "disabled" : "idle" })}>{selected.enabled ? "Disable" : "Enable"}</button></div></div>
            <div className="inspector-section"><label>PRODUCTION</label><div className="metric-row"><span>Base output rate</span><strong>{selected.productionRate.toFixed(2)} /s</strong></div><div className="metric-row"><span>Machine efficiency</span><strong>100%</strong></div><div className="meter"><i style={{ width: selected.enabled ? "72%" : "0%" }}/></div></div>
            <div className="inspector-section"><label>MACHINE INFORMATION</label><div className="metric-row"><span>Output</span><strong>{selectedDefinition.output}</strong></div><div className="metric-row"><span>Upgrade level</span><strong>{selected.level}</strong></div><div className="metric-row"><span>Power demand</span><strong>{selected.type === "smelter" ? "20 kW" : "5 kW"}</strong></div></div>
            <div className="inspector-actions"><button className="primary-button" onClick={upgradeSelected} disabled={money < 100 * selected.level}>Upgrade · ${100 * selected.level}</button><button className="danger-button" onClick={deleteSelected}><Trash2 size={14}/> Remove machine</button></div>
          </> : <div className="empty-inspector"><Factory size={28}/><strong>No machine selected</strong><span>Select a machine on the workspace to inspect its properties.</span></div>}
          <div className="inspector-hint"><BatteryCharging size={15}/> Production simulation and node connections are the next development milestones.</div>
        </aside>
      </div>
      <footer className="statusbar"><span>FACTORYOS ENGINE <b>0.1.0</b></span><span>OFFLINE-FIRST ENVIRONMENT</span><span>DESKTOP WORKSPACE PROTOTYPE</span></footer>
    </main>
  );
}