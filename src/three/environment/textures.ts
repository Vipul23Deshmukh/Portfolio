import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { mulberry32 } from './terrainMath'

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) => void

const canvasCache = new Map<string, HTMLCanvasElement>()

function createCanvas(w: number, h: number, key: string, painter: Painter): HTMLCanvasElement {
  const cached = canvasCache.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const seed = Array.from(key).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7)
    painter(ctx, w, h, mulberry32(seed))
  }
  canvasCache.set(key, canvas)
  return canvas
}

function toTexture(canvas: HTMLCanvasElement, rx: number, ry: number, clamp = false): CanvasTexture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = clamp ? 1001 : RepeatWrapping // 1001 = ClampToEdgeWrapping
  texture.repeat.set(rx, ry)
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number, count: number, alpha: number, light = true) {
  for (let i = 0; i < count; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 0.5 + rng() * 2.2
    ctx.fillStyle = light ? `rgba(255,255,255,${alpha * rng()})` : `rgba(0,0,0,${alpha * rng()})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

/* ------------------------------------------------------------------ */
/* Stone masonry                                                       */
/* ------------------------------------------------------------------ */

function paintStone(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#6f6c63'
  ctx.fillRect(0, 0, w, h)
  const rows = 6
  const rowH = h / rows
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 34
    for (let x = -offset; x < w; x += 68) {
      const shade = 122 + Math.floor(rng() * 34)
      ctx.fillStyle = `rgb(${shade + 6},${shade + 4},${shade - 4})`
      ctx.fillRect(x + 3, r * rowH + 3, 62, rowH - 6)
      ctx.fillStyle = 'rgba(255,255,255,0.10)'
      ctx.fillRect(x + 3, r * rowH + 3, 62, 3)
      ctx.fillStyle = 'rgba(0,0,0,0.16)'
      ctx.fillRect(x + 3, r * rowH + rowH - 6, 62, 3)
    }
  }
  speckle(ctx, w, h, rng, 260, 0.12, false)
  speckle(ctx, w, h, rng, 140, 0.08, true)
}

/* ------------------------------------------------------------------ */
/* Warm plaster                                                        */
/* ------------------------------------------------------------------ */

function paintPlaster(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#efe2c6')
  grad.addColorStop(0.6, '#e2d2b2')
  grad.addColorStop(1, '#c9b592')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 26; i++) {
    const x = rng() * w
    const y = rng() * h
    const rad = 16 + rng() * 46
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const dark = rng() > 0.5
    g.addColorStop(0, dark ? 'rgba(120,95,60,0.10)' : 'rgba(255,248,230,0.14)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  speckle(ctx, w, h, rng, 180, 0.05, false)
}

/* ------------------------------------------------------------------ */
/* Teal roof shingles                                                  */
/* ------------------------------------------------------------------ */

function paintRoof(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#24515f'
  ctx.fillRect(0, 0, w, h)
  const colW = 32
  const rowH = 30
  for (let row = 0; row < h / rowH + 1; row++) {
    const offset = (row % 2) * (colW / 2)
    for (let x = -offset; x < w + colW; x += colW) {
      const shade = rng()
      ctx.fillStyle = `rgb(${34 + Math.floor(shade * 22)},${88 + Math.floor(shade * 26)},${104 + Math.floor(shade * 24)})`
      ctx.beginPath()
      ctx.moveTo(x + 1, row * rowH)
      ctx.lineTo(x + colW - 1, row * rowH)
      ctx.lineTo(x + colW - 1, row * rowH + rowH * 0.55)
      ctx.quadraticCurveTo(x + colW / 2, row * rowH + rowH * 1.1, x + 1, row * rowH + rowH * 0.55)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(8,22,30,0.55)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = 'rgba(160,225,230,0.12)'
      ctx.fillRect(x + 4, row * rowH + 3, colW - 12, 3)
    }
  }
}

/* ------------------------------------------------------------------ */
/* Timber planks                                                       */
/* ------------------------------------------------------------------ */

function paintWood(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#4b3221'
  ctx.fillRect(0, 0, w, h)
  const plank = 42
  for (let x = 0; x < w; x += plank) {
    const shade = rng() * 18
    ctx.fillStyle = `rgb(${75 + shade},${50 + shade * 0.7},${32 + shade * 0.5})`
    ctx.fillRect(x + 2, 0, plank - 4, h)
    ctx.fillStyle = 'rgba(10,6,3,0.55)'
    ctx.fillRect(x, 0, 2, h)
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = `rgba(${30 + rng() * 20},${18 + rng() * 12},${8 + rng() * 8},0.35)`
      ctx.lineWidth = 1 + rng() * 1.5
      ctx.beginPath()
      const gx = x + 6 + rng() * (plank - 12)
      ctx.moveTo(gx, 0)
      ctx.bezierCurveTo(gx + 8, h * 0.3, gx - 8, h * 0.7, gx + 4, h)
      ctx.stroke()
    }
  }
  speckle(ctx, w, h, rng, 90, 0.08, true)
}

/* ------------------------------------------------------------------ */
/* Dirt path / cobble                                                  */
/* ------------------------------------------------------------------ */

function paintDirt(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#a58b62'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 70; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 6 + rng() * 26
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    const shade = rng()
    g.addColorStop(0, shade > 0.5 ? 'rgba(196,170,124,0.30)' : 'rgba(92,72,46,0.25)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  for (let i = 0; i < 240; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 1 + rng() * 3.2
    ctx.fillStyle = `rgba(${150 + rng() * 50},${138 + rng() * 40},${116 + rng() * 34},0.55)`
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.7, rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
}

/* ------------------------------------------------------------------ */
/* Grayscale terrain detail (multiplies vertex colours)                */
/* ------------------------------------------------------------------ */

function paintTerrainDetail(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#efefef'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 2400; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 0.6 + rng() * 2.4
    const v = 184 + Math.floor(rng() * 70)
    ctx.fillStyle = `rgba(${v},${v},${v},${0.18 + rng() * 0.35})`
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * (0.5 + rng()), rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 18 + rng() * 40
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(160,165,140,0.22)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/* ------------------------------------------------------------------ */
/* Cloud + glow sprites                                                */
/* ------------------------------------------------------------------ */

function paintCloud(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.clearRect(0, 0, w, h)
  // Soft warm underside first
  for (let i = 0; i < 9; i++) {
    const x = w * (0.2 + rng() * 0.6)
    const y = h * (0.6 + rng() * 0.14)
    const r = h * (0.18 + rng() * 0.14)
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(150,178,205,0.35)')
    g.addColorStop(1, 'rgba(150,178,205,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Fluffy white billows
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    const x = w * (0.1 + t * 0.8) + (rng() - 0.5) * w * 0.1
    const arch = Math.sin(t * Math.PI)
    const y = h * (0.58 - arch * (0.16 + rng() * 0.2))
    const r = h * (0.1 + rng() * 0.16) * (0.6 + arch * 0.6)
    const g = ctx.createRadialGradient(x, y - r * 0.15, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,0.9)')
    g.addColorStop(0.55, 'rgba(250,252,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function paintGlow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,240,205,0.65)')
  g.addColorStop(0.55, 'rgba(255,220,160,0.22)')
  g.addColorStop(1, 'rgba(255,210,140,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/* ------------------------------------------------------------------ */
/* Banner + signboard (original VIPULVERSE heraldry)                   */
/* ------------------------------------------------------------------ */

function paintBanner(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#1d4a58')
  grad.addColorStop(1, '#12303c')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  // swallow-tail bottom
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(w / 2, h - 46)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  // gold border
  ctx.strokeStyle = '#d9b56a'
  ctx.lineWidth = 10
  ctx.strokeRect(14, 14, w - 28, h - 100)
  // sigil: diamond + V
  ctx.save()
  ctx.translate(w / 2, h * 0.38)
  ctx.rotate(Math.PI / 4)
  ctx.strokeStyle = '#e8c87e'
  ctx.lineWidth = 7
  ctx.strokeRect(-42, -42, 84, 84)
  ctx.fillStyle = 'rgba(232,200,126,0.16)'
  ctx.fillRect(-42, -42, 84, 84)
  ctx.restore()
  ctx.fillStyle = '#f1d99c'
  ctx.font = `700 ${Math.round(w * 0.42)}px Georgia, 'Times New Roman', serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('V', w / 2, h * 0.39)
  ctx.font = `600 ${Math.round(w * 0.1)}px Georgia, serif`
  ctx.fillStyle = '#d9b56a'
  ctx.fillText('VIPULVERSE', w / 2, h * 0.66)
  // decorative dots
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(w / 2 + (i - 1) * 22, h * 0.74, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

function paintSign(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  ctx.fillStyle = '#3a2818'
  ctx.fillRect(0, 0, w, h)
  // plank background
  for (let i = 0; i < 3; i++) {
    const y = 8 + i * ((h - 16) / 3)
    ctx.fillStyle = i % 2 === 0 ? '#5c4028' : '#523822'
    ctx.fillRect(10, y, w - 20, (h - 16) / 3 - 5)
  }
  // grain
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(30,18,8,${0.12 + rng() * 0.18})`
    ctx.lineWidth = 1 + rng() * 1.5
    const y = 10 + rng() * (h - 20)
    ctx.beginPath()
    ctx.moveTo(14, y)
    ctx.bezierCurveTo(w * 0.3, y + (rng() - 0.5) * 10, w * 0.7, y + (rng() - 0.5) * 10, w - 14, y)
    ctx.stroke()
  }
  // border
  ctx.strokeStyle = '#c9a35c'
  ctx.lineWidth = 6
  ctx.strokeRect(14, 14, w - 28, h - 28)
  ctx.fillStyle = '#f3dfb2'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(h * 0.19)}px Georgia, 'Times New Roman', serif`
  ctx.fillText("WAYFARER'S REST", w / 2, h * 0.42)
  ctx.fillStyle = '#d2ae6b'
  ctx.font = `600 ${Math.round(h * 0.095)}px Georgia, serif`
  ctx.fillText('V I P U L V E R S E', w / 2, h * 0.68)
}

/* ------------------------------------------------------------------ */
/* Public factories                                                    */
/* ------------------------------------------------------------------ */

const STONE = createCanvas(256, 256, 'stone', paintStone)
const PLASTER = createCanvas(256, 256, 'plaster', paintPlaster)
const ROOF = createCanvas(256, 256, 'roof', paintRoof)
const WOOD = createCanvas(256, 256, 'wood', paintWood)
const DIRT = createCanvas(256, 256, 'dirt', paintDirt)
const DETAIL = createCanvas(256, 256, 'detail', paintTerrainDetail)
const CLOUD = createCanvas(256, 160, 'cloud', paintCloud)
const GLOW = createCanvas(128, 128, 'glow', paintGlow)
const BANNER = createCanvas(200, 400, 'banner', paintBanner)
const SIGN = createCanvas(512, 256, 'sign', paintSign)

export const stoneTexture = (rx = 1, ry = 1): Texture => toTexture(STONE, rx, ry)
export const plasterTexture = (rx = 1, ry = 1): Texture => toTexture(PLASTER, rx, ry)
export const roofTexture = (rx = 1, ry = 1): Texture => toTexture(ROOF, rx, ry)
export const woodTexture = (rx = 1, ry = 1): Texture => toTexture(WOOD, rx, ry)
export const dirtTexture = (rx = 1, ry = 1): Texture => toTexture(DIRT, rx, ry)
export const terrainDetailTexture = (rx = 1, ry = 1): Texture => toTexture(DETAIL, rx, ry)
export const cloudTexture = (): Texture => toTexture(CLOUD, 1, 1, true)
export const glowTexture = (): Texture => toTexture(GLOW, 1, 1, true)
export const bannerTexture = (): Texture => toTexture(BANNER, 1, 1, true)
export const signTexture = (): Texture => toTexture(SIGN, 1, 1, true)
