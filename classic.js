const $ = (id) => document.getElementById(id)
const leaf =
  '<path d="M50 34Q54 18 45 10" stroke="#613821" stroke-width="5" fill="none" stroke-linecap="round"/><path fill="#488536" d="M51 23Q51 4 76 6Q72 24 51 23"/>'
const fruit = {
  Apple:
    '<path fill="#ee4535" d="M50 29C12 10 5 54 26 83Q34 94 50 88Q66 94 74 83C95 54 88 10 50 29"/><path fill="#c62825" d="M23 77Q72 98 81 36Q90 56 74 83Q66 94 50 88Q32 96 23 77"/>' +
    leaf,
  Pear:
    '<path fill="#a4c536" d="M50 19C31 19 40 35 24 54C-10 107 110 107 76 54C60 35 69 19 50 19"/>' + leaf,
  Orange:
    '<circle cx="50" cy="56" r="35" fill="#ff9921"/>' +
    leaf +
    '<path stroke="#d46c14" stroke-width="4" stroke-linecap="round" d="M67 66h1M57 73h1M71 56h1"/>',
  Plum:
    '<ellipse cx="50" cy="57" rx="31" ry="35" fill="#8051ac"/><path fill="#603581" d="M55 24Q90 69 37 89C80 105 100 35 55 24"/>' +
    leaf,
  Lemon:
    '<path fill="#f6d32a" d="M12 70Q10 28 61 22Q79 11 81 30Q105 75 36 86Q14 98 12 70"/><path fill="#458443" d="M72 24Q66 1 39 9Q49 27 72 24"/>',
}
let round, score, remaining, lives, timer, locked
function update() {
  $('round').textContent = round + ' / 5'
  $('score').textContent = score
  $('lives').textContent = '♥'.repeat(lives) + '♡'.repeat(maxLives - lives)
}
function deal() {
  locked = false
  remaining = round + 1
  const names = Object.keys(fruit)
  const cards = Array.from({ length: 12 }, (_, i) =>
    i < remaining ? 'Apple' : names[1 + Math.floor(Math.random() * 4)],
  )
  for (let i = 11; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  $('board').replaceChildren()
  cards.forEach((name) => {
    const button = document.createElement('button')
    button.className = 'tile'
    button.setAttribute('aria-label', name)
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 100 100">' +
      fruit[name] +
      '<ellipse cx="35" cy="44" rx="5" ry="10" transform="rotate(28 35 44)" fill="white" opacity=".48"/></svg>'
    button.onclick = () => pick(button, name)
    $('board').append(button)
  })
  update()
  hint()
}
function hint() {
  $('message').textContent = remaining + ' apple' + (remaining === 1 ? '' : 's') + ' left to find'
}
function pick(button, name) {
  if (locked || button.disabled) return
  button.disabled = true
  if (name === 'Apple') {
    score++
    remaining--
    button.textContent = '✓'
    button.setAttribute('aria-label', 'Picked apple')
    hint()
  } else {
    lives--
    button.classList.add('bad')
    $('message').textContent = 'Oops! That was a ' + name.toLowerCase() + '.'
  }
  update()
  if (lives && remaining) return
  locked = true
  if (!lives || round === 5) {
    $('message').textContent = lives
      ? 'Perfect harvest! All 20 apples collected.'
      : 'Game over! Apples collected  ·  ' + score
    $('again').hidden = false
  } else {
    $('message').textContent = 'Round cleared!'
    timer = setTimeout(() => {
      round++
      deal()
    }, 700)
  }
}
function start() {
  clearTimeout(timer)
  round = 1
  score = 0
  lives = maxLives
  $('again').hidden = true
  deal()
}
$('reset').onclick = $('again').onclick = start

export function classic(lifeCount, mode) {
  maxLives = lifeCount
  $('mode').textContent = mode
  start()
}
let maxLives = 3
export function stopClassic() {
  clearTimeout(timer)
}
