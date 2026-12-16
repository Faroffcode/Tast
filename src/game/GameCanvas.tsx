import { useEffect, useRef } from "react";
import { Application, Container, Graphics, Rectangle, Text } from "pixi.js";
import type { FederatedPointerEvent } from "pixi.js";
import type { Connection, Machine, PortDefinition } from "../types";
import { getMachineDefinition, MACHINE_CATALOG } from "../types";

interface Props {
  machines: Machine[];
  connections: Connection[];
  selectedId: string | null;
  tool: "select" | "hand" | "connect";
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
  onConnect: (fromMachineId: string, fromPortId: string, toMachineId: string, toPortId: string) => void;
  onNotice: (message: string) => void;
}

function addLabel(node: Container, value: string, x: number, y: number, size: number, color: number, bold = false) {
  const label = new Text({ text: value, style: { fontFamily: "Arial", fontSize: size, fill: color, fontWeight: bold ? "bold" : "normal" } });
  label.position.set(x, y);
  node.addChild(label);
}

function nodeHeight(definitionPorts: PortDefinition[]) {
  const maxPortsOnSide = Math.max(
    definitionPorts.filter(port => port.direction === "input").length,
    definitionPorts.filter(port => port.direction === "output").length
  );
  return Math.max(112, 56 + maxPortsOnSide * 24);
}

function portY(port: PortDefinition, definitionPorts: PortDefinition[]) {
  const sameSide = definitionPorts.filter(item => item.direction === port.direction);
  const index = sameSide.findIndex(item => item.id === port.id);
  return nodeHeight(definitionPorts) / 2 + (index - (sameSide.length - 1) / 2) * 24;
}

export function GameCanvas({ machines, connections, selectedId, tool, onSelect, onMove, onConnect, onNotice }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const worldRef = useRef<Container | null>(null);
  const gridRef = useRef<Graphics | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const pendingOutputRef = useRef<{ machineId: string; portId: string } | null>(null);
  const latest = useRef({ machines, connections, selectedId, tool, onSelect, onMove, onConnect, onNotice });
  const renderRef = useRef<() => void>(() => {});
  latest.current = { machines, connections, selectedId, tool, onSelect, onMove, onConnect, onNotice };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    const app = new Application();
    appRef.current = app;

    const drawGrid = () => {
      const grid = gridRef.current;
      const world = worldRef.current;
      if (!grid || !world) return;
      grid.clear();
      const step = 32;
      const left = -world.x / world.scale.x;
      const top = -world.y / world.scale.y;
      const right = left + app.screen.width / world.scale.x;
      const bottom = top + app.screen.height / world.scale.y;
      for (let x = Math.floor(left / step) * step; x <= right; x += step) {
        const major = x % 160 === 0;
        grid.moveTo(x, top).lineTo(x, bottom).stroke({ color: major ? 0x34445a : 0x253246, alpha: major ? 0.62 : 0.42, width: major ? 1 : 0.7 });
      }
      for (let y = Math.floor(top / step) * step; y <= bottom; y += step) {
        const major = y % 160 === 0;
        grid.moveTo(left, y).lineTo(right, y).stroke({ color: major ? 0x34445a : 0x253246, alpha: major ? 0.62 : 0.42, width: major ? 1 : 0.7 });
      }
    };

    renderRef.current = () => {
      const world = worldRef.current;
      if (!world || disposed) return;
      world.removeChildren();
      if (gridRef.current) world.addChild(gridRef.current);

      for (const link of latest.current.connections) {
        const source = latest.current.machines.find(machine => machine.id === link.fromMachineId);
        const target = latest.current.machines.find(machine => machine.id === link.toMachineId);
        if (!source || !target) continue;
        const sourceDef = getMachineDefinition(source.type);
        const targetDef = getMachineDefinition(target.type);
        const outPort = sourceDef.ports.find(port => port.id === link.fromPortId);
        const inPort = targetDef.ports.find(port => port.id === link.toPortId);
        if (!outPort || !inPort) continue;
        const sx = source.x + 190, sy = source.y + portY(outPort, sourceDef.ports);
        const tx = target.x, ty = target.y + portY(inPort, targetDef.ports);
        const bend = Math.max(45, Math.abs(tx - sx) * 0.45);
        const wire = new Graphics();
        wire.moveTo(sx, sy).bezierCurveTo(sx + bend, sy, tx - bend, ty, tx, ty).stroke({ color: 0x25c78a, width: 2.5, alpha: 0.9 });
        wire.circle(sx, sy, 3).fill({ color: 0x25c78a });
        wire.circle(tx, ty, 3).fill({ color: 0x25c78a });
        world.addChild(wire);
      }

      for (const machine of latest.current.machines) {
        const def = MACHINE_CATALOG.find(item => item.type === machine.type);
        if (!def) continue;
        const node = new Container();
        node.position.set(machine.x, machine.y);
        node.eventMode = "static";
        node.cursor = latest.current.tool === "hand" ? "grab" : "pointer";
        const height = nodeHeight(def.ports);
        node.hitArea = new Rectangle(0, 0, 190, height);
        const selected = machine.id === latest.current.selectedId;
        const card = new Graphics();
        card.roundRect(0, 0, 190, height, 8).fill({ color: 0x172333, alpha: 0.98 });
        card.roundRect(0, 0, 190, height, 8).stroke({ color: selected ? 0xf59e0b : 0x3a4b61, width: selected ? 2 : 1 });
        card.rect(0, 0, 190, 3).fill({ color: def.color });
        card.circle(15, 22, 4).fill({ color: machine.enabled ? 0x22c55e : 0x64748b });
        node.addChild(card);
        addLabel(node, def.name.toUpperCase(), 27, 16, 10, 0xa9b9cc, true);
        addLabel(node, machine.name, 14, 39, 13, 0xf1f5f9, true);
        addLabel(node, `OUT  ${(machine.outputBuffers[def.ports.find(p => p.direction === "output")?.resource ?? "iron-ore"] ?? 0).toFixed(1)}`, 14, 68, 10, 0x9aabc0);
        addLabel(node, machine.status.toUpperCase().replace("-", " "), 14, 89, 9, machine.enabled ? 0x4ade80 : 0xf87171);

        for (const port of def.ports) {
          const x = port.direction === "input" ? 0 : 190;
          const y = portY(port, def.ports);
          const portGraphic = new Graphics();
          // Large invisible hit target makes ports practical to tap on phones.
          portGraphic.circle(x, y, 10).fill({ color: port.direction === "input" ? 0x60a5fa : 0x25c78a });
          if (pendingOutputRef.current?.machineId === machine.id && pendingOutputRef.current.portId === port.id) portGraphic.circle(x, y, 14).stroke({ color: 0xfbbf24, width: 3 });
          portGraphic.circle(x, y, 4).fill({ color: 0xe7f0fa });
          portGraphic.eventMode = "static";
          portGraphic.cursor = latest.current.tool === "connect" ? "crosshair" : "pointer";
          portGraphic.hitArea = new Rectangle(x - 23, y - 23, 46, 46);
          // pointertap avoids starting a connection on an accidental touch-drag.
          portGraphic.on("pointertap", (event: FederatedPointerEvent) => {
            event.stopPropagation();
            if (latest.current.tool === "connect") {
              if (port.direction === "output") {
                pendingOutputRef.current = { machineId: machine.id, portId: port.id };
                latest.current.onNotice(`Output selected: ${machine.name} · ${port.label}. Now tap a compatible blue input port.`);
                renderRef.current();
              } else {
                const pending = pendingOutputRef.current;
                if (!pending) {
                  latest.current.onNotice("Tap a green output port first, then tap the destination blue input port.");
                  return;
                }
                latest.current.onConnect(pending.machineId, pending.portId, machine.id, port.id);
                pendingOutputRef.current = null;
                renderRef.current();
              }
            } else if (latest.current.tool === "select") {
              latest.current.onSelect(machine.id);
            }
          });
          node.addChild(portGraphic);
        }

        node.on("pointerdown", (event: FederatedPointerEvent) => {
          event.stopPropagation();
          if (latest.current.tool === "select") {
            latest.current.onSelect(machine.id);
            const p = world.toLocal(event.global);
            dragRef.current = { id: machine.id, offsetX: p.x - machine.x, offsetY: p.y - machine.y };
          }
        });
        world.addChild(node);
      }
    };

    const setup = async () => {
      await app.init({ background: "#111a27", antialias: true, resizeTo: host, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
      if (disposed) { app.destroy(); return; }
      host.appendChild(app.canvas);
      const world = new Container();
      worldRef.current = world;
      const grid = new Graphics();
      gridRef.current = grid;
      world.addChild(grid);
      world.position.set(24, 24);
      app.stage.addChild(world);
      app.stage.eventMode = "static";
      app.stage.hitArea = new Rectangle(-100000, -100000, 200000, 200000);

      app.stage.on("pointerdown", (event: FederatedPointerEvent) => {
        if (dragRef.current) return;
        if (latest.current.tool === "hand" || event.button === 1) {
          panRef.current = { x: world.x, y: world.y, startX: event.global.x, startY: event.global.y };
        } else if (event.target === app.stage) {
          latest.current.onSelect(null);
          pendingOutputRef.current = null;
        }
      });
      app.stage.on("pointermove", (event: FederatedPointerEvent) => {
        if (panRef.current) {
          world.position.set(panRef.current.x + event.global.x - panRef.current.startX, panRef.current.y + event.global.y - panRef.current.startY);
          drawGrid();
        }
        const drag = dragRef.current;
        if (drag) {
          const p = world.toLocal(event.global);
          latest.current.onMove(drag.id, Math.round((p.x - drag.offsetX) / 16) * 16, Math.round((p.y - drag.offsetY) / 16) * 16);
        }
      });
      app.stage.on("pointerup", () => { dragRef.current = null; panRef.current = null; });
      app.stage.on("pointerupoutside", () => { dragRef.current = null; panRef.current = null; });
      app.canvas.style.touchAction = "none";
      app.canvas.addEventListener("wheel", (event) => {
        event.preventDefault();
        const next = Math.max(0.45, Math.min(1.8, world.scale.x * (event.deltaY < 0 ? 1.08 : 0.92)));
        const rect = app.canvas.getBoundingClientRect();
        const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        const local = world.toLocal(point);
        world.scale.set(next);
        world.position.set(point.x - local.x * next, point.y - local.y * next);
        drawGrid();
      }, { passive: false });

      // Native pointer tracking adds two-finger pinch zoom while preserving Pixi's one-finger node gestures.
      const activePointers = new Map<number, { x: number; y: number }>();
      let pinchStartDistance = 0;
      let pinchStartScale = 1;
      let pinchWorldX = 0;
      let pinchWorldY = 0;
      let pinchMidX = 0;
      let pinchMidY = 0;
      const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
      const midpoint = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const onPointerDown = (event: PointerEvent) => {
        activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (activePointers.size === 2) {
          const [a, b] = [...activePointers.values()];
          const rect = app.canvas.getBoundingClientRect();
          const mid = midpoint(a, b);
          pinchMidX = mid.x - rect.left;
          pinchMidY = mid.y - rect.top;
          pinchStartDistance = Math.max(1, distance(a, b));
          pinchStartScale = world.scale.x;
          const local = world.toLocal({ x: pinchMidX, y: pinchMidY });
          pinchWorldX = local.x;
          pinchWorldY = local.y;
          dragRef.current = null;
          panRef.current = null;
          event.preventDefault();
        }
      };
      const onPointerMove = (event: PointerEvent) => {
        if (!activePointers.has(event.pointerId)) return;
        activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (activePointers.size >= 2) {
          const [a, b] = [...activePointers.values()];
          const rect = app.canvas.getBoundingClientRect();
          const mid = midpoint(a, b);
          const midX = mid.x - rect.left;
          const midY = mid.y - rect.top;
          const nextScale = Math.max(0.4, Math.min(2.5, pinchStartScale * distance(a, b) / pinchStartDistance));
          world.scale.set(nextScale);
          world.position.set(midX - pinchWorldX * nextScale, midY - pinchWorldY * nextScale);
          pinchMidX = midX;
          pinchMidY = midY;
          drawGrid();
          event.preventDefault();
        }
      };
      const onPointerUp = (event: PointerEvent) => {
        activePointers.delete(event.pointerId);
        if (activePointers.size < 2) pinchStartDistance = 0;
      };
      app.canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
      app.canvas.addEventListener("pointermove", onPointerMove, { passive: false });
      app.canvas.addEventListener("pointerup", onPointerUp);
      app.canvas.addEventListener("pointercancel", onPointerUp);
      drawGrid();
      renderRef.current();
    };

    void setup();
    const observer = new ResizeObserver(() => drawGrid());
    observer.observe(host);
    return () => {
      disposed = true;
      observer.disconnect();
      renderRef.current = () => {};
      app.destroy();
      appRef.current = null;
      worldRef.current = null;
      gridRef.current = null;
    };
  }, []);

  useEffect(() => { renderRef.current(); }, [machines, connections, selectedId, tool]);
  return <div className="game-canvas" ref={hostRef} aria-label="Factory workspace canvas" />;
}
