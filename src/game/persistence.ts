import type { Connection, Machine, ResourceId } from "../types";
import type { SimulationState } from "./simulation";

const DB_NAME = "factoryos-local";
const STORE_NAME = "saves";
const SAVE_KEY = "factory-main";
const SAVE_VERSION = 1;
const MAX_OFFLINE_SECONDS = 8 * 60 * 60;

export interface SaveEnvelope {
  version: number;
  savedAt: number;
  state: SimulationState;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local save database."));
  });
}

export async function loadSave(): Promise<SaveEnvelope | null> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(SAVE_KEY);
      request.onsuccess = () => resolve((request.result as SaveEnvelope | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read local save."));
    });
  } finally {
    db.close();
  }
}

export async function writeSave(state: SimulationState): Promise<void> {
  const db = await openDatabase();
  const envelope: SaveEnvelope = {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    state: {
      ...state,
      machines: state.machines.map(machine => ({
        ...machine,
        inputBuffers: { ...machine.inputBuffers },
        outputBuffers: { ...machine.outputBuffers }
      })),
      connections: state.connections.map(connection => ({ ...connection })),
      totalProduced: { ...state.totalProduced }
    }
  };
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(envelope, SAVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save factory."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Factory save was aborted."));
    });
  } finally {
    db.close();
  }
}

export function applyOfflineProgress(save: SaveEnvelope, now = Date.now()): { state: SimulationState; elapsedSeconds: number; capped: boolean } {
  if (save.version !== SAVE_VERSION) throw new Error("This save was created by an unsupported FactoryOS version.");
  const elapsed = Math.max(0, (now - save.savedAt) / 1000);
  const elapsedSeconds = Math.min(elapsed, MAX_OFFLINE_SECONDS);
  const state = { ...save.state };
  // One elapsed-time step keeps catch-up bounded. Machine buffers and links still enforce
  // their normal capacities/rates, while the market processes any ingots delivered.
  if (elapsedSeconds > 0) {
    const machines: Machine[] = state.machines.map(machine => ({
      ...machine,
      inputBuffers: { ...machine.inputBuffers },
      outputBuffers: { ...machine.outputBuffers }
    }));
    const totals: Partial<Record<ResourceId, number>> = { ...state.totalProduced };
    state.machines = machines;
    state.connections = state.connections.map((connection: Connection) => ({ ...connection }));
    state.totalProduced = totals;
    const { tickSimulation } = offlineSimulation;
    return { state: tickSimulation(state, elapsedSeconds), elapsedSeconds, capped: elapsed > MAX_OFFLINE_SECONDS };
  }
  return { state, elapsedSeconds, capped: false };
}

// Lazy indirection avoids a runtime import cycle in the save module.
import { tickSimulation } from "./simulation";
const offlineSimulation = { tickSimulation };

export async function clearSave(): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(SAVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not clear local save."));
    });
  } finally {
    db.close();
  }
}
