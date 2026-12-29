# 50 Content Factories

All factories are deterministic, independently addressable generators in `src/factories/catalog.js`. Every output uses the `game-content.v1` schema with a stable seed, typed components, properties, visual recipe and compatibility receipt.

| Group | Factories |
|---|---|
| Environment | Biome, terrain, background, atmosphere, decoration |
| Platforms | Platform, moving platform, floating island, obstacle, traversal |
| Mechanics | Bubble mechanic, physics puzzle, gravity, water, destruction |
| Characters | Enemy, creature animation, NPC, boss, companion |
| Rewards | Coin, treasure, power-up, secret, reward sequence |
| Level design | Level layout, challenge sequence, checkpoint, route, difficulty |
| VFX | Particle, water effects, environmental effects, character effects, celebration |
| Audio | Music, sound effects, ambient audio, interaction feedback, dynamic audio |
| Progression | Interaction, tutorial, progression, narrative, world map |
| Polish | Camera, animation polish, visual consistency, performance, quality assurance |

## Factory contract

Each factory exposes `id`, `name`, `group`, `description`, and `generate(seed, context)`. The result includes renderable/logic component requirements, deterministic properties, visual parameters and a schema validation receipt. Factories do not write into the Engine or create runtime side effects.

## Runtime ownership

The level composer feeds route geometry, collectibles, actor archetypes, world palette and generated scenery into the existing game composition. Gameplay simulation, collision, jump, moving-platform support, checkpoint, scoring, recovery and state replay remain owned by the pinned Nexus Engine configured-scene runtime. Scene-only factory outputs remain typed content recipes until their corresponding Engine runtime components are implemented and validated; they are not represented as fully interactive merely because they have a descriptor.

## Determinism and QA

- Same factory ID, seed and context produce byte-for-byte equivalent data.
- Every composed level contains 50 valid factory outputs.
- Factory outputs declare component contracts and compatibility receipts.
- Campaign composition is deterministic for levels 1–100.
- QA gate targets: functional, gameplay, visual, progression and performance.
