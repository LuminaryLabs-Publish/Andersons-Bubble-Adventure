# Candidate migrations

Keep the Engine pin read-only. The game retains Pip, layouts, encounter timings, art, music and progression policy. Compare each candidate with current public domain APIs before extraction. The following are proposals.

| Local evidence | Candidate domain | Proof required |
|---|---|---|
| encounters.js activation, warning cycles and overlap tests | AI, Simulation, Physics | Compare existing scheduling and query APIs. Replay boundaries, contact and grace periods in two games |
| courses.js and campaign.js | Simulation, Persistence | Validate layouts, unlock ordering, corrupt saves, schema migration and atomic native writes |
| Scene effects, procedural motion and instance packing | Runtime, Animation, Rendering | Profile pooling and batches, verify transitions and motion timing across rigs |
| Per-course construction | Asset management | Measure residency and repeated transitions before adding streaming |
| Board ray, controller edges and stereo views | Spatial, Interaction, Rendering | Verify pose loss, handedness and one simulation per stereo frame on both devices |
| Android package provider and worker | Build | Compare stock targets with custom packaging. Test lifecycle, digest parity, signing and frame budgets across applications |

First isolate contracts in the game and add headless fixtures. Reuse in a second project before proposing a ProtoKit. Require comparable measurements, a compatible public API, documented ownership and rollback. Seek separate approval for Engine changes. Migrate one consumer at a time and remove duplicate adapters only after parity. No candidate is promoted by this preview.
