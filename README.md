# VIPULVERSE

An anime-inspired 3D open-world developer portfolio — **Phase 01: The Valley Awakens**, with the **Phase 02** character upgrade applied.

Dawnvale Hollow is a playable, self-contained valley built with React Three Fiber and Rapier physics: a third-person camera, physics-driven character movement, and a procedurally rendered world with a river, waterfall pool, lantern-lit path, and the first landmark, the Wayfarer's Rest. Everything is original procedural artwork generated in code; no external art, audio, or branding assets are bundled yet.

**Phase 02** replaced the Phase 01 placeholder with an original anime-inspired male adventurer / developer avatar: layered teal-and-gold jacket, cream scarf, leather satchel and field gear, swept hair, expressive face, and a fully procedural skeletal rig. Idle, Walk, Run, Jump, and a landing compression are blended with damped weights rather than switched abruptly, and the lowest boot sole is pinned to the ground every frame. No external GLB is required for the default experience.

## Quick Start

```bash
npm install
npm run dev        # local dev server
npm run build      # tsc --noEmit && vite build
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit
```

The production bundle is intentionally heavy (Rapier WASM + Three.js) and is split into `three`, `physics`, `motion`, and `vendor` chunks. A desktop browser with WebGL 2 and hardware acceleration is recommended.

## Controls

| Input                   | Action                                   |
| ----------------------- | ---------------------------------------- |
| `W A S D` / arrow keys  | Camera-relative movement                 |
| Mouse                   | Orbit camera (click **Begin Exploration** to capture the pointer; click-drag works as a fallback) |
| Mouse wheel             | Zoom camera distance (2.8 – 11.5 m)      |
| `Shift`                 | Sprint (drains stamina)                  |
| `Space`                 | Jump                                     |
| `Esc`                   | Pause (or release the captured pointer)  |

Sprinting drains stamina and regenerates it once you slow down; when stamina is exhausted you drop back to a walk until it recovers. The camera pulls in automatically when terrain or buildings would come between it and the character.

## Flow

1. **Loading** — the valley builds and its assets settle; progress is gated on the 3D scene reporting readiness.
2. **Title** — *Begin Exploration* enters the valley; *Overview* opens the temporary Phase 01 exit interface.
3. **Playing** — exploration with a minimal HUD: brand lockup, character status and stamina, control hints, and current location.
4. **Paused** — entered with `Esc`, on pointer-lock release, or when the tab is hidden. Resume returns to the valley; *View Overview* opens the exit interface.
5. **Overview** — a scrollable summary of Phase 01, the build's highlights, and the roadmap for later phases, with actions to return to the valley or the title screen.

## Project Structure

```
public/                 asset drop-in folders (see public/models/README.md)
src/
  app/                  App shell, persistent GameCanvas
  components/           ErrorBoundary, ui/ (BrandMark, LoadingScreen, StartOverlay, Hud, PauseOverlay)
  data/                 World constants, asset slots, profile/roadmap copy
  pages/                OverviewPage (temporary exit interface)
  store/                Zustand UI store + per-frame camera/player runtimes
  three/
    avatar/             ProceduralAvatar, GltfAvatar (drop-in GLB), Avatar
    camera/             ThirdPersonCamera (follow, collision, sprint FOV)
    controls/           PlayerController (Rapier capsule), useKeyboard, useCameraLook
    environment/        terrain, river, waterfall, sky, clouds, vegetation, building, props, particles
    lighting/           Lighting rig (sun, hemisphere, ambient, shadows)
    physics/            TerrainCollider (trimesh), WorldColliders, collision groups
  worlds/               ValleyWorld composition, SceneReady gate
  styles/               Tailwind v4 theme tokens + reusable component classes
```

### Architecture notes

- **Overlays never unmount the canvas.** `GameCanvas` stays mounted for the whole session; overlays are stacked above it by `phase`.
- **High-frequency state lives outside React.** Camera yaw/pitch/distance and player position/velocity are shared through mutable runtime objects (`cameraRuntime`, `playerRuntime`) read in `useFrame`. Zustand only stores reactive UI state (phase, loading progress, pointer lock, character state, stamina).
- **Physics-first character.** The player is a rotation-locked Rapier capsule moved by a camera-relative velocity blend, with gravity, coyote time, jump buffering, and terrain snapping. Collision groups keep the camera ray on terrain and structures only.
- **Avatar presentation.** `PlayerController` owns movement physics, facing yaw, and the `CharacterState` ref (`idle` / `walk` / `run` / `jump`); the avatar is a purely visual child of the capsule. `ProceduralAvatar` blends continuous weights (`move`, `run`, `air`, and a jump→ground landing pulse) and drives a hand-built FK rig from `useFrame`. Ankle counter-rotation keeps stance boots level, a pitch-aware sole calculation feeds the lowest point back into hip height so grounded feet touch `y = 0` without floating or sinking, and coat tails, scarf, satchel, charm, and breathing follow speed/wind. `GltfAvatar` is an optional original-asset drop-in with normalized clip lookup, cross-fades, and missing-clip tolerance.
- **One source of truth for terrain.** The visual terrain mesh and the Rapier trimesh collider are generated from the same height function (`terrainMath.ts`).
- **Performance.** Repeated vegetation uses instancing (trees, grass tufts, flowers, path stones); particles are pooled sprites; the avatar is low-poly primitive geometry sharing one small material palette; there is no post-processing pipeline yet.

## Replacing Assets

Asset slots are declared in `src/data/assets.ts` and documented in `public/models/README.md`.

- **Avatar (external GLB):** **no GLB is bundled in Phase 02** — `AVATAR_MODEL_PATH` is `null`, so the procedural adventurer is active and is also the permanent loading/error fallback. To drop in an original or explicitly licensed rigged GLB, place it at `public/models/avatar.glb` and set `AVATAR_MODEL_PATH = '/models/avatar.glb'`. `GltfAvatar` uses `useGLTF`/`useAnimations` with the clip keys in `AVATAR_CLIP_NAMES` (`Idle`, `Walk`, `Run`, `Jump`; case and separators normalized, substring matching allowed). It cross-fades between clips, plays `Jump` as a one-shot and the rest as loops, and tolerates missing clips (keeps a looping clip, or falls back to `Idle`/first clip) and missing/errored files (`ErrorBoundary` + `Suspense` fall back to the procedural avatar). Required GLB properties are listed in `public/models/README.md` (Y-up, facing +Z, feet at origin, ~1.8 m, original/licensed).
- **Textures / images / audio:** drop files into the matching `public/` folder and wire them in when needed. No external asset paths are referenced today.

## Phase 02 Limitations

- **No external rigged avatar asset is bundled yet.** The active character is an original, code-built procedural rig rather than a sculpted/textured skinned GLB. A production-quality original/ licensed GLB (spec in `public/models/README.md`) is still required to replace it; the procedural avatar remains as the fallback.
- The procedural rig supports Idle, Walk, Run, Jump, and a landing compression; it does not yet have full-body inverse kinematics, facial blendshapes, or a large clip library.
- No audio, touch controls, gamepad support, or save system yet.
- The **Overview** page is a temporary exit interface; the full portfolio experience arrives in later phases.
- The world is a single bounded valley (62 m play radius) with one functional landmark.

## Roadmap

- **Phase 01 — The Valley Awakens** *(complete)*: playable open-world slice, traversal, and first landmark.
- **Phase 02 — Character Identity** *(applied)*: original anime-inspired procedural adventurer, smoothed Idle/Walk/Run/Jump/Landing animation, grounded feet, and hardened GLB drop-in path.
- **Phase 07 — Recruiter Experience**: polished landing screen introducing Vipul Deshmukh (Java Backend / Full Stack Developer), direct section navigation (About, Experience, Projects, Skills, Education, Contact), professional profile panel with experience and project summaries, and prominent Resume / Contact actions that render only when verified files and links exist. The 3D world, avatar, buildings, and destination panels remain fully intact.
- Later phases add deeper interactions and final original production assets (including the rigged avatar GLB).
