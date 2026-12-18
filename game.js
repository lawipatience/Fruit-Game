import { chapters, modes } from './levels.js'

export const width = 15,
  height = 10
export const point = ([x, y]) => ({ x, y })
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const cell = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) })
export const key = (p) => p.y * width + p.x
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
]
const actor = (pos) => ({ ...point(pos), stride: 0, facing: 1, route: [] })

export class Orchard {
  constructor(index, mode, emit = () => {}) {
    const plan = chapters[index]
    this.index = index
    this.plan = plan
    this.mode = mode
    this.settings = modes[mode]
    this.emit = emit
    this.hearts = this.settings.hearts
    this.seconds = Math.round(plan.time * this.settings.clock)
    this.elapsed = 0
    this.cooldown = this.boost = this.shield = 0
    this.combo = 0
    this.lastPick = -Infinity
    this.stage = 0
    this.basket = []
    this.nia = actor(plan.start)
    this.pip = plan.thief && actor(plan.thief)
    this.hide = this.rethink = 0
    this.bees = (plan.bees || []).map(([x, y, X, Y, period]) => ({ x, y, X, Y, period, from: { x, y } }))
    this.fruit = plan.apples.map((pos) => ({ ...point(pos), kind: 'apple' }))
    if (plan.gold) this.fruit.push({ ...point(plan.gold), kind: 'gold' })
    this.blocked = new Set()
    this.decor = []
    for (const group of ['trees', 'hedges', 'pond', 'pumpkins']) {
      for (const pos of plan[group]) {
        const p = point(pos)
        this.blocked.add(key(p))
        this.decor.push({ ...p, group })
      }
    }
    this.homes = plan.homes.map(([kind, x, y, count]) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) this.blocked.add(key({ x: x + i, y: y + j }))
      return { kind, x, y, count }
    })
    this.orient(false)
  }
  orient(portrait) {
    this.portrait = portrait
    for (const h of this.homes) h.door = { x: h.x + (portrait ? 2 : 0), y: h.y + (portrait ? 0 : 2) }
    if (this.destination) this.walkTo(this.destination)
  }
  get home() {
    return this.homes[this.stage]
  }
  get full() {
    return this.basket.length === this.home?.count
  }
  get par() {
    return Math.round(this.plan.par * Math.sqrt(this.settings.clock))
  }
  open(p) {
    const { x, y } = cell(p)
    return x >= 0 && y >= 0 && x < width && y < height && !this.blocked.has(key({ x, y }))
  }
  // Search the small tile map on demand. Never cut diagonally through a hedge.
  path(from, to) {
    const queue = [cell(from)],
      end = cell(to)
    const seen = new Set([key(queue[0])])
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      if (p.x === end.x && p.y === end.y) {
        const result = []
        for (let n = p; n.prev; n = n.prev) result.push({ x: n.x, y: n.y })
        return result.reverse()
      }
      for (const [dx, dy] of directions) {
        const next = { x: p.x + dx, y: p.y + dy, prev: p }
        if (seen.has(key(next)) || !this.open(next)) continue
        if (dx && dy && (!this.open({ x: p.x, y: next.y }) || !this.open({ x: next.x, y: p.y })))
          continue
        queue.push(next)
        seen.add(key(next))
      }
    }
    return null
  }
  walkTo(target) {
    const dest = target.door || cell(target)
    const route = this.path(this.nia, dest)
    if (!route) return false
    this.destination = target
    this.nia.route = route.length ? route : [dest]
    return true
  }
  dash() {
    if (this.cooldown > 0 || this.result) return
    this.cooldown = this.settings.refill
    this.boost = 2.35
    this.emit('dash', this.nia)
  }
  move(who, dx, dy) {
    const horizontal = this.portrait ? dy : dx
    if (Math.abs(horizontal) > 0.001) who.facing = Math.sign(horizontal)
    who.stride += Math.hypot(dx, dy) * 3.6
    who.x += dx
    who.y += dy
  }
  follow(who, step) {
    while (who.route.length && step > 0) {
      const next = who.route[0],
        len = distance(who, next)
      const k = len ? Math.min(1, step / len) : 0
      this.move(who, (next.x - who.x) * k, (next.y - who.y) * k)
      step -= len
      if (k === 1 || !len) who.route.shift()
    }
  }
  collect() {
    if (!this.full) {
      const fruit = this.fruit.find((a) => distance(a, this.nia) < 0.55)
      if (fruit) {
        this.basket.push(fruit)
        this.fruit.splice(this.fruit.indexOf(fruit), 1)
        this.combo = this.elapsed - this.lastPick < 3.5 ? this.combo + 1 : 1
        this.lastPick = this.elapsed
        this.emit(fruit.kind, fruit)
        if (this.combo % 3 === 0) {
          this.cooldown = Math.max(0, this.cooldown - 4)
          this.emit('combo', fruit)
        }
        if (fruit.kind === 'gold') {
          this.seconds += 5
          this.cooldown = 0
          fruit.kind = 'apple'
        }
        if (this.full) this.emit('ready', this.home.door)
      }
    }
    if (this.full && distance(this.home.door, this.nia) < 0.7) {
      this.basket = []
      this.emit('delivery', this.home.door)
      this.stage++
      if (!this.home) {
        this.stars = 1 + Number(this.hearts === this.settings.hearts) + Number(this.elapsed <= this.par)
        this.result = 'won'
      }
    }
  }
  collision(enemy) {
    if (distance(enemy, this.nia) > 0.68 || this.shield > 0) return
    if (enemy === this.pip) {
      this.hide = 3
      Object.assign(this.pip, actor(this.plan.thief))
      this.rethink = 0
    }
    if (this.boost > 0) {
      if (enemy === this.pip) this.emit('repel', this.nia)
      return
    }
    this.combo = 0
    this.hearts--
    this.shield = 2.4
    if (!this.hearts) this.result = enemy === this.pip ? 'caught' : 'stung'
    if (enemy === this.pip && this.basket.length) {
      // Replace the stolen fruit in a reachable, unoccupied patch of grass.
      const apple = this.basket.pop()
      const spots = []
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const p = { x, y }
          if (
            this.open(p) &&
            distance(this.nia, p) > 2.5 &&
            !this.fruit.some((a) => distance(a, p) < 1.2) &&
            !this.homes.some((h) => distance(h.door, p) < 1.2)
          )
            spots.push(p)
        }
      spots.sort((a, b) => distance(a, this.nia) - distance(b, this.nia))
      Object.assign(
        apple,
        spots.find((p) => this.path(this.nia, p)),
      )
      this.fruit.push(apple)
      this.emit('theft', apple)
    } else this.emit('hurt', this.nia)
  }
  tick(dt, dx = 0, dy = 0) {
    if (this.result) return
    this.elapsed += dt
    if (this.plan.time) {
      this.seconds = Math.max(0, this.seconds - dt)
      if (!this.seconds) {
        this.result = 'late'
        return
      }
    }
    for (const prop of ['cooldown', 'boost', 'shield', 'hide']) this[prop] = Math.max(0, this[prop] - dt)
    const step = dt * (this.boost > 0 ? 6.35 : 3.65)
    if (dx || dy) {
      this.nia.route = []
      const scale = step / Math.hypot(dx, dy)
      if (this.open({ x: this.nia.x + dx * scale, y: this.nia.y })) this.move(this.nia, dx * scale, 0)
      if (this.open({ x: this.nia.x, y: this.nia.y + dy * scale })) this.move(this.nia, 0, dy * scale)
    } else this.follow(this.nia, step)
    if (!this.nia.route.length) this.destination = null
    this.collect()
    if (this.result) return
    if (this.pip && !this.hide) {
      this.rethink -= dt
      if (this.rethink <= 0) {
        this.pip.route = this.path(this.pip, this.nia) || []
        if (!this.pip.route.length) this.pip.route.push({ x: this.nia.x, y: this.nia.y })
        this.rethink = 0.28
      }
      this.follow(this.pip, dt * this.plan.speed * this.settings.pace)
      this.collision(this.pip)
    }
    for (const bee of this.bees) {
      const t = 0.5 - 0.5 * Math.cos((this.elapsed * this.settings.pace * Math.PI) / bee.period)
      bee.x = bee.from.x + (bee.X - bee.from.x) * t
      bee.y = bee.from.y + (bee.Y - bee.from.y) * t
      this.collision(bee)
    }
  }
}
