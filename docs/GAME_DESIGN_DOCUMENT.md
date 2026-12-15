# FactoryOS — Game Design Document & Technical Plan

**Tagline:** Build. Connect. Automate. Optimize. Expand.  
**Genre:** Industrial automation + incremental / idle tycoon  
**Mode:** Single-player, offline-first  
**Initial platform:** Desktop browser; responsive touch support is a later milestone  
**Visual direction:** Realistic industrial computer desktop / SCADA-inspired control software  
**Project status:** Phase 4 prototype implemented; research, batteries and advanced progression remain in development

---

## 1. High concept

FactoryOS is an industrial automation simulation in which the player builds a factory as a network of connected machine nodes. Machines extract, process, store, transform and sell resources. The player designs production chains, balances throughput, manages electricity and storage, researches technology and reinvests revenue to expand the factory.

The experience should feel like operating professional industrial control software rather than controlling a character in a conventional game. The factory is the game board: its layout, connections, bottlenecks and production performance are the central puzzles.

### Design pillars

1. **Build a system:** place machines and connect typed ports to create production networks.
2. **Understand the flow:** show where every resource comes from, where it goes and why a machine is blocked.
3. **Optimize and scale:** improve throughput, storage, power efficiency and logistics.
4. **Reward long-term growth:** upgrades, research, achievements and offline production provide incremental progression.
5. **Offline by design:** all core gameplay and saves work locally without accounts, hosted APIs or a network connection.

## 2. Player fantasy and core loop

The player begins with limited capital and a small workshop. They build a basic extraction-to-sales line, earn money, reinvest in faster machines and unlock increasingly complex manufacturing.

**Core loop**

1. Earn or receive starting capital.
2. Purchase and place machines on the factory grid.
3. Connect compatible output and input ports.
4. Start the simulation and observe production.
5. Resolve bottlenecks, full storage, missing inputs or power shortages.
6. Sell finished goods and collect revenue.
7. Upgrade machines, unlock research and expand the workspace.
8. Leave the game; the factory progresses within offline simulation rules.
9. Return, review the production report and optimize again.

The game should be satisfying both during active optimization and during shorter check-ins to collect earnings and purchase upgrades.

## 3. Scope and platform

### Initial product target

- Single-player only.
- Desktop-first web application.
- Responsive layout and touch-friendly interactions after core desktop controls are stable.
- No remote backend, user accounts, cloud saves, multiplayer or paid APIs in the initial release.
- Optional PWA installation for offline use.
- Optional Electron packaging can be evaluated after the browser build is stable.

### Non-goals for the first release

- 3D walkable factory.
- Multiplayer or shared factories.
- Real-money economy or monetization.
- Online leaderboards.
- Complex physics simulation or realistic fluid dynamics.
- Huge content catalogue before the core production loop is proven.

## 4. Visual direction and interface

### Art direction

Use a realistic industrial software aesthetic:

- Deep navy / charcoal workspace with a subtle engineering grid.
- Slate panels, restrained blue highlights and green operational indicators.
- Amber for warnings, orange for selected tools and red for faults.
- Compact technical typography and clear numeric readouts.
- Machine cards that resemble industrial equipment control modules.
- Animated connection pulses to represent resource movement.
- Small status lamps, throughput meters and storage bars.
- Avoid excessive gradients, cartoon styling and decorative clutter.

### Main screen layout

1. **Top status bar:** money, income per second, power balance, simulation speed and system status.
2. **Main workspace:** pannable and zoomable grid containing machines and connections.
3. **Tool rail:** select, place, connect, move, delete, multi-select and undo/redo.
4. **Machine inspector:** selected machine details, ports, recipe, inputs, outputs, power and upgrades.
5. **Build catalogue:** unlocked machines grouped by extraction, processing, logistics, power and sales.
6. **Navigation:** overview, research, statistics, achievements, settings and help.
7. **Notifications:** concise explanations for blocked machines, completed research and milestones.

### Workspace interactions

- Pan by middle mouse drag or space + drag.
- Zoom around the pointer.
- Select a machine with click; multi-select with modifier or selection rectangle.
- Drag a machine to move it; grid snapping can be toggled.
- Start a connection by dragging from an output port to a compatible input port.
- Show a preview wire and compatibility feedback while connecting.
- Click a wire to inspect or delete it.
- Escape cancels the current placement or connection operation.
- Undo and redo must cover editor actions.
- Provide keyboard shortcuts and visible tooltips.

## 5. Node and machine system

A machine is a simulation entity with a visual representation. Rendering components must not own production logic.

### Common machine properties

- Unique ID and machine type.
- Name and world position.
- Level and enabled / disabled state.
- Input and output port definitions.
- Internal input and output buffers.
- Recipe or production behavior.
- Base processing rate and progress.
- Energy demand and operational efficiency.
- Storage capacity and connection throughput.
- Current status and human-readable blocked reason.

### Initial machine catalogue

The first prototype should use four machines. The first playable milestone can then expand to ten.

| Machine | Main function | Example behavior |
|---|---|---|
| Extractor | Generates raw material | Produces iron ore |
| Crusher | Processes ore | Converts ore to iron fragments |
| Smelter | Refines fragments | Converts fragments to iron ingots |
| Market | Sells finished goods | Consumes accepted goods and pays money |
| Storage | Holds resources | Buffers resources between machines |
| Generator | Produces electricity | Supplies a power network |
| Battery | Stores electricity | Buffers surplus power |
| Splitter | Routes output | Distributes a resource between destinations |
| Conveyor Hub | Logistics junction | Routes compatible resource flows |
| Assembler | Combines ingredients | Makes industrial components |

### Later machine families

- Oil extractor, refinery and chemical plant.
- Copper processor and circuit manufacturer.
- Research laboratory.
- Robotics factory.
- Advanced material processor.
- High-capacity logistics hub.
- Advanced power plant and energy storage.

### Machine states

Every machine should expose a clear state:

- **Running:** producing normally.
- **Idle:** enabled but no work is currently available.
- **Waiting for input:** required ingredient is missing.
- **Output blocked:** output buffer or destination is full.
- **No power:** required energy is unavailable.
- **Disabled:** manually paused.
- **Fault:** invalid configuration or unrecoverable simulation issue.

A blocked machine must display a specific explanation rather than only a red icon.

## 6. Ports, connections and resource routing

### Port model

Ports are typed. Each port defines:

- Port ID and direction (input or output).
- Accepted resource type(s).
- Maximum transfer rate.
- Buffer capacity.
- Optional connection count limit.

A connection is directed from one machine's output port to another machine's input port. A connection must be rejected if the resource types are incompatible, the direction is wrong or the port's connection limit is reached.

### Connection behavior

- Drag output to input to create a link.
- Show a temporary wire while dragging.
- Highlight compatible targets.
- Show resource type, throughput and transfer activity on inspection.
- Support deletion and reconnection.
- Animate small packets or pulses along active wires.
- Enforce throughput and destination buffer limits.
- Do not create resources during transfer.
- Handle multiple incoming links with deterministic allocation rules.

### Routing rules

For the first implementation, use direct directed connections and simple input/output buffers. Add splitters and mergers as explicit machines rather than hidden behavior.

If several sources feed one input, define a deterministic fair allocation policy (for example round-robin by connection) and test it. If one output feeds multiple destinations, use a documented distribution policy. Never let connection iteration order create unintended resource duplication or starvation.

## 7. Resource catalogue and recipes

### Initial resources

| Resource | Category | Initial role |
|---|---|---|
| Iron ore | Raw | Extractor output |
| Iron fragments | Processed | Crusher output |
| Iron ingot | Refined | Smelter output / market good |
| Copper ore | Raw | Later extraction |
| Copper plate | Refined | Later manufacturing |
| Coal | Raw / fuel | Later energy chain |
| Electricity | Utility | Machine operation |
| Industrial component | Manufactured | Assembler output |
| Research points | Progression | Research unlocks |

The initial playable prototype only needs iron ore, iron fragments and iron ingots, plus money and electricity if power is included in that milestone.

### Example starter recipes

| Recipe | Inputs | Outputs | Base duration |
|---|---|---|---:|
| Crushing | 1 iron ore | 1 iron fragment | 0.5 s |
| Smelting | 2 iron fragments | 1 iron ingot | 1 s |
| Basic extraction | None | 2 iron ore | Per second |
| Market sale | 1 iron ingot | Money | Instant on accepted sale |

These are initial balancing assumptions. Tune them through playtesting; they are not fixed real-world industrial rates.

### Recipe data

Recipes should be data-driven. A recipe defines required inputs, outputs, processing duration, power demand and optional unlock requirements. Machine definitions reference supported recipes.

## 8. Economy and idle progression

### Currency

Use one primary currency in the first release. Players earn it by selling products and spend it on machines, upgrades, research and expansion.

Illustrative initial prices (subject to balancing):

| Product | Suggested sale price |
|---|---:|
| Iron ore | $2 |
| Iron fragments | $4 |
| Iron ingot | $10 |
| Copper plate | $12 |
| Circuit board | $35 |
| Industrial motor | $100 |

### Purchases and upgrades

Machine purchase costs should scale with the machine's complexity and progression stage.

Initial upgrade categories:

1. **Speed:** increases processing rate.
2. **Capacity:** increases internal buffers.
3. **Efficiency:** reduces energy demand per unit.
4. **Quality:** unlocks improved recipes or product value where appropriate.
5. **Automation:** unlocks routing or operational conveniences.

Use a small number of upgrade levels initially (for example five). Show the cost, current value and exact projected benefit before purchase.

### Idle production

When the application is closed, production is simulated on the next launch using the elapsed time since the last valid save.

- Initial offline cap: 8 hours.
- Offline cap upgrades can be introduced later.
- Offline simulation must honor the same material, storage, energy, connection and market constraints as active simulation.
- Do not award revenue from a machine that could not have received materials or power.
- Show a return report with elapsed time, produced resources, sales, energy use and blocked time/reasons.

For long offline intervals, use an optimized simulation strategy (event batching or mathematically aggregated intervals) rather than blindly running every real-time tick. Validate that optimized offline results match expected production within defined tolerances.

### Example return report

- Offline duration: 4 hours.
- Iron ingots produced: 850.
- Finished products sold: 125.
- Energy consumed: 450 kWh.
- Revenue: $12,450.

These figures are illustrative UI content, not a guaranteed economy outcome.

## 9. Power and utilities

Power introduces meaningful production planning without making the first prototype too complex.

- Some machines require electricity.
- Generators produce a defined power rate.
- Batteries store surplus energy and discharge during deficits.
- Machines pause or reduce throughput when insufficient power is available, according to their configuration.
- Show total generation, demand, storage and deficit in the top bar.
- Provide a power overlay that highlights powered and unpowered machines.

Power can be deferred until the first basic production chain works. Add it before advanced manufacturing progression.

## 10. Research, progression and expansion

### Progression stages

1. **Small Workshop:** extractor, crusher, smelter, storage and market.
2. **Industrial Production:** assemblers, generators, batteries and logistics.
3. **Advanced Manufacturing:** copper, chemicals, circuits, motors and refineries.
4. **Automated Industry:** advanced routing, robotics and efficiency systems.
5. **Mega Factory:** high-throughput production, advanced materials and large-scale optimization.

### Research branches

- Industrial machinery.
- Production optimization.
- Energy technology.
- Logistics and transportation.
- Advanced manufacturing.
- Automation systems.

Research points are earned through defined milestones or dedicated research production. Each research item should specify prerequisites, cost, unlocks and effects.

### Factory expansion

Begin with a bounded workspace that can be expanded through purchases. It should feel large and navigable without requiring a truly infinite world. Expansion can unlock additional build area and higher machine limits.

### Achievements and challenges

Examples:
- Build the first production line.
- Produce 1,000 iron ingots.
- Earn the first $100,000.
- Run 20 machines simultaneously.
- Maintain a target efficiency.
- Build a fully automated chain with no manual transfers.

Achievements should reward milestones, not require online services.

## 11. Simulation engine

The simulation engine is the source of truth for game state. It must be independent of React and PixiJS so it can be unit-tested without a browser canvas.

### Architecture

- One centralized fixed-step simulation loop.
- Suggested active simulation rate: 10 ticks per second (100 ms per tick).
- UI/rendering may update at display refresh rate independently.
- Simulation state changes are emitted as snapshots or compact events.
- A Web Worker can host the simulation if profiling shows main-thread work is too heavy.
- Pause and speed controls affect simulation time deterministically.

### Tick stages

Use a documented, deterministic tick pipeline:

1. Apply queued player commands (place, connect, upgrade, toggle).
2. Determine machine operational status.
3. Calculate production proposals.
4. Reserve required input resources and energy.
5. Commit consumption and production.
6. Transfer outputs through connections using deterministic routing.
7. Apply market sales and currency changes.
8. Update machine statuses, statistics and progression events.
9. Publish state changes for rendering and UI.

Use a two-phase proposal/reservation/commit approach so machine order cannot consume the same resource twice or create resources from nowhere. Ensure transfers respect port rates, connection capacity and buffer limits.

### Production formula

A basic illustrative formula:

P = B × L × E × M

Where:
- P = actual production rate.
- B = base production rate.
- L = level multiplier.
- E = efficiency factor.
- M = other applicable bonuses.

Example: 2 × 1.5 × 0.9 × 1 = 2.7 units/second.

Use consistent units (items, items/second, kW, kWh, seconds). Avoid mixing per-tick and per-second values without explicit conversion.

### Determinism and precision

- Use fixed time steps and deterministic ordering.
- Prefer integer or fixed-point resource quantities where practical to avoid floating-point drift.
- If fractional production is needed, store accumulated progress/remainders explicitly.
- Test conservation: resources consumed must equal resources produced, sold, stored or otherwise explicitly destroyed by a recipe.
- Avoid UI frame rate affecting economic output.

## 12. Data models

Illustrative TypeScript interfaces; implementation may evolve while preserving the concepts.

### Machine instance

```ts
interface Machine {
  id: string;
  type: string;
  name: string;
  position: { x: number; y: number };
  level: number;
  enabled: boolean;
  recipeId?: string;
  inputBuffers: Record<string, number>;
  outputBuffers: Record<string, number>;
  progress: number;
  efficiency: number;
  status: MachineStatus;
}

type MachineStatus =
  | "running"
  | "idle"
  | "waiting-input"
  | "output-blocked"
  | "no-power"
  | "disabled"
  | "fault";
```

### Connection

```ts
interface Connection {
  id: string;
  fromMachineId: string;
  fromPortId: string;
  toMachineId: string;
  toPortId: string;
  resourceId: string;
  maxRatePerSecond: number;
}
```

### Data-driven machine definition

```ts
interface MachineDefinition {
  type: string;
  displayName: string;
  category: string;
  purchaseCost: number;
  ports: PortDefinition[];
  supportedRecipeIds: string[];
  basePowerKw: number;
  baseCapacity: number;
}
```

### Recipe definition

```ts
interface RecipeDefinition {
  id: string;
  inputs: Record<string, number>;
  outputs: Record<string, number>;
  durationSeconds: number;
  energyKwh: number;
}
```

### Save structure

```ts
interface GameSave {
  schemaVersion: number;
  savedAt: number;
  player: {
    money: number;
    researchPoints: number;
    experience: number;
  };
  machines: Machine[];
  connections: Connection[];
  inventory: Record<string, number>;
  upgrades: Record<string, number>;
  unlockedResearch: string[];
  statistics: {
    totalEarned: number;
    totalProduced: Record<string, number>;
    playTimeSeconds: number;
  };
  settings: {
    simulationSpeed: number;
  };
}
```

Use runtime validation when loading saves. Do not trust arbitrary imported JSON.

## 13. Technical architecture and stack

### Recommended stack

| Layer | Technology | Responsibility |
|---|---|---|
| UI | React + TypeScript | Menus, HUD, panels and dialogs |
| Build | Vite | Development and production builds |
| Rendering | PixiJS | Grid, machines, wires and animation |
| Styling | CSS / Tailwind CSS | Desktop-style interface |
| Icons | Lucide | Consistent interface icons |
| Simulation | TypeScript | Production, resources, energy and economy |
| Background compute | Web Worker | Optional simulation isolation |
| Persistence | IndexedDB | Game saves and backups |
| Preferences | LocalStorage | UI and accessibility settings |
| Offline | PWA / Service Worker | Cache app shell and assets |
| Tests | Vitest | Simulation and data tests |
| Optional desktop | Electron | Desktop distribution after browser MVP |

### Why React + PixiJS

React should own the application interface and stateful panels. PixiJS should own the high-frequency canvas rendering. Do not create a React component for every machine or connection. Keep a stable bridge between the simulation state and Pixi renderer.

### Node.js role

Node.js is required for the development toolchain, package management, build scripts and tests. The initial game does **not** require a remote Node.js server. Do not add Express, PostgreSQL, Socket.IO, hosted authentication or cloud APIs to the offline MVP.

### Runtime data flow

1. User interacts with React UI or Pixi canvas.
2. Input is converted into a typed game command.
3. Simulation validates and applies the command.
4. Simulation emits state changes.
5. PixiJS renders the workspace state.
6. React updates HUD, inspector and notifications.
7. Save manager persists snapshots to IndexedDB.

## 14. Local save and offline architecture

### Persistence

- IndexedDB is the primary game-save store.
- LocalStorage stores small preferences only.
- Autosave every 30 seconds.
- Save immediately after important purchases and structural edits, with debouncing to avoid excessive writes.
- Keep at least one previous backup snapshot.
- Support multiple local save slots (initial target: three).
- Provide JSON export and import.
- Include schema version and migration functions.
- Validate imported saves and reject invalid or oversized data safely.

### Offline app shell

A service worker should cache the application shell, scripts, styles, fonts and required assets. The game must remain usable after the first successful load without network access. Avoid runtime dependencies on remote fonts, analytics, image APIs or CDNs.

### Offline progression algorithm

1. Read the last valid save timestamp.
2. Calculate elapsed wall-clock time.
3. Clamp elapsed time to the offline cap.
4. Restore the saved simulation state.
5. Advance simulation using deterministic batches or event-based aggregation.
6. Apply the same production, routing, energy and sales constraints as normal play.
7. Persist the resulting state.
8. Display a summary report.

Handle negative elapsed time (clock moved backwards), corrupt timestamps and implausibly large gaps safely. Offline progression is a convenience feature, not a tamper-proof system.

## 15. Suggested project structure

```text
factory-os/
├── public/
│   ├── assets/
│   │   ├── machines/
│   │   ├── icons/
│   │   ├── textures/
│   │   └── sounds/
│   └── manifest.json
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── routes.tsx
│   ├── components/
│   │   ├── TopBar/
│   │   ├── Sidebar/
│   │   ├── Toolbar/
│   │   ├── MachinePanel/
│   │   └── Modals/
│   ├── game/
│   │   ├── engine/
│   │   │   ├── Simulation.ts
│   │   │   ├── ResourceManager.ts
│   │   │   ├── ProductionManager.ts
│   │   │   ├── EnergyManager.ts
│   │   │   └── EconomyManager.ts
│   │   ├── canvas/
│   │   │   ├── GameCanvas.ts
│   │   │   ├── Camera.ts
│   │   │   ├── Grid.ts
│   │   │   └── Renderer.ts
│   │   ├── nodes/
│   │   │   ├── Machine.ts
│   │   │   ├── NodeRegistry.ts
│   │   │   ├── Ports.ts
│   │   │   └── Connections.ts
│   │   ├── recipes/
│   │   │   └── recipes.ts
│   │   └── data/
│   │       ├── machines.ts
│   │       ├── resources.ts
│   │       └── research.ts
│   ├── systems/
│   │   ├── SaveManager.ts
│   │   ├── OfflineProgress.ts
│   │   ├── AchievementManager.ts
│   │   └── ResearchManager.ts
│   ├── workers/
│   │   └── simulation.worker.ts
│   ├── styles/
│   │   └── global.css
│   └── main.tsx
├── tests/
│   ├── production.test.ts
│   ├── connections.test.ts
│   ├── economy.test.ts
│   └── saves.test.ts
├── package.json
└── vite.config.ts
```

## 16. Development roadmap

### Phase 1 — Desktop interface and workspace

- Initialize React, TypeScript and Vite.
- Create the industrial desktop-style layout.
- Integrate PixiJS.
- Draw an expandable-feeling grid.
- Implement camera pan and zoom.
- Add selection, placement and dragging.
- Add delete, multi-select and undo/redo foundations.

**Exit criteria:** a stable editor where the player can place, select and move machine placeholders.

### Phase 2 — Node and connection system

- Define machine and port schemas.
- Implement node registry.
- Render input/output ports.
- Implement drag-to-connect interaction.
- Validate port direction and resource compatibility.
- Add wire selection, deletion and rerouting.
- Add machine inspector and connection details.

**Exit criteria:** a valid directed network can be built and saved in memory.

### Phase 3 — Simulation engine

- Implement centralized fixed-step loop.
- Add resources, buffers and recipes.
- Implement extraction, processing and transfer.
- Add blocked states and explanations.
- Add deterministic routing and conservation tests.
- Add pause and simulation speed controls.

**Exit criteria:** extractor → crusher → smelter moves real resources correctly without duplication or loss.

### Phase 4 — Economy and idle progression

- Add market and sales.
- Add money HUD and income statistics.
- Add machine purchasing and upgrade costs.
- Add storage and capacity constraints.
- Implement local save/load.
- Implement offline progress and return report.

**Exit criteria:** a complete basic idle tycoon loop works across closing and reopening the app.

### Phase 5 — Research and progression

- Add research tree and prerequisites.
- Add additional machine definitions and recipes.
- Add achievements and challenges.
- Add factory expansion.
- Add progression balancing.

**Exit criteria:** players have clear goals beyond the starter production line.

### Phase 6 — Reliability and performance

- Add IndexedDB backups and save migrations.
- Add import/export validation.
- Add PWA service worker and offline asset caching.
- Profile large networks.
- Move simulation to a Web Worker if justified.
- Test long offline periods and edge cases.

**Exit criteria:** the game can be reloaded offline without losing valid progress and handles larger factories reliably.

### Phase 7 — Polish and distribution

- Add machine operating animations and resource pulses.
- Add sound effects with mute controls.
- Add tutorial and contextual help.
- Add statistics and production overlays.
- Improve accessibility and touch support.
- Evaluate Electron packaging.
- Prepare release builds and documentation.

**Exit criteria:** a stable, understandable first public release.

## 17. MVP acceptance checklist

The first playable prototype is complete when all of the following work:

- [ ] Dark industrial grid workspace.
- [ ] Pan and zoom.
- [ ] Place, select, move and delete machines.
- [ ] Connect compatible output and input ports.
- [ ] Reject invalid connections with clear feedback.
- [ ] Extractor produces iron ore.
- [ ] Crusher consumes ore and produces fragments.
- [ ] Smelter consumes fragments and produces ingots.
- [ ] Market consumes ingots and adds money.
- [ ] Resource buffers and throughput limits work.
- [ ] Machine inspector shows live state and production.
- [ ] Machine speed upgrade changes simulation output.
- [ ] Save and load works locally.
- [ ] Reloading the app restores the factory.
- [ ] Basic offline earnings work and respect constraints.

## 18. Initial content target

Keep the first public release achievable:

| Content | Initial target |
|---|---:|
| Machine types | 10 |
| Resource types | 12 |
| Production recipes | 15 |
| Research technologies | 10 |
| Upgrade levels | 5 per machine |
| Achievements | 15 |
| Local save slots | 3 |
| Offline cap | 8 hours |
| Game modes | 1 |

These are planning targets and may be adjusted after prototype testing.

## 19. Risks and mitigation

| Risk | Mitigation |
|---|---|
| Simulation bugs duplicate or destroy resources | Deterministic two-phase tick and conservation tests |
| Large canvas becomes slow | PixiJS, culling, batched rendering and profiling |
| Offline progress gives incorrect rewards | Reuse simulation rules and test against active simulation |
| Save data breaks after updates | Versioned schemas, migrations and backup snapshots |
| Complex UI overwhelms new players | Starter blueprint, tutorial and clear machine status |
| Production chains become unbalanced | Data-driven recipes and configurable economy values |
| Machine iteration order changes outcomes | Stable ordering and explicit allocation policies |

## 20. Recommended implementation priorities

Build in this order:

1. **Workspace and editor:** grid, camera, machine placement and selection.
2. **Connection engine:** ports, wires, compatibility and routing.
3. **Simulation core:** resources, recipes, buffers and deterministic ticks.
4. **Economy:** market, currency, purchases and upgrades.
5. **Persistence:** IndexedDB, backups and offline progress.
6. **Progression:** research, achievements, expansion and content.
7. **Polish:** animations, audio, tutorial and distribution.

Do not build dozens of machine types before the first four-machine production chain is reliable. Do not add a remote backend to an offline-first game. Keep machine definitions and recipes data-driven from the beginning.

---

## Product direction summary

FactoryOS should be a polished, offline industrial automation sandbox with an idle tycoon progression layer. The signature feature is a readable, interactive node network where every resource, connection, machine state and production bottleneck can be inspected. React provides the desktop interface, PixiJS renders the factory workspace, TypeScript owns deterministic simulation, and IndexedDB stores local progress.

**First development objective:** deliver the Phase 1 workspace, then connect the first Extractor → Crusher → Smelter → Market chain and prove the complete production loop before expanding the content.


---

## 19. Prototype implementation status

The repository's current Phase 2 prototype implements a first vertical slice of the design:

- React + TypeScript application shell and PixiJS factory workspace.
- Typed input/output ports for the starter machine chain.
- Output-to-input connection validation for direction, resource compatibility, duplicate links and a three-link port limit.
- Visible directed connection wires between machine nodes.
- A fixed 100 ms simulation tick independent of canvas rendering.
- Starter production behavior: extractor generates iron ore; crusher converts ore to fragments; smelter converts two fragments into one ingot; market sells ingots for currency.
- Per-machine input/output buffers and explicit waiting / blocked / disabled statuses.
- Vitest coverage for connection validation and end-to-end starter-chain sales.

The current implementation is intentionally a prototype, not a complete implementation of every system described in this document. In particular, connection editing/removal, storage routing polish, electricity simulation, save/load, offline catch-up, research, achievements, undo/redo and PWA packaging remain future work. Generator output is currently visual/catalogue scaffolding and does not power machines yet.

### Phase 2 interaction

1. Choose the cable/connect tool in the workspace toolbar.
2. Start at a green output port on a source machine.
3. Release on a blue input port on a destination machine.
4. Invalid resource or direction combinations are rejected with a reason in the inspector notice.
5. Start the simulation and watch buffers fill, resources move along links and the market sell completed ingots.



## 20. Phase 3 implementation status

Phase 3 adds the offline-first single-player loop:

- Factory state is stored locally in IndexedDB under a versioned save envelope.
- Autosave runs after state changes with a short debounce; no account or server is required.
- Returning to the game restores the last saved factory and advances the simulation by elapsed wall-clock time.
- Offline catch-up is capped at eight hours to keep startup bounded.
- Catch-up advances in one-second steps so the production, transport and market order remains consistent.
- Production statistics track ore extracted, fragments crushed, ingots smelted and ingots sold.
- The bottleneck monitor lists machines waiting for input, blocked on output or without power (where applicable).

The game remains playable without a network connection after its app assets have been loaded and cached by the browser. A service worker / installable PWA shell is not yet included, so first load still requires the hosted app to be reachable. Power generation and consumption are also not yet implemented as a functioning network; the generator remains a catalogue placeholder.


## 21. Phase 4 implementation status — Power and utilities

The Phase 4 prototype adds a functional electricity network to the existing production loop:

- Generator machines produce 20 electricity units per second into a bounded output buffer.
- Extractors, crushers and smelters expose dedicated electricity input ports.
- Active production machines consume electricity at configured rates: extractor 0.5/s, crusher 1/s and smelter 1.5/s.
- Electricity moves only through directed, compatible output-to-input connections; it is not globally available across the factory.
- Machines without sufficient electricity enter the `no-power` state and explain that a generator connection is required.
- The top HUD displays installed generation capacity and enabled machine demand.
- Offline catch-up uses the same powered simulation tick, so disconnected or underpowered machines do not produce while the game is closed.
- The generator price is set below the starting balance so a new factory can build its first power source.

Power is currently a direct generator-to-consumer network. Batteries, grid-wide distribution, power prioritization, voltage tiers and power overlays are future work. Generator output and machine demand are balancing assumptions and should be tuned through playtesting.

### Phase 4 acceptance checks

- [x] Generator produces electricity into its output buffer.
- [x] Electricity can be connected only to matching power input ports.
- [x] Production machines consume electricity before producing materials.
- [x] Unpowered machines stop with an explicit `no-power` status.
- [x] Power generation and consumption are tracked in simulation state.
- [x] Powered production and offline catch-up are covered by simulation tests.

## 22. Phase 5 implementation status — Storage and energy buffering

Phase 5 extends the direct power network with local energy buffering and turns the storage node into a multi-resource logistics buffer.

- Storage accepts iron ore, iron fragments and iron ingots through separate typed input/output port pairs.
- Each stored resource has a 500-unit output capacity and an 8-unit/second internal handling rate.
- Storage retains resources until downstream connections transfer them; full outputs create backpressure rather than deleting materials.
- Battery machines accept electricity at up to 10 units/second and retain up to 500 units.
- Batteries expose a separate electricity output port and can discharge at up to 10 units/second through ordinary typed connections.
- Generator output ports and destination ports support up to five links, allowing a generator to feed a battery alongside direct consumers.
- Battery and storage state use the existing machine input/output buffers, so the current versioned IndexedDB save format persists them without a schema migration.
- Offline progress uses the same simulation tick and therefore respects battery charge, discharge, storage capacity and connection throughput.

### Phase 5 acceptance checks

- [x] Storage supports ore, fragments and ingots.
- [x] Storage capacity and handling throughput are bounded.
- [x] Battery stores electricity and exposes it through a dedicated output.
- [x] Battery electricity moves only over valid directed connections.
- [x] Existing direct generator-to-machine connections remain supported.
- [x] Tests cover battery-powered production and multi-resource storage.

### Phase 5 scope boundary

This phase does not yet include animated physical conveyor belts, splitter/merger routing policies, battery charge thresholds, configurable machine priority, or a visual power-grid overlay. Those are future logistics and automation improvements; the current implementation uses the existing node-and-wire network with deterministic connection-order transfers.


## Phase 5.1 implementation — Conveyor transport

The logistics layer now includes a buildable conveyor node. A conveyor has typed input/output lanes for iron ore, fragments and ingots, buffers materials between adjacent nodes, and transports up to 6 units per second per material lane. It uses the same connection validation, capacity checks, save data and offline simulation as other machines. This is a functional logistics segment, not yet a rendered belt animation; splitter/merger routing policies and configurable priority are subsequent work.

### Conveyor acceptance checks

- [x] Conveyor exposes matching input and output ports for all current solid materials.
- [x] Conveyor moves materials without changing resource type.
- [x] Per-lane transfer is capped at 6 units per second.
- [x] Input/output buffers apply backpressure and preserve materials.
- [x] Conveyor operation is covered by deterministic simulation tests.


## Phase 5.2 implementation — Splitter and merger routing

The logistics catalogue now includes two routing nodes for iron ore, iron fragments and iron ingots:

- A splitter accepts one input lane per material and exposes three independently connectable output lanes. It rotates the first-served output each simulation tick to reduce connection-order bias when material is scarce.
- A merger accepts up to three input lanes per material and combines their contents into one output lane.
- Both nodes use bounded machine buffers, typed ports, the normal connection validator and the same deterministic simulation tick used during offline progress.
- The workspace sizes the node cards to fit their larger port counts so every input/output remains selectable.

### Phase 5.2 acceptance checks

- [x] Splitter supports three output lanes for each solid material.
- [x] Splitter rotates output service order between ticks.
- [x] Merger supports three input lanes for each solid material.
- [x] Merger combines incoming material without changing resource type.
- [x] Both routing nodes enforce port throughput and buffer capacity.
- [x] Simulation tests cover three-way splitter distribution and merger aggregation.

The current routing nodes are logical buffer-and-wire machines. Animated belt visuals, user-configurable splitter ratios, priority rules and filter-based routing remain future work.
