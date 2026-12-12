import { getMachineDefinition, type Connection, type Machine, type PortDefinition } from "../types";

export interface ConnectionValidation {
  valid: boolean;
  reason?: string;
  resourceId?: PortDefinition["resource"];
}

export function findPort(machine: Machine, portId: string): PortDefinition | undefined {
  return getMachineDefinition(machine.type).ports.find(port => port.id === portId);
}

export function validateConnection(
  machines: Machine[],
  connections: Connection[],
  fromMachineId: string,
  fromPortId: string,
  toMachineId: string,
  toPortId: string
): ConnectionValidation {
  if (fromMachineId === toMachineId) return { valid: false, reason: "A machine cannot connect to itself." };
  const source = machines.find(machine => machine.id === fromMachineId);
  const target = machines.find(machine => machine.id === toMachineId);
  if (!source || !target) return { valid: false, reason: "Source or destination machine no longer exists." };
  const output = findPort(source, fromPortId);
  const input = findPort(target, toPortId);
  if (!output || !input) return { valid: false, reason: "Port not found." };
  if (output.direction !== "output" || input.direction !== "input") return { valid: false, reason: "Connect an output port to an input port." };
  if (output.resource !== input.resource) return { valid: false, reason: "Incompatible resources. Both ports must carry the same material." };
  if (connections.some(link => link.fromMachineId === fromMachineId && link.fromPortId === fromPortId && link.toMachineId === toMachineId && link.toPortId === toPortId)) {
    return { valid: false, reason: "These ports are already connected." };
  }
  const outputCount = connections.filter(link => link.fromMachineId === fromMachineId && link.fromPortId === fromPortId).length;
  const inputCount = connections.filter(link => link.toMachineId === toMachineId && link.toPortId === toPortId).length;
  if (outputCount >= 5 || inputCount >= 5) return { valid: false, reason: "Port connection limit reached (5 links)." };
  return { valid: true, resourceId: output.resource };
}
