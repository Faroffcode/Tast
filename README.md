# FactoryOS

**Build. Connect. Automate. Optimize. Expand.**

FactoryOS is an offline-first industrial automation and idle tycoon game. Players design interconnected production networks, transform raw materials into finished goods, manage energy and storage, research technologies, and expand a growing factory.

## Project status

**Planning / design stage.** The repository currently contains the game design and implementation plan. The first development milestone is the interactive factory workspace and node-connection editor.

## Core experience

- A realistic, desktop-style industrial control interface.
- A large grid workspace with draggable machine nodes.
- Typed input/output ports and configurable connections.
- Production recipes, resource buffers, logistics and energy.
- An idle economy with upgrades and offline progress.
- Research, achievements and factory expansion.
- Local-only saves; no account, hosted backend or paid API required.

## Planned technology

| Area | Technology |
|---|---|
| UI | React + TypeScript |
| Build | Vite |
| Canvas rendering | PixiJS |
| Simulation | TypeScript simulation engine |
| Heavy simulation | Web Worker when needed |
| Saves | IndexedDB |
| Preferences | LocalStorage |
| Offline support | PWA / Service Worker |
| Optional desktop packaging | Electron |

Node.js is used for the development toolchain and build scripts. The initial game does not require a remote Node.js server, Express, PostgreSQL or multiplayer infrastructure.

## Documentation

- [Game Design Document and Technical Implementation Plan](docs/GAME_DESIGN_DOCUMENT.md)

## First milestone

Build a playable prototype with:
1. Dark industrial grid workspace, pan and zoom.
2. Place, select, move and delete machine nodes.
3. Drag connections from compatible output ports to input ports.
4. Extractor → Crusher → Smelter → Market production chain.
5. Resource transfer, machine status and basic production simulation.
6. Currency earned by selling finished products.
7. Machine speed upgrades and local save/load.

## Design principles

- **Simulation first:** machine behavior must be deterministic and testable independently of rendering.
- **Data-driven content:** machines, resources, recipes and upgrades are definitions, not hardcoded UI.
- **Offline by default:** gameplay and saves work without an internet connection.
- **Readable feedback:** every blocked or stopped machine explains why it cannot operate.
- **Expandable architecture:** add content without rewriting the simulation core.

See the [complete design document](docs/GAME_DESIGN_DOCUMENT.md) for mechanics, architecture, data models, save strategy, balancing assumptions and the phased roadmap.
