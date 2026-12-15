export type MachineType = "extractor" | "crusher" | "smelter" | "market" | "storage" | "generator" | "battery" | "conveyor" | "splitter" | "merger";
export type ResourceId = "iron-ore" | "iron-fragment" | "iron-ingot" | "electricity";
export type MachineStatus = "running" | "idle" | "waiting-input" | "output-blocked" | "no-power" | "disabled" | "fault";
export type PortDirection = "input" | "output";

export interface PortDefinition {
  id: string;
  label: string;
  direction: PortDirection;
  resource: ResourceId;
  maxRatePerSecond: number;
  capacity: number;
}

export interface Machine {
  id: string;
  type: MachineType;
  name: string;
  x: number;
  y: number;
  level: number;
  enabled: boolean;
  productionRate: number;
  status: MachineStatus;
  blockedReason?: string;
  inputBuffers: Partial<Record<ResourceId, number>>;
  outputBuffers: Partial<Record<ResourceId, number>>;
  progress: number;
}

export interface Connection {
  id: string;
  fromMachineId: string;
  fromPortId: string;
  toMachineId: string;
  toPortId: string;
  resourceId: ResourceId;
  maxRatePerSecond: number;
  transferredThisSecond?: number;
}

export interface MachineDefinition {
  type: MachineType;
  name: string;
  description: string;
  cost: number;
  color: number;
  output: string;
  ports: PortDefinition[];
}

const port = (id: string, label: string, direction: PortDirection, resource: ResourceId, maxRatePerSecond = 4, capacity = 100): PortDefinition =>
  ({ id, label, direction, resource, maxRatePerSecond, capacity });

const powerInput = () => port("power-in", "Power input", "input", "electricity", 20, 100);
const materialResources = [\n  { id: "ore", label: "Ore", resource: "iron-ore" as ResourceId },\n  { id: "fragment", label: "Fragment", resource: "iron-fragment" as ResourceId },\n  { id: "ingot", label: "Ingot", resource: "iron-ingot" as ResourceId }\n];\nconst splitterPorts = (): PortDefinition[] => materialResources.flatMap(item => [\n  port(`${item.id}-in`, `${item.label} input`, "input", item.resource, 18),\n  port(`${item.id}-out-1`, `${item.label} output 1`, "output", item.resource, 6),\n  port(`${item.id}-out-2`, `${item.label} output 2`, "output", item.resource, 6),\n  port(`${item.id}-out-3`, `${item.label} output 3`, "output", item.resource, 6)\n]);\nconst mergerPorts = (): PortDefinition[] => materialResources.flatMap(item => [\n  port(`${item.id}-in-1`, `${item.label} input 1`, "input", item.resource, 6),\n  port(`${item.id}-in-2`, `${item.label} input 2`, "input", item.resource, 6),\n  port(`${item.id}-in-3`, `${item.label} input 3`, "input", item.resource, 6),\n  port(`${item.id}-out`, `${item.label} output`, "output", item.resource, 18)\n]);\n\nconst conveyorPorts = (): PortDefinition[] => ([
  port("ore-in", "Ore input", "input", "iron-ore", 6), port("ore-out", "Ore output", "output", "iron-ore", 6),
  port("fragment-in", "Fragment input", "input", "iron-fragment", 6), port("fragment-out", "Fragment output", "output", "iron-fragment", 6),
  port("ingot-in", "Ingot input", "input", "iron-ingot", 6), port("ingot-out", "Ingot output", "output", "iron-ingot", 6)
]);

export const MACHINE_CATALOG: MachineDefinition[] = [
  { type: "extractor", name: "Extractor", description: "Extracts iron ore. Requires 0.5 power units/s.", cost: 100, color: 0x3b82f6, output: "Iron ore", ports: [powerInput(), port("ore-out", "Ore output", "output", "iron-ore", 4)] },
  { type: "crusher", name: "Crusher", description: "Converts iron ore into fragments. Requires 1 power unit/s.", cost: 180, color: 0x8b9bb4, output: "Iron fragments", ports: [powerInput(), port("ore-in", "Ore input", "input", "iron-ore"), port("fragment-out", "Fragment output", "output", "iron-fragment")] },
  { type: "smelter", name: "Smelter", description: "Smelts fragments into iron ingots. Requires 1.5 power units/s.", cost: 350, color: 0xf59e0b, output: "Iron ingots", ports: [powerInput(), port("fragment-in", "Fragment input", "input", "iron-fragment"), port("ingot-out", "Ingot output", "output", "iron-ingot")] },
  { type: "market", name: "Market", description: "Sells incoming iron ingots.", cost: 250, color: 0x22c55e, output: "Credits", ports: [port("ingot-in", "Ingot input", "input", "iron-ingot")] },
  { type: "storage", name: "Storage", description: "Buffers ore, fragments and ingots. 500 units per resource.", cost: 150, color: 0x06b6d4, output: "Multi-resource storage", ports: [
    port("ore-in", "Ore input", "input", "iron-ore", 8, 500), port("ore-out", "Ore output", "output", "iron-ore", 8, 500),
    port("fragment-in", "Fragment input", "input", "iron-fragment", 8, 500), port("fragment-out", "Fragment output", "output", "iron-fragment", 8, 500),
    port("ingot-in", "Ingot input", "input", "iron-ingot", 8, 500), port("ingot-out", "Ingot output", "output", "iron-ingot", 8, 500)
  ] },
  { type: "generator", name: "Generator", description: "Generates 20 power units per second.", cost: 150, color: 0xa78bfa, output: "Electricity", ports: [port("power-out", "Power output", "output", "electricity", 20, 200)] },
  { type: "battery", name: "Battery", description: "Stores up to 500 electricity units. Charges and discharges at 10 units/s.", cost: 300, color: 0xeab308, output: "Stored electricity", ports: [port("charge-in", "Charge input", "input", "electricity", 10, 500), port("power-out", "Power output", "output", "electricity", 10, 500)] },
  { type: "conveyor", name: "Conveyor", description: "Moves ore, fragments or ingots between machines at up to 6 units/s.", cost: 80, color: 0x64748b, output: "Material transport", ports: conveyorPorts() },\n  { type: "splitter", name: "Splitter", description: "Distributes each material across up to three output lanes with fair round-robin routing.", cost: 120, color: 0x0ea5e9, output: "Material distribution", ports: splitterPorts() },\n  { type: "merger", name: "Merger", description: "Combines up to three input lanes of each material into one output.", cost: 120, color: 0xd946ef, output: "Material merging", ports: mergerPorts() }
];

export const RESOURCE_LABELS: Record<ResourceId, string> = {
  "iron-ore": "Iron ore",
  "iron-fragment": "Iron fragments",
  "iron-ingot": "Iron ingots",
  electricity: "Electricity"
};

export function getMachineDefinition(type: MachineType): MachineDefinition {
  return MACHINE_CATALOG.find(item => item.type === type)!;
}

export function createMachine(type: MachineType, id: string, x: number, y: number): Machine {
  const definition = getMachineDefinition(type);
  return {
    id, type, name: definition.name, x, y, level: 1, enabled: true,
    productionRate: type === "extractor" ? 2 : type === "smelter" ? 1 : 1,
    status: "idle", inputBuffers: {}, outputBuffers: {}, progress: 0
  };
}
