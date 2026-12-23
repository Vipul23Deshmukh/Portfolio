# VIPULVERSE — Asset Slots

This folder is reserved for original / licensed GLB assets. **No external model is bundled in Phase 02**: the active avatar and the world are original procedural artwork generated in code.

## Avatar slot (future drop-in)

Place an original (or explicitly licensed) rigged humanoid GLB at:

```
public/models/avatar.glb
```

Then register it in `src/data/assets.ts`:

```ts
export const AVATAR_MODEL_PATH: string | null = '/models/avatar.glb'
```

### Expected GLB specification

| Property        | Requirement                                                       |
| --------------- | ----------------------------------------------------------------- |
| Units / height  | Meters, about **1.8 m** tall                                      |
| Axes            | **Y-up**, facing **+Z**                                            |
| Origin          | Between the feet, with the soles at **y = 0**                     |
| Rig             | Humanoid skeleton with skinned meshes                             |
| Clips           | `Idle`, `Walk`, `Run`, `Jump` (case / separators are normalized)  |
| Triangle budget | ~35k triangles or fewer                                           |
| Textures        | 2K maximum, PBR metal/rough workflow                              |
| License         | Original work or explicitly licensed for VIPULVERSE — no third-party or ripped game characters |

`Jump` plays as a one-shot; the other clips loop. Clip names are matched by
normalized exact name first, then by substring (for example `Armature|Idle_01`
matches `idle`), so common Blender/Mixamo-style naming works.

### Fallback behavior

- `AVATAR_MODEL_PATH` is `null` in Phase 02, so the built-in procedural
  adventurer in `src/three/avatar/ProceduralAvatar.tsx` is used directly.
- When a GLB is registered, it loads through `src/three/avatar/GltfAvatar.tsx`.
  If the file is missing, fails to load, or errors while rendering, the
  `ErrorBoundary` / `Suspense` wrapper in `src/three/avatar/Avatar.tsx` falls
  back to the procedural avatar.
- Missing individual clips are tolerated: a looping clip keeps playing, or the
  loader chooses `Idle` / the first available clip. If a GLB exposes no
  animations at all, the static model can still load.

The procedural avatar is kept as the permanent fallback even after a final GLB
is wired in.
