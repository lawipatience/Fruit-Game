// Draw the orchard in depth order, with a moving camera.
const scene = document.querySelector('#garden')
const ctx = scene.getContext('2d')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let xTarget = 0,
  yTarget = 0
addEventListener('pointermove', (e) => {
  xTarget = e.clientX / innerWidth - 0.5
  yTarget = e.clientY / innerHeight - 0.5
})
function paint() {
  const w = innerWidth,
    h = innerHeight,
    d = Math.min(devicePixelRatio, 2)
  scene.width = w * d
  scene.height = h * d
  ctx.setTransform(d, 0, 0, d, 0, 0)
  let seed = 282
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function oval(x, y, r, s, color, angle = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, r, s, angle, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  function ball(x, y, r, colors) {
    const g = ctx.createRadialGradient(x - r * 0.37, y - r * 0.53, 0, x, y, r)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    oval(x, y, r, r, g)
  }
  const grass = ['#efff66', '#9bdf36', '#4aae37', '#13834c']
  const green = ['#c5f73b', '#68c631', '#189544', '#06694b']
  const red = ['#ffb37a', '#ff4231', '#d61233', '#920c38']
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.69)
  sky.addColorStop(0, '#687aff')
  sky.addColorStop(0.55, '#65defe')
  sky.addColorStop(1, '#fffec0')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  const glow = ctx.createRadialGradient(w / 2, h * 0.31, 0, w / 2, h * 0.31, h * 0.46)
  glow.addColorStop(0, '#fffedd')
  glow.addColorStop(1, '#ffffff00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 12; i++) {
    let x = rand() * w,
      y = (0.16 + rand() * 0.4) * h
    for (let j = 0; j < 7; j++)
      oval(x + j * h * 0.032, y, h * 0.055, h * (0.018 + rand() * 0.045), '#ffffff99')
  }
  for (let i = 0; i < 12; i++)
    ball((i * w) / 10, h * 0.83, h * (0.25 + rand() * 0.12), ['#e6ff94', '#96e478', '#43b39b'])
  ctx.fillStyle = '#a8df39'
  ctx.fillRect(0, h * 0.62, w, h)
  ctx.beginPath()
  ctx.moveTo(w * 0.48, h * 0.62)
  ctx.bezierCurveTo(w * 0.88, h * 0.71, w * 0.12, h * 0.77, w * 0.25, h * 1.1)
  ctx.lineTo(w * 0.91, h * 1.1)
  ctx.bezierCurveTo(w * 0.24, h * 0.81, w * 0.98, h * 0.72, w * 0.52, h * 0.62)
  ctx.fillStyle = '#ffda91'
  ctx.fill()
  function tree(x, y, r) {
    oval(x, y, r * 0.97, r * 0.17, '#34782860')
    const bark = ctx.createLinearGradient(x - r * 0.18, 0, x + r * 0.18, 0)
    ;['#884325', '#dc8440', '#713222'].forEach((c, i) => bark.addColorStop(i / 2, c))
    ctx.fillStyle = bark
    ctx.beginPath()
    ctx.moveTo(x - r * 0.33, y)
    ctx.quadraticCurveTo(x, y - r * 0.4, x - r * 0.23, y - r * 1.5)
    ctx.lineTo(x + r * 0.22, y - r * 1.5)
    ctx.quadraticCurveTo(x + r * 0.06, y - r * 0.2, x + r * 0.32, y)
    ctx.fill()
    oval(x, y, r * 0.32, r * 0.06, bark)
    y -= r * 1.65
    for (const [a, b, size] of [
      [0, -0.48, 0.74],
      [-0.56, 0, 0.61],
      [0.54, -0.04, 0.64],
      [0, 0.15, 0.71],
    ]) {
      ball(x + a * r, y + b * r, r * size, green)
    }
    for (const [a, b] of [
      [-0.78, 0.04],
      [-0.42, -0.49],
      [0.1, -0.79],
      [0.72, -0.21],
      [0.44, 0.36],
      [-0.23, 0.49],
      [0.05, -0.12],
    ]) {
      let u = x + a * r,
        v = y + b * r
      oval(u, v + r * 0.05, r * 0.145, r * 0.13, '#16432780')
      oval(u + r * 0.05, v - r * 0.14, r * 0.1, r * 0.04, '#305f18', -0.6)
      ball(u, v, r * 0.13, red)
      oval(u - r * 0.045, v - r * 0.06, r * 0.032, r * 0.018, '#fff9dc', -0.65)
    }
  }
  for (let side of [0, 1]) {
    const sign = side ? -1 : 1
    tree(side * w + sign * w * 0.26, h * 0.66, h * 0.072)
    tree(side * w + sign * w * 0.14, h * 0.76, Math.min(h * 0.205, w * 0.21))
    tree(side * w, h * 0.85, Math.min(h * 0.32, w * 0.39))
  }
  for (let i = 0; i < 220; i++) {
    let x = rand() * w,
      y = (0.72 + rand() * 0.33) * h
    if (Math.abs(x / w - 0.5) < 0.31) continue
    oval(x, y, 2, rand() * h * 0.024, '#65ae24', rand() - 0.5)
  }
  for (let side of [0, 1]) {
    for (let i = 0; i < 22; i++) {
      const t = rand() * 0.41
      ball(
        w * (side ? 1 - t : t),
        h * (0.89 + t * 0.45 + rand() * 0.12),
        h * (0.06 + rand() * 0.065),
        i % 2 ? green : grass,
      )
    }
    for (let i = 0; i < 32; i++) {
      let t = rand() * 0.38,
        x = w * (side ? 1 - t : t),
        y = h * (0.82 + t * 0.38 + rand() * 0.18),
        r = h * (0.006 + rand() * 0.014)
      for (let j = 0; j < 6; j++) {
        let a = (j * Math.PI) / 3
        oval(
          x + r * Math.cos(a),
          y + r * Math.sin(a),
          r * 0.84,
          r * 0.53,
          ['#ff81bc', '#fffcee', '#ffcf34'][i % 3],
          a,
        )
      }
      ball(x, y, r * 0.63, ['#fff88d', '#ff9800'])
    }
  }
}
paint()
addEventListener('resize', paint)
let px = 0,
  py = 0
function drift(time) {
  if (!motion.matches && !document.querySelector('#menu').hidden) {
    px += (xTarget - px) * 0.045
    py += (yTarget - py) * 0.045
    scene.style.transform =
      'scale(1.05) translate(' + (-px * 2 + Math.sin(time * 0.00045) * 0.5) + '%,' + -py * 2 + '%)'
  } else scene.style.transform = ''
  requestAnimationFrame(drift)
}
requestAnimationFrame(drift)

// A pair of wings rotate around the body as the butterfly crosses the path.
const butterfly = document.createElement('div')
butterfly.id = 'butterfly'
butterfly.setAttribute('aria-hidden', 'true')
document.body.append(butterfly)

for (let i = 0; i < 36; i++) {
  const star = document.createElement('i')
  star.textContent = '✦'
  star.style.cssText =
    'left:' +
    Math.random() * 97 +
    '%;top:' +
    Math.random() * 100 +
    '%;animation-delay:-' +
    Math.random() * 6 +
    's;font-size:' +
    (10 + Math.random() * 22) +
    'px'
  document.getElementById('lights').append(star)
}
