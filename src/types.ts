export type MachineType = "extractor" | "crusher" | "smelter" | "market" | "storage" | "generator";

export interface Machine {
  id: string;
  type: MachineType;
  name: string;
  x: number;
  y: number;
  level: number;
  enabled: boolean;
  productionRate: number;
  status: "running" | "idle" | "disabled";
}

export const MACHINE_CATALOG: { type: MachineType; name: string; description: string; cost: number; color: number; output: string }[] = [
  { type: "extractor", name: "Extractor", description: "Extracts iron ore from deposits.", cost: 100, color: 0x3b82f6, output: "Iron ore" },
  { type: "crusher", name: "Crusher", description: "Crushes ore into iron fragments.", cost: 180, color: 0x8b9bb4, output: "Iron fragments" },
  { type: "smelter", name: "Smelter", description: "Smelts fragments into iron ingots.", cost: 350, color: 0xf59e0b, output: "Iron ingots" },
  { type: "market", name: "Market", description: "Sells incoming finished products.", cost: 250, color: 0x22c55e, output: "Credits" },
  { type: "storage", name: "Storage", description: "Buffers materials between machines.", cost: 150, color: 0x06b6d4, output: "Storage capacity" },
  { type: "generator", name: "Generator", description: "Provides power for industrial machines.", cost: 300, color: 0xa78bfa, output: "Electricity" }
];