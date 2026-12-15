import { findPort } from "./connections";
import type { Connection, Machine, ResourceId } from "../types";

export interface SimulationState {
  machines: Machine[];
  connections: Connection[];
  money: number;
  totalSold: number;
  totalProduced: Partial<Record<ResourceId, number>>;
  totalPowerGenerated: number;
  totalPowerConsumed: number;
}

const BUFFER_CAPACITY = 100;
const GENERATOR_OUTPUT_PER_SECOND = 20;
const STORAGE_TRANSFER_PER_SECOND = 8;
const BATTERY_CAPACITY = 500;
const BATTERY_RATE_PER_SECOND = 10;
const CONVEYOR_RATE_PER_SECOND = 6;
const ROUTER_RATE_PER_SECOND = 18;
const POWER_DEMAND: Partial<Record<Machine["type"], number>> = {
  extractor: 0.5,
  crusher: 1,
  smelter: 1.5
};
const SALE_PRICES: Partial<Record<ResourceId, number>> = { "iron-ingot": 10 };
const MATERIAL_RESOURCES: ResourceId[] = ["iron-ore", "iron-fragment", "iron-ingot"];

function addBuffer(buffer: Partial<Record<ResourceId, number>>, resource: ResourceId, amount: number) {
  buffer[resource] = (buffer[resource] ?? 0) + amount;
}

function processMachine(machine: Machine, dt: number, totals: Partial<Record<ResourceId, number>>, state: SimulationState) {
  if (!machine.enabled) {
    machine.status = "disabled";
    machine.blockedReason = "Machine manually disabled.";
    return;
  }
  machine.blockedReason = undefined;

  if (machine.type === "generator") {
    const amount = Math.min(GENERATOR_OUTPUT_PER_SECOND * dt, BUFFER_CAPACITY * 2 - (machine.outputBuffers.electricity ?? 0));
    if (amount > 0) {
      addBuffer(machine.outputBuffers, "electricity", amount);
      totals.electricity = (totals.electricity ?? 0) + amount;
      state.totalPowerGenerated += amount;
      machine.status = "running";
    } else {
      machine.status = "output-blocked";
      machine.blockedReason = "Power output buffer is full. Connect more consumers.";
    }
    return;
  }

  if (machine.type === "battery") {
    const stored = machine.outputBuffers.electricity ?? 0;
    const incoming = machine.inputBuffers.electricity ?? 0;
    const charge = Math.min(incoming, BATTERY_RATE_PER_SECOND * dt, BATTERY_CAPACITY - stored);
    if (charge > 0) {
      machine.inputBuffers.electricity = incoming - charge;
      addBuffer(machine.outputBuffers, "electricity", charge);
      machine.status = "running";
    } else {
      machine.status = stored > 0 ? "idle" : "waiting-input";
      machine.blockedReason = stored > 0 ? undefined : "Waiting for electricity to charge.";
    }
    return;
  }

  if (machine.type === "splitter" || machine.type === "merger") {
    let moved = 0;
    for (const resource of MATERIAL_RESOURCES) {
      const available = machine.inputBuffers[resource] ?? 0;
      const output = machine.outputBuffers[resource] ?? 0;
      const amount = Math.min(available, ROUTER_RATE_PER_SECOND * dt, BUFFER_CAPACITY - output);
      if (amount > 0) {
        machine.inputBuffers[resource] = available - amount;
        addBuffer(machine.outputBuffers, resource, amount);
        moved += amount;
      }
    }
    machine.status = moved > 0 ? "running" : "waiting-input";
    machine.blockedReason = moved > 0 ? undefined : machine.type === "splitter"
      ? "Waiting for material to distribute."
      : "Waiting for material from input lanes.";
    return;
  }

  if (machine.type === "conveyor") {
    let moved = 0;
    for (const resource of MATERIAL_RESOURCES) {
      const available = machine.inputBuffers[resource] ?? 0;
      const output = machine.outputBuffers[resource] ?? 0;
      const amount = Math.min(available, CONVEYOR_RATE_PER_SECOND * dt, BUFFER_CAPACITY - output);
      if (amount > 0) {
        machine.inputBuffers[resource] = available - amount;
        addBuffer(machine.outputBuffers, resource, amount);
        moved += amount;
      }
    }
    machine.status = moved > 0 ? "running" : "waiting-input";
    machine.blockedReason = moved > 0 ? undefined : "Waiting for material on a conveyor input.";
    return;
  }

  const demand = POWER_DEMAND[machine.type] ?? 0;
  if (demand > 0) {
    const availablePower = machine.inputBuffers.electricity ?? 0;
    const requiredPower = demand * dt;
    if (availablePower + 1e-9 < requiredPower) {
      machine.status = "no-power";
      machine.blockedReason = "Insufficient electricity. Connect a generator to the power input.";
      return;
    }
    machine.inputBuffers.electricity = Math.max(0, availablePower - requiredPower);
    state.totalPowerConsumed += requiredPower;
  }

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
    let moved = 0;
    for (const resource of MATERIAL_RESOURCES) {
      const available = machine.inputBuffers[resource] ?? 0;
      const output = machine.outputBuffers[resource] ?? 0;
      const amount = Math.min(available, STORAGE_TRANSFER_PER_SECOND * dt, 500 - output);
      if (amount > 0) {
        machine.inputBuffers[resource] = available - amount;
        addBuffer(machine.outputBuffers, resource, amount);
        moved += amount;
      }
    }
    machine.status = moved > 0 ? "running" : "idle";
    machine.blockedReason = moved > 0 ? undefined : "No materials available to store, or storage outputs are full.";
    return;
  }
  machine.status = "idle";
}

export function createSimulationState(machines: Machine[], connections: Connection[], money: number): SimulationState {
  return { machines, connections, money, totalSold: 0, totalProduced: {}, totalPowerGenerated: 0, totalPowerConsumed: 0 };
}

export function tickSimulation(state: SimulationState, dt = 0.1): SimulationState {
  const machines = state.machines.map(machine => ({
    ...machine,
    inputBuffers: { ...machine.inputBuffers },
    outputBuffers: { ...machine.outputBuffers }
  }));
  const next: SimulationState = {
    ...state, machines, connections: state.connections.map(link => ({ ...link })),
    totalProduced: { ...state.totalProduced },
    totalPowerGenerated: state.totalPowerGenerated ?? 0,
    totalPowerConsumed: state.totalPowerConsumed ?? 0
  };

  for (const machine of machines) processMachine(machine, dt, next.totalProduced, next);

  const orderedConnections = [...next.connections];
  for (const splitter of machines.filter(machine => machine.type === "splitter")) {
    const positions = orderedConnections
      .map((link, index) => link.fromMachineId === splitter.id ? index : -1)
      .filter(index => index >= 0);
    if (positions.length > 1) {
      const links = positions.map(index => orderedConnections[index]);
      const start = Math.floor(splitter.progress) % links.length;
      const rotated = [...links.slice(start), ...links.slice(0, start)];
      positions.forEach((position, index) => { orderedConnections[position] = rotated[index]; });
    }
  }

  for (const link of orderedConnections) {
    const source = machines.find(machine => machine.id === link.fromMachineId);
    const target = machines.find(machine => machine.id === link.toMachineId);
    if (!source || !target || !source.enabled || !target.enabled) continue;
    const output = findPort(source, link.fromPortId);
    const input = findPort(target, link.toPortId);
    if (!output || !input) continue;
    const available = source.outputBuffers[link.resourceId] ?? 0;
    const destination = target.inputBuffers[link.resourceId] ?? 0;
    const transfer = Math.min(available, link.maxRatePerSecond * dt, output.maxRatePerSecond * dt, input.maxRatePerSecond * dt, input.capacity - destination);
    if (transfer <= 0) continue;
    source.outputBuffers[link.resourceId] = available - transfer;
    addBuffer(target.inputBuffers, link.resourceId, transfer);
    link.transferredThisSecond = (link.transferredThisSecond ?? 0) + transfer;
  }

  for (const splitter of machines.filter(machine => machine.type === "splitter")) {
    const outputCount = next.connections.filter(link => link.fromMachineId === splitter.id).length;
    if (outputCount > 1) splitter.progress = (Math.floor(splitter.progress) + 1) % outputCount;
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
