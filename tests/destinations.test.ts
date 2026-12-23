import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PORTFOLIO_DESTINATIONS } from '../src/data/destinations.ts'

test('portfolio destinations: six reserved areas exist with unique ids and expected categories', () => {
  assert.equal(PORTFOLIO_DESTINATIONS.length, 6)
  const ids = new Set(PORTFOLIO_DESTINATIONS.map((d) => d.id))
  assert.equal(ids.size, 6)

  const byId = new Map(PORTFOLIO_DESTINATIONS.map((d) => [d.id, d]))
  assert.equal(byId.get('engineering-city')?.area, 'Work Experience')
  assert.equal(byId.get('ai-lab')?.area, 'AI Projects')
  assert.equal(byId.get('developer-workshop')?.area, 'Skills')
  assert.equal(byId.get('learning-island')?.area, 'Education')
  assert.equal(byId.get('project-hub')?.area, 'Personal Projects')
  assert.equal(byId.get('opportunity-tower')?.area, 'Resume and Contact')
})

test('portfolio destinations: markers stay within playable valley and have interaction radii', () => {
  for (const d of PORTFOLIO_DESTINATIONS) {
    assert.ok(Math.hypot(d.x, d.z) < 62, `${d.id} should be inside play radius`)
    assert.ok(d.radius >= 3 && d.radius <= 6)
    assert.ok(d.label.length > 0)
    assert.ok(d.area.length > 0)
  }
})
