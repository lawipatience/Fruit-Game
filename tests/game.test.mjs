import test from 'node:test'
import assert from 'node:assert/strict'
import { Orchard, distance, key, point } from '../game.js'
import { chapters, modes } from '../levels.js'

test('all fruit and delivery pads are reachable in both orientations', () => {
  for (const portrait of [false, true]) {
    for (const [i, chapter] of chapters.entries()) {
      const g = new Orchard(i, 'Easy')
      g.orient(portrait)
      const goals = [...g.fruit, ...g.homes.map((h) => h.door)]
      assert.equal(
        g.homes.reduce((total, home) => total + home.count, 0),
        g.fruit.length,
      )
      assert.equal(new Set(goals.map(key)).size, goals.length)
      if (g.pip) goals.push(g.pip)
      for (const goal of goals) {
        assert.ok(g.open(goal), chapter.title)
        assert.ok(g.path(g.nia, goal)?.length, chapter.title)
      }
    }
  }
})

// A reference player using the same tap navigation, collision detection
// and cooldowns as a human. No teleports, invulnerability or skipped timers.
function run(index, mode, portrait, delay) {
  const game = new Orchard(index, mode)
  game.orient(portrait)
  let wait = delay
  for (let i = 0; i < 5400 && !game.result; i++) {
    if (!game.nia.route.length && (wait -= 1 / 60) <= 0) {
      const cost = (a) => game.path(game.nia, a).length
      const nearest = game.fruit.slice().sort((a, b) => cost(a) - cost(b))[0]
      assert.ok(game.walkTo(game.full ? game.home : nearest))
      wait = delay
    }
    if (
      !game.shield &&
      ((game.pip && !game.hide && distance(game.pip, game.nia) < 1.7) ||
        game.bees.some((b) => distance(game.nia, b) < 1.33))
    )
      game.dash()
    game.tick(1 / 60)
  }
  return game.result
}
for (const mode of Object.keys(modes)) {
  for (const portrait of [false, true]) {
    test('six playable chapters on ' + mode + (portrait ? ' portrait' : ' landscape'), () => {
      for (const [i, plan] of chapters.entries()) {
        assert.ok(
          [0.45, 0.65, 0, 0.2, 1].some((delay) => run(i, mode, portrait, delay) === 'won'),
          plan.title,
        )
      }
    })
  }
}

test('Pip takes a heart and drops a recoverable apple, then retreats', () => {
  const g = new Orchard(2, 'Normal')
  g.basket.push(g.fruit.pop())
  Object.assign(g.pip, point(g.plan.start))
  g.tick(0.01)
  assert.equal(g.hearts, 2)
  assert.equal(g.basket.length, 0)
  assert.equal(g.fruit.length, 7)
  assert.ok(g.path(g.nia, g.fruit.at(-1)).length)
  assert.ok(g.hide > 0 && g.shield > 0)
})
test('Dash protects Nia, repels Pip and cannot be spammed', () => {
  const g = new Orchard(2, 'Hard')
  Object.assign(g.pip, point(g.plan.start))
  g.dash()
  g.tick(0.01)
  const remaining = g.boost
  g.dash()
  assert.equal(g.boost, remaining)
  assert.ok(g.hide > 0)
  assert.equal(g.hearts, 1)
})
test('the golden apple refills Dash and only gives its bonus once', () => {
  const g = new Orchard(1, 'Normal')
  g.dash()
  const apple = g.fruit.at(-1)
  Object.assign(g.nia, { x: apple.x, y: apple.y })
  g.tick(0.01)
  assert.equal(g.cooldown, 0)
  assert.equal(apple.kind, 'apple')
  assert.equal(Math.ceil(g.seconds), 60)
})
test('the first level waits, later clocks expire, and one sting ends Hard', () => {
  const first = new Orchard(0, 'Hard')
  const timed = new Orchard(1, 'Normal')
  for (let i = 0; i < 3600; i++) {
    first.tick(1 / 60)
    timed.tick(1 / 60)
  }
  assert.equal(first.result, undefined)
  assert.equal(timed.result, 'late')
  const final = new Orchard(5, 'Hard')
  Object.assign(final.nia, final.bees[0].from)
  final.tick(0.01)
  assert.equal(final.result, 'stung')
})

test('a three-apple streak reduces the recharge', () => {
  const g = new Orchard(0, 'Normal')
  g.dash()
  for (const apple of g.fruit.slice(0, 3)) {
    g.nia.x = apple.x
    g.nia.y = apple.y
    g.tick(0.01)
  }
  assert.equal(g.combo, 3)
  assert.equal(Math.ceil(g.cooldown), 2)
})

test('a delivery reroutes to the visible doorway after a phone rotates', () => {
  const g = new Orchard(0, 'Normal')
  g.basket = g.fruit.splice(0)
  g.walkTo(g.home)
  g.orient(true)
  assert.deepEqual(g.nia.route.at(-1), g.home.door)
  for (let i = 0; i < 600 && !g.result; i++) g.tick(1 / 60)
  assert.equal(g.result, 'won')
})
