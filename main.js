import { chapters, modes } from './levels.js'
import { Orchard } from './game.js'
import { GardenView, loaded } from './view.js'
import { classic, stopClassic } from './classic.js'

const $ = (id) => document.getElementById(id)
const sheet = $('card')
const keys = new Set()
const controls = 'Tap a destination or walk with WASD / arrow keys. Dash with Space or the blue button.'
const names = { mill: 'mill', cottage: 'cottage', jam: 'jam house' }
let game,
  view,
  phase = 'menu',
  oldStyle = false,
  lastTick,
  toastEnd,
  animationId
let scores = {},
  audio,
  muted = false
try {
  scores = JSON.parse(localStorage.getItem('apple-hunt-stars')) || {}
  muted = localStorage.getItem('apple-hunt-muted') === 'true'
} catch {
  /* Saving is optional in private browsing. */
}
function save() {
  try {
    localStorage.setItem('apple-hunt-stars', JSON.stringify(scores))
    localStorage.setItem('apple-hunt-muted', String(muted))
  } catch {}
}
function initAudio() {
  if (!window.AudioContext || muted) return
  audio ||= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
function notes(...pitches) {
  if (!audio || muted) return
  pitches.forEach((pitch, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain()
    const start = audio.currentTime + i * 0.092
    osc.type = 'triangle'
    osc.frequency.value = pitch
    gain.gain.setValueAtTime(0.001, start)
    gain.gain.exponentialRampToValueAtTime(0.13, start + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 0.31)
  })
}
function soundLabel() {
  $('sound').classList.toggle('off', muted)
  $('sound').setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound')
}
$('sound').onclick = () => {
  muted = !muted
  initAudio()
  notes(523, 784)
  soundLabel()
  save()
}
soundLabel()
function banner(text, seconds = 1.55) {
  $('toast').textContent = text
  toastEnd = game.elapsed + seconds
}
function effect(event, pos) {
  switch (event) {
    case 'apple':
      view.burst(pos, '#ffef87')
      notes(523 + game.basket.length * 55, 784 + game.basket.length * 55)
      break
    case 'gold':
      view.burst(pos, '#ffdd00', 24)
      notes(784, 988, 1319)
      banner('+5 seconds! Dash refilled')
      break
    case 'ready':
      view.burst(pos, '#fff')
      banner('Basket full! Follow the arrow')
      break
    case 'delivery':
      view.burst(pos, '#ffeb69', 32)
      notes(523, 659, 784, 1047)
      banner('Delivered! Pick the next batch')
      break
    case 'combo':
      view.burst(pos, '#fff', 24)
      notes(659, 831, 988, 1319)
      break
    case 'dash':
      view.burst(pos, '#63ffff')
      notes(330, 494, 659)
      break
    case 'repel':
      banner('Pip fled!')
      view.burst(pos, '#9ff')
      notes(660, 988)
      break
    case 'theft':
      view.burst(pos, '#f83737', 30)
      banner('Pip stole one! Find it on the grass')
      notes(330, 247, 196)
      break
    case 'hurt':
      banner('Ouch! One heart lost')
      view.burst(pos, '#ff6d34')
      notes(247, 165)
  }
}
function text(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value
}
function hud() {
  const g = game
  if (!g.home) return
  text('chapter', 'Lv. ' + (g.index + 1))
  text('hearts', '♥'.repeat(g.hearts) + '♡'.repeat(g.settings.hearts - g.hearts))
  text('picked', g.basket.length + ' / ' + g.home.count)
  text('combo', g.combo >= 2 && g.elapsed - g.lastPick < 3.5 ? '×' + g.combo + ' combo' : '')
  text('clock', g.plan.time ? Math.ceil(g.seconds) + 's' : '∞')
  $('time').classList.toggle('late', g.plan.time > 0 && g.seconds < 10)
  const next = g.full
    ? 'Deliver to ' + names[g.home.kind]
    : g.basket.length === 0
      ? 'Pick ' + g.home.count + ' apples'
      : 'Pick ' +
        (g.home.count - g.basket.length) +
        ' more apple' +
        (g.home.count - g.basket.length === 1 ? '' : 's')
  text('task', next)
  text('trip', g.mode + ' · Stop ' + (g.stage + 1) + ' of ' + g.homes.length)
  $('objective').classList.toggle('ready', g.full)
  const src = 'art/' + g.home.kind + '.webp'
  if ($('target').getAttribute('src') !== src) $('target').src = src
  const dash = $('dash')
  dash.disabled = g.cooldown > 0
  dash.classList.toggle('cooling', g.cooldown > 0 && g.boost === 0)
  const label = g.boost > 0 ? 'Go!' : g.cooldown > 0 ? Math.ceil(g.cooldown) + 's' : 'Dash'
  if (dash.lastElementChild.textContent !== label) dash.lastElementChild.textContent = label
  if (g.elapsed >= toastEnd) text('toast', '')
}
function dialog(state, art, label, title, story, tip, go, action, other, secondary) {
  phase = state
  sheet.dataset.state = state
  keys.clear()
  $('face').src = 'art/' + art + '.webp'
  text('label', label)
  text('headline', title)
  text('story', story)
  text('tip', tip)
  text('go', go)
  $('go').onclick = action
  text('second', other)
  $('second').onclick = secondary
  $('chapters').hidden = state !== 'story'
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  $('go').focus({ preventScroll: true })
}
function showMenu() {
  stopClassic()
  sheet.close()
  cancelAnimationFrame(animationId)
  phase = 'menu'
  keys.clear()
  game = view = null
  $('adventure').hidden = true
  document.querySelector('main').hidden = true
  $('menu').hidden = false
  document.body.classList.remove('playing')
}
$('back').onclick = $('home').onclick = showMenu
$('switch').onclick = () => {
  oldStyle = !oldStyle
  text('type', oldStyle ? 'Classic fruit pick' : 'Story adventure')
  text('switch', oldStyle ? 'Back to adventure' : 'Play Classic instead')
}
for (const choice of document.querySelectorAll('#menu nav button')) {
  choice.onclick = async () => {
    const mode = choice.dataset.mode
    initAudio()
    notes(440, 660)
    if (oldStyle) {
      $('menu').hidden = true
      document.querySelector('main').hidden = false
      classic(modes[mode].hearts, mode)
      window.scrollTo(0, 0)
      return
    }
    try {
      await loaded
    } catch {
      text('type', 'Art unavailable. Reload to retry')
      return
    }
    scores[mode] ||= []
    const next = scores[mode].length
    chapter(next === chapters.length ? 0 : next, mode)
  }
}
function chapter(index, mode) {
  game = new Orchard(index, mode, effect)
  const plan = game.plan,
    progress = scores[mode]
  document.body.classList.add('playing')
  $('menu').hidden = true
  $('adventure').hidden = false
  text('toast', '')
  toastEnd = 0
  hud()
  view = new GardenView($('field'), game)
  $('chapters').replaceChildren()
  chapters.forEach((item, i) => {
    const button = document.createElement('button')
    button.textContent = i + 1
    if (progress[i]) {
      const rating = document.createElement('small')
      rating.textContent = '★'.repeat(progress[i])
      button.append(rating)
    }
    button.disabled = i > progress.length
    const desc = button.disabled ? 'locked' : item.title + ', ' + (progress[i] || 0) + ' stars'
    button.title = desc
    button.setAttribute('aria-label', 'Level ' + (i + 1) + ', ' + desc)
    button.setAttribute('aria-current', String(i === index))
    button.onclick = () => chapter(i, mode)
    $('chapters').append(button)
  })
  const badge = mode + ' · Chapter ' + (index + 1) + ' / ' + chapters.length
  dialog(
    'story',
    plan.art,
    badge,
    plan.title,
    plan.speaker + ' — “' + plan.story + '”',
    plan.tip,
    'Start level',
    play,
    'How to play',
    () => {
      dialog(
        'help',
        'nia',
        badge,
        'How to play',
        controls + ' Fill your basket, then tap the marked house or walk to its arrow.',
        'Dash protects you for 2 seconds. Every 3 quick picks cut 4 seconds off its recharge. Earn three stars with a flawless delivery within ' +
          game.par +
          's.',
        'Start level',
        play,
        'Story',
        () => chapter(index, mode),
      )
    },
  )
}
function play() {
  sheet.close()
  phase = 'playing'
  lastTick = performance.now()
  notes(392, 523)
  animationId = requestAnimationFrame(frame)
}
function retry() {
  chapter(game.index, game.mode)
  play()
}
function pause() {
  if (phase !== 'playing') return
  cancelAnimationFrame(animationId)
  dialog(
    'paused',
    'nia',
    game.mode + ' · Level ' + (game.index + 1),
    'Taking a breather',
    controls,
    game.plan.tip,
    'Resume',
    play,
    'Restart level',
    retry,
  )
}
$('pause').onclick = pause
sheet.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (phase === 'paused') play()
  else showMenu()
})
function finish() {
  if (game.result !== 'won') {
    const [name, title, tip] = {
      late: ['mill', 'The bell rang!', 'Pick nearby apples first. Golden fruit adds five seconds.'],
      caught: [
        'pip',
        'Pip caught you!',
        'Dash through Pip to send him home. Keep moving while Dash recharges.',
      ],
      stung: ['bee', 'Ouch, a sting!', 'Watch the dotted flight path. Dash across or wait for a gap.'],
    }[game.result]
    notes(392, 311, 262, 196)
    dialog(
      'lost',
      name,
      'Level ' + (game.index + 1),
      title,
      tip,
      'Try again with a fresh basket and all your hearts.',
      'Try again',
      retry,
      'Story',
      () => chapter(game.index, game.mode),
    )
    return
  }
  const { index, mode, stars } = game
  scores[mode][index] = Math.max(scores[mode][index] || 0, stars)
  save()
  const last = index === chapters.length - 1
  const title = last ? 'A place for Pip' : 'Harvest delivered!'
  const starsText = '★'.repeat(stars) + '☆'.repeat(3 - stars)
  const outcome = last
    ? 'Pip sets his last apple on the table. The kits tuck into warm pie. Tomorrow, Pip starts his new job as the orchard guard!'
    : 'All ' +
      game.homes.reduce((n, h) => n + h.count, 0) +
      ' apples delivered in ' +
      game.elapsed.toFixed(1) +
      's. Up next — ' +
      chapters[index + 1].title +
      '.'
  const tip = last
    ? mode + ' · ' + scores[mode].reduce((a, b) => a + b, 0) + ' of 18 stars earned'
    : '★ Delivery   ' +
      (game.hearts === game.settings.hearts ? '★' : '☆') +
      ' No hits   ' +
      (game.elapsed <= game.par ? '★' : '☆') +
      ' Under ' +
      game.par +
      's'
  dialog(
    'won',
    last ? 'pip' : 'nia',
    starsText,
    title,
    outcome,
    tip,
    last ? 'Choose a level' : 'Next chapter',
    () => chapter(last ? 0 : index + 1, mode),
    'Replay',
    retry,
  )
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) celebrate()
}
function celebrate() {
  for (let i = 0; i < 38; i++) {
    const strip = document.createElement('i')
    strip.className = 'confetti'
    strip.style.background = ['#ed3830', '#fff66b', '#09d9ff', '#a5e753', '#ff78ba'][i % 5]
    sheet.append(strip)
    const x = Math.random() * 100
    const animation = strip.animate(
      [
        { transform: 'translate(' + x + 'vw,-5vh) rotate(0deg)' },
        { transform: 'translate(' + (x + 14 * Math.random() - 7) + 'vw,104vh) rotate(580deg)' },
      ],
      { duration: 1350 + Math.random() * 890, delay: Math.random() * 360, fill: 'backwards' },
    )
    animation.onfinish = () => strip.remove()
  }
}

$('field').addEventListener('pointerdown', (event) => {
  if (phase !== 'playing') return
  const target = view.target(event.clientX, event.clientY)
  if (!target) return
  if (target.door && target !== game.home) {
    banner('Head to the ' + names[game.home.kind])
    return
  }
  if (target.door && !game.full) {
    banner('Fill your basket first')
    return
  }
  if (game.full && target.kind && !target.door) {
    banner('Basket full! Tap the marked house')
    return
  }
  game.walkTo(target)
})
$('dash').onclick = () => {
  if (phase === 'playing') game.dash()
}
const directions = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']
addEventListener('keydown', (e) => {
  if (phase !== 'playing') return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    pause()
  }
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) game.dash()
  }
  if (directions.includes(e.code)) {
    e.preventDefault()
    keys.add(e.code)
  }
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
addEventListener('resize', () => {
  if (view) view.resize()
})

const held = (a, b) => Number(keys.has(a) || keys.has(b))
function frame(now) {
  if (phase !== 'playing') return
  let dt = Math.min(0.16, (now - lastTick) / 1000)
  lastTick = now
  const dx = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  const dy = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  view.steering = dx || dy
  while (dt > 0) {
    const step = Math.min(dt, 1 / 60)
    if (game.portrait) game.tick(step, dy, dx)
    else game.tick(step, dx, dy)
    dt -= step
  }
  hud()
  view.draw()
  if (game.result) finish()
  else animationId = requestAnimationFrame(frame)
}
