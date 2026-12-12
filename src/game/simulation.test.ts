import { describe, expect, it } from "vitest";
import { validateConnection } from "./connections";
import { createSimulationState, tickSimulation } from "./simulation";
import { applyOfflineProgress } from "./persistence";
import { createMachine, type Connection } from "../types";

describe("FactoryOS node connections", () => {
  const machines = [
    createMachine("extractor", "extractor-1", 0, 0),
    createMachine("crusher", "crusher-1", 240, 0),
    createMachine("smelter", "smelter-1", 480, 0),
    createMachine("market", "market-1", 720, 0)
  ];

  it("accepts matching output-to-input resource ports", () => {
    const result = validateConnection(machines, [], "extractor-1", "ore-out", "crusher-1", "ore-in");
    expect(result.valid).toBe(true);
    expect(result.resourceId).toBe("iron-ore");
  });

  it("rejects incompatible resource ports", () => {
    const result = validateConnection(machines, [], "extractor-1", "ore-out", "smelter-1", "fragment-in");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Incompatible");
  });

  it("rejects duplicate connections", () => {
    const existing: Connection = {
      id: "link-1", fromMachineId: "extractor-1", fromPortId: "ore-out",
      toMachineId: "crusher-1", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 4
    };
    const result = validateConnection(machines, [existing], "extractor-1", "ore-out", "crusher-1", "ore-in");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("already connected");
  });

  it("moves ore through a connected chain and sells ingots", () => {
    const links: Connection[] = [
      { id: "l1", fromMachineId: "extractor-1", fromPortId: "ore-out", toMachineId: "crusher-1", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 4 },
      { id: "l2", fromMachineId: "crusher-1", fromPortId: "fragment-out", toMachineId: "smelter-1", toPortId: "fragment-in", resourceId: "iron-fragment", maxRatePerSecond: 4 },
      { id: "l3", fromMachineId: "smelter-1", fromPortId: "ingot-out", toMachineId: "market-1", toPortId: "ingot-in", resourceId: "iron-ingot", maxRatePerSecond: 4 }
    ];
    let state = createSimulationState(machines, links, 250);
    for (let i = 0; i < 200; i++) state = tickSimulation(state, 0.1);
    expect(state.totalSold).toBeGreaterThan(0);
    expect(state.money).toBeGreaterThan(250);
    expect(state.totalProduced["iron-ore"]).toBeGreaterThan(0);
  });
});

describe("FactoryOS offline progress", () => {
  it("simulates production while the game is closed", () => {
    const links: Connection[] = [
      { id: "off-1", fromMachineId: "extractor-1", fromPortId: "ore-out", toMachineId: "crusher-1", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 4 },
      { id: "off-2", fromMachineId: "crusher-1", fromPortId: "fragment-out", toMachineId: "smelter-1", toPortId: "fragment-in", resourceId: "iron-fragment", maxRatePerSecond: 4 },
      { id: "off-3", fromMachineId: "smelter-1", fromPortId: "ingot-out", toMachineId: "market-1", toPortId: "ingot-in", resourceId: "iron-ingot", maxRatePerSecond: 4 }
    ];
    const state = createSimulationState(machines, links, 250);
    const result = applyOfflineProgress({ version: 1, savedAt: 1_000, state }, 61_000);
    expect(result.elapsedSeconds).toBe(60);
    expect(result.capped).toBe(false);
    expect(result.state.totalSold).toBeGreaterThan(0);
    expect(result.state.money).toBeGreaterThan(250);
  });

  it("caps offline catch-up at eight hours", () => {
    const state = createSimulationState([], [], 250);
    const result = applyOfflineProgress({ version: 1, savedAt: 0, state }, 9 * 60 * 60 * 1000);
    expect(result.elapsedSeconds).toBe(8 * 60 * 60);
    expect(result.capped).toBe(true);
  });
});
