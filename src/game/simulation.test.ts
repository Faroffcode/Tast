import { describe, expect, it } from "vitest";
import { validateConnection } from "./connections";
import { createSimulationState, tickSimulation } from "./simulation";
import { applyOfflineProgress } from "./persistence";
import { createMachine, type Connection } from "../types";

const starterMachines = () => [
  createMachine("extractor", "extractor-1", 0, 0),
  createMachine("crusher", "crusher-1", 240, 0),
  createMachine("smelter", "smelter-1", 480, 0),
  createMachine("market", "market-1", 720, 0)
];

describe("FactoryOS node connections", () => {
  const machines = starterMachines();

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

  it("moves materials and sells ingots when the production line is powered", () => {
    const poweredMachines = [...starterMachines(), createMachine("generator", "generator-1", -240, 0)];
    const links: Connection[] = [
      { id: "p1", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "extractor-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
      { id: "p2", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "crusher-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
      { id: "p3", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "smelter-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
      { id: "l1", fromMachineId: "extractor-1", fromPortId: "ore-out", toMachineId: "crusher-1", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 4 },
      { id: "l2", fromMachineId: "crusher-1", fromPortId: "fragment-out", toMachineId: "smelter-1", toPortId: "fragment-in", resourceId: "iron-fragment", maxRatePerSecond: 4 },
      { id: "l3", fromMachineId: "smelter-1", fromPortId: "ingot-out", toMachineId: "market-1", toPortId: "ingot-in", resourceId: "iron-ingot", maxRatePerSecond: 4 }
    ];
    let state = createSimulationState(poweredMachines, links, 250);
    for (let i = 0; i < 300; i++) state = tickSimulation(state, 0.1);
    expect(state.totalSold).toBeGreaterThan(0);
    expect(state.money).toBeGreaterThan(250);
    expect(state.totalPowerGenerated).toBeGreaterThan(0);
    expect(state.totalPowerConsumed).toBeGreaterThan(0);
  });

  it("charges a battery and routes stored electricity to a machine", () => {
    const generator = createMachine("generator", "g1", 0, 0);
    const battery = createMachine("battery", "b1", 240, 0);
    const extractor = createMachine("extractor", "e1", 480, 0);
    const links: Connection[] = [
      { id: "charge", fromMachineId: "g1", fromPortId: "power-out", toMachineId: "b1", toPortId: "charge-in", resourceId: "electricity", maxRatePerSecond: 10 },
      { id: "discharge", fromMachineId: "b1", fromPortId: "power-out", toMachineId: "e1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 10 }
    ];
    let state = createSimulationState([generator, battery, extractor], links, 0);
    for (let i = 0; i < 100; i++) state = tickSimulation(state, 0.1);
    expect(state.totalProduced["iron-ore"] ?? 0).toBeGreaterThan(0);
    expect(state.machines.find(machine => machine.id === "b1")?.outputBuffers.electricity ?? 0).toBeGreaterThanOrEqual(0);
  });

  it("stores iron fragments and ingots as well as ore", () => {
    const storage = createMachine("storage", "s1", 0, 0);
    storage.inputBuffers["iron-fragment"] = 12;
    storage.inputBuffers["iron-ingot"] = 4;
    const state = createSimulationState([storage], [], 0);
    const next = tickSimulation(state, 1);
    expect(next.machines[0].outputBuffers["iron-fragment"]).toBe(8);
    expect(next.machines[0].outputBuffers["iron-ingot"]).toBe(4);
    expect(next.machines[0].inputBuffers["iron-fragment"]).toBe(4);
  });


  it("transports material through a conveyor at its rated throughput", () => {
    const source = createMachine("storage", "source", 0, 0);
    const belt = createMachine("conveyor", "belt", 200, 0);
    const target = createMachine("storage", "target", 400, 0);
    source.outputBuffers["iron-ore"] = 20;
    const links: Connection[] = [
      { id: "belt-in", fromMachineId: "source", fromPortId: "ore-out", toMachineId: "belt", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 20 },
      { id: "belt-out", fromMachineId: "belt", fromPortId: "ore-out", toMachineId: "target", toPortId: "ore-in", resourceId: "iron-ore", maxRatePerSecond: 20 }
    ];
    let state = createSimulationState([source, belt, target], links, 0);
    for (let i = 0; i < 10; i++) state = tickSimulation(state, 0.1);
    const beltMachine = state.machines.find(machine => machine.id === "belt")!;
    const targetMachine = state.machines.find(machine => machine.id === "target")!;
    expect(targetMachine.outputBuffers["iron-ore"] ?? 0).toBeCloseTo(4.8, 1);
    expect(targetMachine.inputBuffers["iron-ore"] ?? 0).toBeCloseTo(0.6, 1);
    expect(beltMachine.outputBuffers["iron-ore"] ?? 0).toBeCloseTo(0, 5);
  });

  it("blocks powered machinery without an electricity connection", () => {
    const state = createSimulationState([createMachine("extractor", "e1", 0, 0)], [], 250);
    const next = tickSimulation(state, 0.1);
    expect(next.machines[0].status).toBe("no-power");
    expect(next.totalProduced["iron-ore"] ?? 0).toBe(0);
  });
});

describe("FactoryOS offline progress", () => {
  it("simulates production while the game is closed", () => {
    const machines = [...starterMachines(), createMachine("generator", "generator-1", -240, 0)];
    const links: Connection[] = [
      { id: "p1", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "extractor-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
      { id: "p2", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "crusher-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
      { id: "p3", fromMachineId: "generator-1", fromPortId: "power-out", toMachineId: "smelter-1", toPortId: "power-in", resourceId: "electricity", maxRatePerSecond: 20 },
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
