import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PORTFOLIO_ENTRIES } from '../src/data/portfolio.ts'
import { PROFILE } from '../src/data/profile.ts'

test('verified profile uses supplied identity and location', () => {
  assert.equal(PROFILE.developer.name, 'Vipul Deshmukh')
  assert.equal(PROFILE.developer.title, 'Java Backend / Full Stack Developer')
  assert.equal(PROFILE.developer.location, 'Pune, India')
})

test('engineering city contains verified experience and focus areas', () => {
  const entry = PORTFOLIO_ENTRIES['engineering-city']
  const text = entry.sections.flatMap((s) => s.items).join(' | ')
  assert.match(text, /Software Engineering Intern — Technohertz \(Aug 2026–Present\)/)
  assert.match(text, /Beekay Steel and DCM Shriram/)
  assert.match(text, /Java, Spring Boot, REST APIs, SQL/)
  assert.match(text, /Role-based access, reporting, and backend development/)
})

test('ai lab and project hub contain verified projects with technology tags and concise descriptions', () => {
  const syvi = PORTFOLIO_ENTRIES['ai-lab'].projects?.[0]
  assert.equal(syvi?.name, 'Syvi AI')
  assert.deepEqual(syvi?.tags, ['Spring Boot', 'React', 'NVIDIA API', 'MongoDB', 'JWT'])
  assert.ok(syvi && syvi.description.length > 0)

  const flight = PORTFOLIO_ENTRIES['project-hub'].projects?.[0]
  assert.equal(flight?.name, 'Flight Ticket Booking')
  assert.deepEqual(flight?.tags, ['React', 'Node.js', 'Spring Boot', 'MySQL', 'JWT/RBAC'])
  assert.ok(flight && flight.description.length > 0)
})

test('developer workshop lists all verified skills in grouped tags', () => {
  const groups = PORTFOLIO_ENTRIES['developer-workshop'].skillGroups ?? []
  const skills = groups.flatMap((g) => g.items)
  assert.deepEqual(
    [...skills].sort(),
    ['Git', 'Java', 'JavaScript', 'JWT', 'Maven', 'MongoDB', 'MySQL', 'RBAC', 'React', 'REST APIs', 'Spring Boot'].sort(),
  )
})

test('education includes verified degree, dates and first-class distinction', () => {
  const items = PORTFOLIO_ENTRIES['learning-island'].sections[0]?.items ?? []
  assert.ok(items.includes('BE Computer Science — 2021–2025, First Class with Distinction'))
  assert.ok(items.includes('PG-DAC — C-DAC Pune, Aug 2025–Feb 2026'))
})

test('opportunity tower shows no external links without verified URLs and no resume download without a file', () => {
  const entry = PORTFOLIO_ENTRIES['opportunity-tower']
  assert.deepEqual(entry.actions, [])
  const text = entry.sections.flatMap((s) => s.items).join(' | ')
  assert.match(text, /GitHub, LinkedIn, and contact details will appear here when verified links are available/)
  assert.ok(!text.includes('http'))
})
