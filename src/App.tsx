import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, BatteryCharging, BookOpen, Boxes, Cable, ChevronDown, CircleDollarSign, Factory, Gauge, Grid3X3, Hand, MousePointer2, Pause, Play, Plus, RotateCcw, Settings, Trash2, Zap, X } from "lucide-react";
import { GameCanvas } from "./game/GameCanvas";
import { validateConnection } from "./game/connections";
import { createSimulationState, tickSimulation } from "./game/simulation";
import { applyOfflineProgress, loadSave, writeSave } from "./game/persistence";
import { createMachine, getMachineDefinition, MACHINE_CATALOG, RESOURCE_LABELS, type Connection, type Machine, type MachineType } from "./types";

const initialMachines: Machine[] = [
  createMachine("extractor", "m-1", 140, 220),
  createMachine("crusher", "m-2", 430, 220),
  createMachine("smelter", "m-3", 720, 220),
  createMachine("market", "m-4", 1010, 220)
];

export default function App() {
  const [game, setGame] = useState(() => createSimulationState(initialMachines, [], 250));
  const [loaded, setLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState("LOADING LOCAL SAVE");
  const [lastOfflineSeconds, setLastOfflineSeconds] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>("m-1");
  const [running, setRunning] = useState(true);
  const [tool, setTool] = useState<"select" | "hand" | "connect">("select");
  const [showBuild, setShowBuild] = useState(true);
  const [showMobileBuild, setShowMobileBuild] = useState(false);
  const [showMobileInspector, setShowMobileInspector] = useState(false);
  const [notice, setNotice] = useState("Connect a generator output to machine power inputs, then connect material ports.");
  const machines = game.machines;
  const connections = game.connections;
  const money = game.money;
  const selected = machines.find(machine => machine.id === selectedId) ?? null;
  const selectedDefinition = selected ? getMachineDefinition(selected.type) : null;
  const productionStats = useMemo(() => ({
    ore: game.totalProduced["iron-ore"] ?? 0,
    fragments: game.totalProduced["iron-fragment"] ?? 0,
    ingots: game.totalProduced["iron-ingot"] ?? 0,
    sold: game.totalSold
  }), [game.totalProduced, game.totalSold]);
  const bottlenecks = useMemo(() => machines
    .filter(machine => ["waiting-input", "output-blocked", "no-power", "fault"].includes(machine.status))
    .map(machine => ({ id: machine.id, name: machine.name, status: machine.status, reason: machine.blockedReason ?? "" })), [machines]);
  const powerStats = useMemo(() => ({
    generation: machines.filter(machine => machine.type === "generator" && machine.enabled).length * 20,
    demand: machines.filter(machine => machine.enabled).reduce((sum, machine) => sum + ({ extractor: 0.5, crusher: 1, smelter: 1.5 }[machine.type as "extractor" | "crusher" | "smelter"] ?? 0), 0)
  }), [machines]);
  const income = useMemo(() => {
    const market = machines.find(machine => machine.type === "market");
    return market ? (market.inputBuffers["iron-ingot"] ?? 0) * 10 : 0;
  }, [machines]);

  useEffect(() => {
    if (!running || !loaded) return;
    const timer = window.setInterval(() => setGame(current => tickSimulation(current, 0.1)), 100);
    return () => window.clearInterval(timer);
  }, [running, loaded]);

  const addMachine = useCallback((type: MachineType) => {
    const definition = getMachineDefinition(type);
    if (money < definition.cost) {
      setNotice("Insufficient funds for this machine.");
      return;
    }
    const id = `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const machine = createMachine(type, id, 180 + (machines.length % 4) * 210, 390 + Math.floor(machines.length / 4) * 150);
    setGame(current => ({ ...current, money: current.money - definition.cost, machines: [...current.machines, machine] }));
    setSelectedId(id);
    setShowMobileBuild(false);
    setNotice(`${definition.name} installed.`);
  }, [machines.length, money]);

  const updateMachine = useCallback((id: string, patch: Partial<Machine>) => {
    setGame(current => ({ ...current, machines: current.machines.map(machine => machine.id === id ? { ...machine, ...patch } : machine) }));
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    setGame(current => ({
      ...current,
      machines: current.machines.filter(machine => machine.id !== selected.id),
      connections: current.connections.filter(link => link.fromMachineId !== selected.id && link.toMachineId !== selected.id)
    }));
    setSelectedId(null);
    setNotice("Machine and its connections removed.");
  }, [selected]);

  const upgradeSelected = useCallback(() => {
    if (!selected || money < 100 * selected.level) return;
    const cost = 100 * selected.level;
    setGame(current => ({
      ...current,
      money: current.money - cost,
      machines: current.machines.map(machine => machine.id === selected.id
        ? { ...machine, level: machine.level + 1, productionRate: Number((machine.productionRate * 1.25).toFixed(2)) }
        : machine)
    }));
    setNotice(`${selected.name} upgraded.`);
  }, [money, selected]);

  const moveMachine = useCallback((id: string, x: number, y: number) => {
    setGame(current => ({ ...current, machines: current.machines.map(machine => machine.id === id ? { ...machine, x, y } : machine) }));
  }, []);

  const connectPorts = useCallback((fromMachineId: string, fromPortId: string, toMachineId: string, toPortId: string) => {
    const result = validateConnection(machines, connections, fromMachineId, fromPortId, toMachineId, toPortId);
    if (!result.valid || !result.resourceId) {
      setNotice(result.reason ?? "Connection rejected.");
      return;
    }
    const connection: Connection = {
      id: `link-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fromMachineId, fromPortId, toMachineId, toPortId,
      resourceId: result.resourceId,
      maxRatePerSecond: 4
    };
    setGame(current => ({ ...current, connections: [...current.connections, connection] }));
    setNotice(`Connected ${RESOURCE_LABELS[result.resourceId]}. Material transfer is now active.`);
  }, [machines, connections]);

  const removeConnection = useCallback((connectionId: string) => {
    setGame(current => ({ ...current, connections: current.connections.filter(link => link.id !== connectionId) }));
    setNotice("Connection removed.");
  }, []);

  const resetLayout = useCallback(() => {
    setGame(createSimulationState(initialMachines.map(machine => ({ ...machine, inputBuffers: {}, outputBuffers: {}, progress: 0 })), [], 250));
    setSelectedId("m-1");
    setNotice("Factory layout and simulation reset.");
  }, []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Factory size={19}/></div><div><strong>FACTORY<span>OS</span></strong><small>INDUSTRIAL AUTOMATION SYSTEM</small></div></div>
        <div className="top-stats">
          <div className="stat"><CircleDollarSign size={17}/><div><strong>${money.toFixed(2)}</strong><small>AVAILABLE FUNDS</small></div></div>
          <div className="stat"><Activity size={17}/><div><strong>${game.totalSold ? (game.totalSold * 10).toFixed(2) : "0.00"}</strong><small>LIFETIME SALES</small></div></div>
          <div className="stat"><Zap size={17}/><div><strong>{powerStats.generation.toFixed(1)} / {powerStats.demand.toFixed(1)}</strong><small>POWER GEN / DEMAND</small></div></div>
          <div className="sim-controls"><button className={running ? "icon-button active" : "icon-button"} onClick={() => setRunning(!running)} title={running ? "Pause simulation" : "Start simulation"}>{running ? <Pause size={16}/> : <Play size={16}/>}</button><span>{running ? "RUNNING" : "PAUSED"}</span></div>
        </div>
        <button className="icon-button settings" title="Settings"><Settings size={18}/></button>
      </header>

      <div className="main-layout">
        <aside className={`left-sidebar ${showMobileBuild ? "mobile-open" : ""}`}>
          <div className="mobile-panel-heading"><strong>BUILD CATALOGUE</strong><button className="icon-button" onClick={() => setShowMobileBuild(false)} aria-label="Close build catalogue"><X size={17}/></button></div>
          <div className="sidebar-heading"><span>FACTORY</span><span className="online-dot"/> <small>LOCAL</small></div>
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
          <div className="sidebar-footer"><span className="online-dot"/> LOCAL SESSION <small>BUILD 0.2.0</small></div>
        </aside>

        <section className="workspace">
          <div className="workspace-toolbar">
            <div><span className="crumb">FACILITY 01</span><span className="crumb-sep">/</span><strong>Production floor</strong><span className="autosave">{saveStatus}</span></div>
            <div className="toolbar-actions">
              <button className={tool === "select" ? "tool active" : "tool"} onClick={() => setTool("select")} title="Select and move"><MousePointer2 size={16}/></button>
              <button className={tool === "hand" ? "tool active" : "tool"} onClick={() => setTool("hand")} title="Pan workspace"><Hand size={16}/></button>
              <button className={tool === "connect" ? "tool active connect-tool" : "tool"} onClick={() => setTool("connect")} title="Connect output to input"><Cable size={16}/></button>
              <button className="tool" onClick={resetLayout} title="Reset factory"><RotateCcw size={16}/></button>
            </div>
          </div>
          <div className="mobile-dock">
            <button onClick={() => { setShowMobileBuild(true); setShowMobileInspector(false); }}><Boxes size={16}/> Build</button>
            <button className={tool === "select" ? "active" : ""} onClick={() => setTool("select")}><MousePointer2 size={16}/> Select</button>
            <button className={tool === "hand" ? "active" : ""} onClick={() => setTool("hand")}><Hand size={16}/> Pan</button>
            <button className={tool === "connect" ? "active" : ""} onClick={() => setTool("connect")}><Cable size={16}/> Connect</button>
            <button onClick={() => { setShowMobileInspector(true); setShowMobileBuild(false); }}><Settings size={16}/> Inspect</button>
          </div>
          <div className="canvas-wrap">
            <GameCanvas machines={machines} connections={connections} selectedId={selectedId} tool={tool} onSelect={setSelectedId} onMove={moveMachine} onConnect={connectPorts} onNotice={setNotice}/>
            {tool === "connect" && <div className="connect-help" role="status"><strong>CONNECT MODE</strong><span>{notice}</span><small>Tap green output → switch to Pan and move the workspace if needed → switch back to Connect → tap blue input.</small></div>}
            <div className="canvas-legend"><span><i className="legend-dot running"/> RUNNING</span><span><i className="legend-dot idle"/> IDLE / WAITING</span><span><i className="legend-dot selected"/> SELECTED</span></div>
            <div className="canvas-coordinates">{tool === "connect" ? "CONNECT MODE · DRAG OUTPUT PORT → INPUT PORT" : "GRID SYSTEM · 32 PX · SNAP ENABLED"}</div>
          </div>
          <div className="workspace-bottom"><span><span className="online-dot"/> SIMULATION {running ? "ACTIVE" : "PAUSED"}</span><span>{machines.length} MACHINES</span><span>{connections.length} CONNECTIONS</span></div>
        </section>

        <aside className={`right-sidebar ${showMobileInspector ? "mobile-open" : ""}`}>
          <div className="mobile-panel-heading"><strong>MACHINE INSPECTOR</strong><button className="icon-button" onClick={() => setShowMobileInspector(false)} aria-label="Close inspector"><X size={17}/></button></div>
          <div className="panel-title"><span>INSPECTOR</span><span className="panel-id">{selected ? selected.id.toUpperCase() : "NO SELECTION"}</span></div>
          {selected && selectedDefinition ? <>
            <div className="machine-preview"><div className="machine-glyph" style={{ color: `#${selectedDefinition.color.toString(16).padStart(6, "0")}` }}><Factory size={30}/></div><div><strong>{selected.name}</strong><small>{selectedDefinition.name.toUpperCase()} · LEVEL {selected.level}</small></div></div>
            <div className="inspector-section"><label>OPERATING STATUS</label><div className="status-row"><span className={selected.enabled ? "status-pill running" : "status-pill disabled"}>{selected.status.toUpperCase().replace("-", " ")}</span><button className="text-button" onClick={() => updateMachine(selected.id, { enabled: !selected.enabled, status: selected.enabled ? "disabled" : "idle" })}>{selected.enabled ? "Disable" : "Enable"}</button></div>{selected.blockedReason && <p className="blocked-reason">{selected.blockedReason}</p>}</div>
            <div className="inspector-section"><label>RESOURCE BUFFERS</label>{selectedDefinition.ports.map(port => <div className="metric-row" key={port.id}><span>{port.label}</span><strong>{((port.direction === "input" ? selected.inputBuffers[port.resource] : selected.outputBuffers[port.resource]) ?? 0).toFixed(2)}</strong></div>)}</div>
            <div className="inspector-section"><label>MACHINE INFORMATION</label><div className="metric-row"><span>Production rate</span><strong>{selected.productionRate.toFixed(2)} /s</strong></div><div className="metric-row"><span>Upgrade level</span><strong>{selected.level}</strong></div><div className="metric-row"><span>Connected links</span><strong>{connections.filter(link => link.fromMachineId === selected.id || link.toMachineId === selected.id).length}</strong></div></div>
            <div className="inspector-section"><label>CONNECTED LINKS</label>
              {connections.filter(link => link.fromMachineId === selected.id || link.toMachineId === selected.id).length === 0
                ? <p className="blocked-reason">No links connected.</p>
                : connections.filter(link => link.fromMachineId === selected.id || link.toMachineId === selected.id).map(link => <div className="link-row" key={link.id}><span>{RESOURCE_LABELS[link.resourceId]}</span><button className="text-button" onClick={() => removeConnection(link.id)}>Disconnect</button></div>)}
            </div>
            <div className="inspector-actions"><button className="primary-button" onClick={upgradeSelected} disabled={money < 100 * selected.level}>Upgrade · ${100 * selected.level}</button><button className="danger-button" onClick={deleteSelected}><Trash2 size={14}/> Remove machine</button></div>
          </> : <div className="empty-inspector"><Factory size={28}/><strong>No machine selected</strong><span>Select a machine on the workspace to inspect its properties.</span></div>}
          <div className="inspector-section"><label>PRODUCTION STATISTICS</label><div className="metric-row"><span>Iron ore extracted</span><strong>{productionStats.ore.toFixed(1)}</strong></div><div className="metric-row"><span>Fragments crushed</span><strong>{productionStats.fragments.toFixed(1)}</strong></div><div className="metric-row"><span>Ingots smelted</span><strong>{productionStats.ingots.toFixed(1)}</strong></div><div className="metric-row"><span>Ingots sold</span><strong>{productionStats.sold.toFixed(1)}</strong></div></div>
          <div className="inspector-section"><label>BOTTLENECK MONITOR</label>{bottlenecks.length ? bottlenecks.map(item => <div className="link-row" key={item.id}><span title={item.reason}>{item.name}: {item.status.replace("-", " ")}</span><button className="text-button" onClick={() => setSelectedId(item.id)}>Inspect</button></div>) : <p className="blocked-reason">No blocked machines detected.</p>}</div>
          <div className="inspector-hint"><BatteryCharging size={15}/>{notice}</div>
        </aside>
      </div>
      <footer className="statusbar"><span>FACTORYOS ENGINE <b>0.2.0</b></span><span>OFFLINE-FIRST ENVIRONMENT</span><span>INDEXEDDB · OFFLINE PROGRESS</span></footer>
    </main>
  );
}
