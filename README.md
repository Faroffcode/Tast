# FactoryOS

**Build. Connect. Automate. Optimize. Expand.**

FactoryOS is an offline-first industrial automation and idle tycoon game. Design interconnected production networks, transform raw materials into finished goods, manage energy and storage, research technologies, and expand a growing factory.

## Project status

**Phase 1 prototype — workspace editor in progress.** The repository now contains the React + TypeScript application foundation, a PixiJS grid workspace, draggable machine cards, a build catalogue and a machine inspector. Production simulation, node connections and local save/load are planned next; they are not implemented in this prototype yet.

## Current prototype

- Dark industrial desktop-style interface.
- PixiJS grid workspace with mouse-wheel zoom and hand-tool panning.
- Select, move and inspect machine nodes.
- Build catalogue with six starter machine types.
- Machine enable/disable, upgrade and delete controls.
- Responsive layout for narrower screens.

## Planned game systems

- Typed input/output ports and configurable connections.
- Extractor → Crusher → Smelter → Market production chain.
- Production recipes, resource buffers, throughput and energy.
- Idle economy and offline progress.
- IndexedDB local saves, backup and JSON export.
- Research, achievements and factory expansion.

## Technology

| Area | Technology |
|---|---|
| UI | React + TypeScript |
| Build | Vite + Node.js |
| Canvas rendering | PixiJS |
| Simulation | TypeScript engine |
| Background calculations | Web Worker when needed |
| Saves (planned) | IndexedDB |
| Preferences (planned) | LocalStorage |
| Offline app shell (planned) | PWA / Service Worker |

The initial game does not require a remote Node.js server, Express, PostgreSQL, cloud authentication or paid APIs.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
git clone https://github.com/Faroffcode/Tast.git
cd Tast
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Documentation

- [Complete Game Design Document and Technical Roadmap](docs/GAME_DESIGN_DOCUMENT.md)

## Development roadmap

1. **Workspace editor:** grid, camera, machine placement, selection and movement.
2. **Node connections:** typed ports, wires, validation and routing.
3. **Simulation:** deterministic production, recipes, buffers and machine states.
4. **Economy:** market sales, currency, purchases and upgrades.
5. **Persistence:** IndexedDB saves, backups and offline progression.
6. **Progression:** research, achievements, expansion and additional machines.
7. **Polish:** animations, audio, tutorial, PWA and distribution.

## Design principles

- **Simulation first:** machine behavior must be deterministic and testable independently of rendering.
- **Data-driven content:** machines, resources, recipes and upgrades are definitions, not hardcoded UI.
- **Offline by default:** gameplay and saves work without an internet connection.
- **Readable feedback:** every blocked or stopped machine explains why it cannot operate.
- **Expandable architecture:** add content without rewriting the simulation core.

See the [game design document](docs/GAME_DESIGN_DOCUMENT.md) for mechanics, architecture, data models, save strategy, balancing assumptions and the complete roadmap.
