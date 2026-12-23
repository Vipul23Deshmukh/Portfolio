/**
 * Rapier collision / query groups.
 * Packed as (membership << 16) | filter, matching Rapier's InteractionGroups.
 *   - Player collides with terrain, structures and tree trunks.
 *   - The camera-blend ray only considers terrain + structures (no trees,
 *     no player, no boundary) so the view does not snap around foliage.
 *   - The ground probe only considers terrain + structures.
 */
export const GROUP = {
  TERRAIN: 0x0001,
  STRUCTURES: 0x0002,
  TREES: 0x0004,
  PLAYER: 0x0010,
  CAMERA: 0x0020,
} as const

export const interactionGroups = (memberships: number, filter: number): number =>
  (((memberships & 0xffff) << 16) | (filter & 0xffff)) >>> 0

export const PLAYER_GROUPS = interactionGroups(
  GROUP.PLAYER,
  GROUP.TERRAIN | GROUP.STRUCTURES | GROUP.TREES,
)

export const TERRAIN_GROUPS = interactionGroups(GROUP.TERRAIN, GROUP.PLAYER | GROUP.CAMERA)
export const STRUCTURE_GROUPS = interactionGroups(GROUP.STRUCTURES, GROUP.PLAYER | GROUP.CAMERA)
export const TREE_GROUPS = interactionGroups(GROUP.TREES, GROUP.PLAYER)

export const GROUND_RAY_GROUPS = interactionGroups(GROUP.PLAYER, GROUP.TERRAIN | GROUP.STRUCTURES)
export const CAMERA_RAY_GROUPS = interactionGroups(GROUP.CAMERA, GROUP.TERRAIN | GROUP.STRUCTURES)
