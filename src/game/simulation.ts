import { findPort } from "./connections";
import { getMachineDefinition, type Connection, type Machine, type MachineStatus, type ResourceId } from "../types";

export interface SimulationState {
  machines: Machine[];
  connections: Connection[];
  money: number;
  totalSold: number;
  totalProduced: Partial<Record<ResourceId, number>>;
}

const BUFFER_CAPACITY = 100;
const SALE_PRICES: Partial<Record<ResourceId, number>> = { "iron-ingot": 10 };

function addBuffer(buffer: Partial<Record<ResourceId, number>>, resource: ResourceId, amount: number) {
  buffer[resource] = (buffer[resource] ?? 0) + amount;
}

function processMachine(machine: Machine, dt: number, totals: Partial<Record<ResourceId, number>>) {
  if (!machine.enabled) {
    machine.status = "disabled";
    machine.blockedReason = "Machine manually disabled.";
    return;
  }
  machine.blockedReason = undefined;
  if (machine.type === "extractor") {
    const amount = Math.min(machine.productionRate * dt, BUFFER_CAPACITY - (machine.outputBuffers["iron-ore"] ?? 0));
    if (amount > 0) {
      addBuffer(machine.outputBuffers, "iron-ore", amount);
      totals["iron-ore"] = (totals["iron-ore"] ?? 0) + amount;
      machine.status = "running";
    } else {
      machine.status = "output-blocked";
      machine.blockedReason = "Ore output buffer is full.";
    }
    return;
  }
  if (machine.type === "crusher") {
    const available = machine.inputBuffers["iron-ore"] ?? 0;
    const amount = Math.min(available, machine.productionRate * 2 * dt, BUFFER_CAPACITY - (machine.outputBuffers["iron-fragment"] ?? 0));
    if (amount > 0) {
      machine.inputBuffers["iron-ore"] = available - amount;
      addBuffer(machine.outputBuffers, "iron-fragment", amount);
      totals["iron-fragment"] = (totals["iron-fragment"] ?? 0) + amount;
      machine.status = "running";
    } else {
      machine.status = available <= 0 ? "waiting-input" : "output-blocked";
      machine.blockedReason = available <= 0 ? "Waiting for iron ore." : "Fragment output buffer is full.";
    }
    return;
  }
  if (machine.type === "smelter") {
    const available = machine.inputBuffers["iron-fragment"] ?? 0;
    const outputRoom = BUFFER_CAPACITY - (machine.outputBuffers["iron-ingot"] ?? 0);
    const ingots = Math.min(available / 2, machine.productionRate * dt, outputRoom);
    if (ingots > 0) {
      machine.inputBuffers["iron-fragment"] = available - ingots * 2;
      addBuffer(machine.outputBuffers, "iron-ingot", ingots);
      totals["iron-ingot"] = (totals["iron-ingot"] ?? 0) + ingots;
      machine.status = "running";
    } else {
      machine.status = available < 2 ? "waiting-input" : "output-blocked";
      machine.blockedReason = available < 2 ? "Requires 2 iron fragments per ingot." : "Ingot output buffer is full.";
    }
    return;
  }
  if (machine.type === "storage") {
    const amount = Math.min(machine.inputBuffers["iron-ore"] ?? 0, 4 * dt, BUFFER_CAPACITY - (machine.outputBuffers["iron-ore"] ?? 0));
    if (amount > 0) {
      machine.inputBuffers["iron-ore"] = (machine.inputBuffers["iron-ore"] ?? 0) - amount;
      addBuffer(machine.outputBuffers, "iron-ore", amount);
      machine.status = "running";
    } else {
      machine.status = "idle";
      machine.blockedReason = "No ore available to buffer.";
    }
    return;
  }
  machine.status = "idle";
  machine.blockedReason = machine.type === "generator" ? "Power network simulation is not active yet." : undefined;
}

export function createSimulationState(machines: Machine[], connections: Connection[], money: number): SimulationState {
  return { machines, connections, money, totalSold: 0, totalProduced: {} };
}

export function tickSimulation(state: SimulationState, dt = 0.1): SimulationState {
  const machines = state.machines.map(machine => ({
    ...machine,
    inputBuffers: { ...machine.inputBuffers },
    outputBuffers: { ...machine.outputBuffers }
  }));
  const next: SimulationState = { ...state, machines, connections: state.connections, totalProduced: { ...state.totalProduced } };

  for (const machine of machines) processMachine(machine, dt, next.totalProduced);

  for (const link of next.connections) {
    const source = machines.find(machine => machine.id === link.fromMachineId);
    const target = machines.find(machine => machine.id === link.toMachineId);
    if (!source || !target || !source.enabled || !target.enabled) continue;
    const output = findPort(source, link.fromPortId);
    const input = findPort(target, link.toPortId);
    if (!output || !input) continue;
    const available = source.outputBuffers[link.resourceId] ?? 0;
    const destination = target.inputBuffers[link.resourceId] ?? 0;
    const transfer = Math.min(available, link.maxRatePerSecond * dt, input.capacity - destination);
    if (transfer <= 0) continue;
    source.outputBuffers[link.resourceId] = available - transfer;
    addBuffer(target.inputBuffers, link.resourceId, transfer);
    link.transferredThisSecond = (link.transferredThisSecond ?? 0) + transfer;
  }

  for (const machine of machines) {
    if (machine.type !== "market" || !machine.enabled) continue;
    const available = machine.inputBuffers["iron-ingot"] ?? 0;
    if (available > 0) {
      machine.inputBuffers["iron-ingot"] = 0;
      next.money += available * (SALE_PRICES["iron-ingot"] ?? 0);
      next.totalSold += available;
      machine.status = "running";
      machine.blockedReason = undefined;
    } else {
      machine.status = "waiting-input";
      machine.blockedReason = "Waiting for finished iron ingots.";
    }
  }

  return next;
}
