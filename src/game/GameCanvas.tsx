import { useEffect, useRef } from "react";
import { Application, Container, Graphics, Rectangle, Text } from "pixi.js";
import type { FederatedPointerEvent } from "pixi.js";
import type { Machine } from "../types";
import { MACHINE_CATALOG } from "../types";

interface Props {
  machines: Machine[];
  selectedId: string | null;
  tool: "select" | "hand";
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
}

function addLabel(node: Container, value: string, x: number, y: number, size: number, color: number, bold = false) {
  const label = new Text({ text: value, style: { fontFamily: "Arial", fontSize: size, fill: color, fontWeight: bold ? "bold" : "normal" } });
  label.position.set(x, y);
  node.addChild(label);
}

export function GameCanvas({ machines, selectedId, tool, onSelect, onMove }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const worldRef = useRef<Container | null>(null);
  const gridRef = useRef<Graphics | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const latest = useRef({ machines, selectedId, tool, onSelect, onMove });
  const renderRef = useRef<() => void>(() => {});
  latest.current = { machines, selectedId, tool, onSelect, onMove };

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
      const grid = gridRef.current;
      world.removeChildren();
      if (grid) world.addChild(grid);
      for (const machine of latest.current.machines) {
        const def = MACHINE_CATALOG.find(item => item.type === machine.type);
        if (!def) continue;
        const node = new Container();
        node.position.set(machine.x, machine.y);
        node.eventMode = "static";
        node.cursor = latest.current.tool === "hand" ? "grab" : "pointer";
        node.hitArea = new Rectangle(0, 0, 190, 112);
        const selected = machine.id === latest.current.selectedId;
        const card = new Graphics();
        card.roundRect(0, 0, 190, 112, 8).fill({ color: 0x172333, alpha: 0.98 });
        card.roundRect(0, 0, 190, 112, 8).stroke({ color: selected ? 0xf59e0b : 0x3a4b61, width: selected ? 2 : 1 });
        card.rect(0, 0, 190, 3).fill({ color: def.color });
        card.circle(15, 22, 4).fill({ color: machine.enabled ? 0x22c55e : 0x64748b });
        node.addChild(card);
        addLabel(node, def.name.toUpperCase(), 27, 16, 10, 0xa9b9cc, true);
        addLabel(node, machine.name, 14, 39, 13, 0xf1f5f9, true);
        addLabel(node, `OUTPUT  ${machine.productionRate.toFixed(2)}/s`, 14, 68, 10, 0x9aabc0);
        addLabel(node, machine.enabled ? "● READY" : "Ⅱ DISABLED", 14, 89, 9, machine.enabled ? 0x4ade80 : 0xf87171);
        node.addChild(new Graphics().circle(0, 56, 5).fill({ color: 0x94a3b8 }));
        node.addChild(new Graphics().circle(190, 56, 5).fill({ color: 0x22c55e }));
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
          const x = Math.round((p.x - drag.offsetX) / 16) * 16;
          const y = Math.round((p.y - drag.offsetY) / 16) * 16;
          latest.current.onMove(drag.id, x, y);
        }
      });
      app.stage.on("pointerup", () => { dragRef.current = null; panRef.current = null; });
      app.stage.on("pointerupoutside", () => { dragRef.current = null; panRef.current = null; });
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

  useEffect(() => {
    renderRef.current();
  }, [machines, selectedId, tool]);

  return <div className="game-canvas" ref={hostRef} aria-label="Factory workspace canvas" />;
}
