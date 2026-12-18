import { width, height, distance } from './game.js'

const art = {}
const names =
  'nia nia1 nia2 pip pip1 pip2 apple gold tree maple shrub flowers cottage mill jam blades bee pumpkin fence'
export const loaded = Promise.all(
  names.split(' ').map((name) => {
    const img = new Image()
    art[name] = img
    img.src = 'art/' + name + '.webp'
    return img.decode()
  }),
)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const tau = Math.PI * 2
const { min, max, sin, cos, round } = Math

function ellipse(c, x, y, rx, ry, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  c.fill()
}
function shadow(c, x, y, r) {
  ellipse(c, x + 0.05 * r, y, r, r * 0.32, '#21492232')
  ellipse(c, x, y, r * 0.72, r * 0.23, '#163b292a')
}
function sprite(c, name, x, y, size, flip = 1, angle = 0) {
  const img = art[name]
  const w = (size * img.width) / img.height
  c.save()
  c.translate(x, y)
  c.scale(flip, 1)
  if (angle) c.rotate(angle)
  c.drawImage(img, -w / 2, -size, w, size)
  c.restore()
}
function line(c, points, color, size) {
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = color
  c.lineWidth = size
  c.beginPath()
  points.forEach((p) => c.lineTo(p.x, p.y))
  c.stroke()
}

export class GardenView {
  constructor(canvas, game) {
    this.canvas = canvas
    this.game = game
    this.fx = []
    this.resize()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    const d = min(devicePixelRatio, 2)
    const portrait = h > w * 1.17
    const columns = portrait ? height : width,
      rows = portrait ? width : height
    const top = document.querySelector('#hud').offsetHeight + 7
    const bottom = document.querySelector('#actions').offsetHeight + 6
    this.canvas.width = w * d
    this.canvas.height = h * d
    this.d = d
    const field = h - top - bottom
    this.dx = min(w / (columns + 0.52), (field / (rows + 0.8)) * 1.33)
    this.dy = min(field / (rows + 0.8), this.dx * 1.08)
    this.unit = min(this.dx, this.dy * 1.18)
    this.left = (w - (columns - 1) * this.dx) / 2
    this.top = top + (field - (rows - 1) * this.dy) / 2 + this.dy * 0.23
    this.game.orient(portrait)
    this.background = document.createElement('canvas')
    this.background.width = this.canvas.width
    this.background.height = this.canvas.height
    this.ground(w, h, columns, rows)
    this.draw()
  }
  xy(p) {
    const [a, b] = this.game.portrait ? [p.y, p.x] : [p.x, p.y]
    return { x: this.left + this.dx * a, y: this.top + this.dy * b }
  }
  target(x, y) {
    const g = this.game,
      u = this.unit
    const onSprite = (obj, halfWidth, up, down) => {
      const p = this.xy(obj)
      return Math.abs(p.x - x) < halfWidth * u && y > p.y - up * u && y < p.y + down * u
    }
    if (g.full && (onSprite(g.home, 1.45, 2.1, 1.45) || onSprite(g.home.door, 0.68, 0.9, 0.58)))
      return g.home
    const near = g.fruit.filter((a) => onSprite(a, 0.61, 0.93, 0.37))
    if (near.length) {
      const range = (a) => distance(this.xy(a), { x, y: y + u * 0.35 })
      return near.sort((a, b) => range(a) - range(b))[0]
    }
    for (const home of g.homes) if (onSprite(home, 1.33, 1.65, 1.33)) return home
    const a = round((x - this.left) / this.dx),
      b = round((y - this.top) / this.dy)
    const pos = g.portrait ? { x: b, y: a } : { x: a, y: b }
    return g.open(pos) ? pos : null
  }
  ground(w, h, cols, rows) {
    const c = this.background.getContext('2d'),
      g = this.game,
      u = this.unit
    c.scale(this.d, this.d)
    let seed = 313 + g.index
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const autumn = g.index >= 3
    const grad = c.createRadialGradient(w / 2, h * 0.43, 0, w / 2, h * 0.47, max(w, h) * 0.68)
    const palette = [
      ['#d8ed78', '#99d85a', '#54b761'],
      ['#c0ec82', '#84d459', '#399b6a'],
      ['#bdea74', '#89d263', '#459564'],
      ['#ffe480', '#bad950', '#749c3d'],
      ['#ffe887', '#c5d45f', '#a48850'],
      ['#99c477', '#5bb17e', '#31556a'],
    ][g.index]
    palette.forEach((color, i) => grad.addColorStop(i / 2, color))
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    // Grass, meadow flowers and sunlit patches
    for (let i = 0; i < 4700; i++) {
      const x = rand() * w,
        y = rand() * h
      const r = rand() * u
      if (i < 240) ellipse(c, x, y, r * 1.7, r * 0.78, i % 2 ? '#ffef6810' : '#488a3610')
      else if (i < 880) {
        const color = rand() < 0.5 ? '#fffdb457' : '#418e3963'
        line(
          c,
          [
            { x: x - u * 0.045, y: y - u * 0.045 },
            { x, y },
            { x: x + u * 0.034, y: y - u * 0.071 },
          ],
          color,
          u * 0.025,
        )
      } else ellipse(c, x, y, r * 0.042, r * 0.024, i % 3 ? '#fff8c058' : '#318d451c')
    }
    // Paths connect the doorstep of each home to the middle of the orchard.
    const center = this.xy({ x: 7, y: 4.6 })
    for (const home of g.homes) {
      const p = this.xy(home.door),
        b = this.xy(home)
      const track = [b, p, { x: p.x, y: center.y }, { x: center.x, y: center.y }]
      line(c, track, '#a37d4045', u * 1.13)
      line(c, track, g.index === 5 ? '#d9b383' : '#f4cd81', u * 1.04)
      for (let j = 1; j < track.length; j++) {
        const a = track[j - 1],
          b = track[j]
        for (let i = 0; i < (distance(a, b) / u) * 16; i++) {
          const t = rand(),
            x = a.x + (b.x - a.x) * t,
            y = a.y + (b.y - a.y) * t
          const r = rand() * 0.094 * u
          ellipse(
            c,
            x + (rand() - 0.5) * u,
            y + (rand() - 0.5) * u,
            r,
            r * 0.55,
            i % 3 ? '#fff0ad88' : '#bd874a4d',
          )
        }
      }
    }
    const pond = g.decor.filter((o) => o.group === 'pond')
    this.ripples = pond.map((tile) => this.xy(tile))
    for (const [pad, color] of [
      [0.21, '#72993f'],
      [0.13, '#ffe399'],
      [0.05, '#58deef'],
      [-0.03, '#36bddd'],
    ]) {
      for (const tile of pond) {
        const { x, y } = this.xy(tile)
        const dx = this.dx * (0.55 + pad),
          dy = this.dy * (0.55 + pad)
        c.beginPath()
        c.roundRect(x - dx, y - dy, dx * 2, dy * 2, u * 0.32)
        c.fillStyle = color
        c.fill()
      }
    }
    for (const tile of pond) {
      const { x, y } = this.xy(tile)
      for (let i = 0; i < 4; i++)
        ellipse(c, x + (rand() - 0.5) * u, y + (rand() - 0.5) * u, u * 0.097, u * 0.019, '#c1ffff88')
      if (rand() < 0.45) {
        ellipse(c, x, y, u * 0.2, u * 0.12, '#168e78')
        ellipse(c, x, y - u * 0.04, u * 0.2, u * 0.12, '#8cd546')
        sprite(c, 'flowers', x, y, u * 0.2)
      }
    }
    // Scenery outside the walking area, dense all the way to the viewport edge
    const x0 = this.left - this.dx * 0.6,
      y0 = this.top - this.dy * 0.64
    const x1 = w - x0,
      y1 = this.top + (rows - 0.43) * this.dy
    for (let y = -u; y < h + u * 2; y += u * 0.73) {
      for (let x = -u; x < w + u; x += u * 0.94) {
        if (x > x0 - u * 0.62 && x < x1 + u * 0.62 && y > y0 && y < y1 + 1.7 * u) continue
        const size = u * (1.5 + rand() * 0.93)
        const a = x + rand() * u * 0.25
        shadow(c, a, y, size * 0.48)
        sprite(c, autumn && rand() < 0.48 ? 'maple' : 'tree', a, y, size)
      }
    }
    for (let i = 0; i < cols; i += 2) {
      const x = this.left + (i + 0.48) * this.dx
      for (const y of [y0, y1 + u * 0.65]) {
        shadow(c, x, y, u)
        sprite(c, 'fence', x, y, u * 0.52)
        sprite(c, 'flowers', x - u * 0.69, y + u * 0.11, u * 0.39)
      }
    }
    for (let i = 0; i <= rows; i++) {
      const y = this.top + i * this.dy
      for (const x of [x0 - u * 0.29, x1 + u * 0.29]) {
        sprite(c, 'shrub', x, y, u * 0.82)
        if (rand() < 0.55)
          sprite(c, 'flowers', x + u * (x < w * 0.5 ? 0.3 : -0.3), y + 0.15 * u, u * 0.55)
      }
    }
    for (const tile of g.decor) {
      const { x, y } = this.xy(tile)
      if (tile.group === 'pond') continue
      if (tile.group === 'trees') {
        shadow(c, x, y, u * 0.68)
        sprite(c, autumn && rand() < 0.74 ? 'maple' : 'tree', x, y + u * 0.14, u * 1.56)
        sprite(c, 'flowers', x - u * 0.37, y + u * 0.2, u * 0.32)
      } else {
        shadow(c, x, y + u * 0.18, u * 0.51)
        sprite(c, tile.group === 'hedges' ? 'shrub' : 'pumpkin', x, y + u * 0.22, u * 0.75)
      }
    }
    for (const home of g.homes) {
      const { x, y } = this.xy(home)
      const foot = y + this.dy * 1.33
      shadow(c, x, foot - u * 0.23, u * 1.67)
      sprite(c, home.kind, x, foot, (home.kind === 'mill' ? 3.28 : 2.78) * u)
      for (const side of [-1, 1]) sprite(c, 'flowers', x + side * 1.16 * u, foot, u * 0.48)
    }
    if (g.index === 5) {
      c.fillStyle = '#3539883d'
      c.fillRect(0, 0, w, h)
    }
  }
  burst(p, color, count = 14) {
    if (motion.matches) return
    for (let i = 0; i < count; i++) {
      const theta = (tau * i) / count,
        speed = 0.45 + Math.random()
      this.fx.push({
        p: { x: p.x, y: p.y },
        time: this.game.elapsed,
        color,
        vx: cos(theta) * speed,
        vy: sin(theta) * speed,
      })
    }
  }
  draw() {
    const c = this.canvas.getContext('2d'),
      g = this.game,
      u = this.unit
    const t = motion.matches ? 0 : g.elapsed
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.background, 0, 0)
    c.scale(this.d, this.d)
    for (const [i, p] of this.ripples.entries()) {
      const k = (t * 0.5 + i * 0.31) % 1
      c.beginPath()
      c.ellipse(p.x, p.y, u * 0.32 * k, u * 0.17 * k, 0, 0, tau)
      c.lineWidth = u * 0.025
      c.strokeStyle = 'rgba(255,255,244,' + 0.55 * (1 - k) + ')'
      c.stroke()
    }
    for (const [i, home] of g.homes.entries()) {
      const { x, y } = this.xy(home)
      if (home.kind === 'mill') {
        c.save()
        c.translate(x, y + this.dy * 1.33 - u * 2.48)
        c.rotate(t * 1.19)
        sprite(c, 'blades', 0, u * 0.78, u * 1.56)
        c.restore()
      }
      if (g.index === 5) {
        for (const sign of [-1, 1]) {
          const lx = x + sign * u * 1.26,
            ly = y + u * 0.51
          const halo = c.createRadialGradient(lx, ly, 0, lx, ly, u * (0.94 + 0.07 * sin(t * 5 + sign)))
          halo.addColorStop(0, '#ffef77c9')
          halo.addColorStop(1, '#ffb50000')
          ellipse(c, lx, ly, u * 1.05, u * 1.05, halo)
          line(
            c,
            [
              { x: lx, y: ly },
              { x: lx, y: ly + u * 0.48 },
            ],
            '#6a322f',
            u * 0.083,
          )
          ellipse(c, lx, ly, u * 0.13, u * 0.172, '#ffc22e')
          ellipse(c, lx, ly, u * 0.09, u * 0.143, '#fff6a4')
          ellipse(c, lx, ly - u * 0.146, u * 0.11, u * 0.049, '#973631')
        }
      }
      const door = this.xy(home.door)
      if (g.full && g.home === home) {
        ellipse(c, door.x, door.y, u * 0.72, u * 0.43, '#ffec00b0')
        c.lineWidth = u * 0.05
        c.strokeStyle = 'white'
        c.stroke()
        const v = door.y - u * (0.57 + 0.1 * sin(t * 5))
        const points = [
          { x: door.x - u * 0.28, y: v - u * 0.25 },
          { x: door.x, y: v },
          { x: door.x + u * 0.28, y: v - u * 0.25 },
        ]
        line(c, points, '#8a4217', u * 0.26)
        line(c, points, '#ffeb34', u * 0.18)
      } else if (i < g.stage) {
        ellipse(c, x, y, u * 0.315, u * 0.315, '#178252')
        line(
          c,
          [
            { x: x - 0.15 * u, y },
            { x: x - 0.04 * u, y: y + 0.09 * u },
            { x: x + 0.16 * u, y: y - 0.118 * u },
          ],
          'white',
          u * 0.076,
        )
      }
    }
    for (const bee of g.bees) {
      const a = this.xy(bee.from),
        b = this.xy({ x: bee.X, y: bee.Y })
      c.setLineDash([u * 0.08, u * 0.19])
      line(c, [a, b], '#87432778', u * 0.066)
      c.setLineDash([])
    }
    if (g.nia.route.length) {
      const dots = [g.nia, ...g.nia.route].map((p) => this.xy(p))
      c.setLineDash([u * 0.02, u * 0.262])
      line(c, dots, '#fffef0', u * 0.101)
      c.setLineDash([])
      const p = dots.at(-1)
      ellipse(c, p.x, p.y, u * 0.31, u * 0.2, '#ffffff66')
      c.lineWidth = u * 0.045
      c.strokeStyle = '#fff'
      c.stroke()
    }
    for (const a of g.fruit) {
      const { x, y } = this.xy(a),
        gold = a.kind === 'gold'
      c.globalAlpha = g.full ? 0.58 : 1
      shadow(c, x, y + u * 0.114, u * 0.355)
      const bob = u * 0.062 * sin(4 * t + a.x + a.y)
      if (gold) {
        const halo = c.createRadialGradient(x, y - u * 0.25, 0, x, y - u * 0.25, u * 0.85)
        halo.addColorStop(0, '#fffbd2')
        halo.addColorStop(1, '#fff90000')
        ellipse(c, x, y - u * 0.25, u * 0.85, u * 0.85, halo)
      }
      sprite(c, a.kind, x, y + bob, u * 0.73)
      if (gold)
        for (let j = 0; j < 5; j++) {
          const r = t * 2 + j * 1.256
          ellipse(
            c,
            x + cos(r) * u * 0.53,
            y + u * (-0.32 + 0.48 * sin(r)),
            u * 0.048,
            u * 0.048,
            'white',
          )
        }
      c.globalAlpha = 1
    }
    if (g.pip && !g.hide) this.actor(c, g.pip, 'pip', 1.05)
    if (g.pip && g.hide > 0 && g.hide < 1) {
      const p = this.xy(g.pip)
      ellipse(c, p.x, p.y - u * 0.26, u * 0.41, u * 0.41, '#db3245')
      c.font = u * 0.67 + 'px Lilita'
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.fillText('!', p.x, p.y - u * 0.057)
    }
    this.actor(c, g.nia, 'nia', 1.47)
    for (const bee of g.bees) {
      const { x, y } = this.xy(bee)
      shadow(c, x, y, u * 0.4)
      sprite(c, 'bee', x, y - u * (0.14 + 0.09 * sin(t * 12)), u * 0.68, 1, sin(t * 13) * 0.12)
    }
    this.fx = this.fx.filter((f) => g.elapsed - f.time < 0.61)
    for (const f of this.fx) {
      const { x, y } = this.xy(f.p),
        a = (g.elapsed - f.time) / 0.61
      c.globalAlpha = 1 - a
      ellipse(
        c,
        x + u * a * f.vx,
        y + u * (-0.35 + f.vy * a - 2 * a + 2 * a * a),
        u * 0.073,
        u * 0.056,
        f.color,
      )
    }
    c.globalAlpha = 1
    if (g.index === 5)
      for (let i = 0; i < 42; i++) {
        const x = (innerWidth * ((i * 13) % 43)) / 43,
          y = (innerHeight * ((i * 23) % 47)) / 47
        ellipse(c, x + u * sin(i + t), y + u * cos(t * 0.47 + i), u * 0.033, u * 0.033, '#fff696')
      }
  }
  actor(c, a, name, size) {
    const { x, y } = this.xy(a),
      u = this.unit,
      g = this.game
    const isNia = name === 'nia',
      time = motion.matches ? 0 : g.elapsed
    const moving = !motion.matches && (a.route.length || (isNia && this.steering))
    const step = moving ? sin(a.stride) : 0
    const pose = Math.abs(step) > 0.42 ? name + (step > 0 ? 1 : 2) : name
    shadow(c, x, y + u * 0.15, u * 0.54)
    if (isNia && (g.boost || g.shield)) {
      ellipse(c, x, y - u * 0.36, u * 0.79, u * 0.79, g.boost ? '#75faff6e' : '#ffffff54')
      c.lineWidth = u * 0.066
      c.strokeStyle = g.boost ? '#00faff' : '#fff'
      c.stroke()
    }
    const foot = y + u * (0.16 - 0.105 * Math.abs(step))
    sprite(c, pose, x, foot, u * (size + sin(time * 3) * 0.023), a.facing, step * 0.055)
  }
}
