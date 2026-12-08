// Aides 2D communes aux vidéos de pose (pastille d'étape, coche, fin logo, croix, étincelles, chrono).
import * as M from './motion.js'
const { W, H, E, prog, clamp, springU, SPRING, font, rrect } = M
export const C = { navy: '#123C5A', orange: '#E2621B', cream: '#F6F1EA', good: '#2F9A5A', bad: '#C8402B' }
function background(ctx) {
  const g = ctx.createRadialGradient(W * 0.42, H * 0.3, 60, W * 0.5, H * 0.5, W * 0.78)
  g.addColorStop(0, '#FBF6EE')
  g.addColorStop(0.6, '#EFE5D5')
  g.addColorStop(1, '#D9C9B0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}
function screenOf(cam, p) {
  const v = p.clone().project(cam)
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
}
function arcArrow(ctx, cx, cy, rx, ry, dir, k, u) {
  if (k <= 0) return
  ctx.save()
  ctx.globalAlpha = k
  ctx.strokeStyle = C.orange
  ctx.fillStyle = C.orange
  ctx.lineWidth = 12
  ctx.lineCap = 'round'
  const a0 = dir > 0 ? Math.PI * 0.15 : Math.PI * 0.85,
    sweep = dir * Math.PI * 0.7 * E.outCubic(k)
  const phase = Math.sin(u * Math.PI) * 0.06 * dir
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, a0 + phase, a0 + phase + sweep, dir < 0)
  ctx.stroke()
  const ae = a0 + phase + sweep,
    ex = cx + rx * Math.cos(ae),
    ey = cy + ry * Math.sin(ae)
  const tx = -rx * Math.sin(ae) * dir,
    ty = ry * Math.cos(ae) * dir,
    L = Math.hypot(tx, ty)
  const ux = tx / L,
    uy = ty / L
  ctx.beginPath()
  ctx.moveTo(ex + ux * 26, ey + uy * 26)
  ctx.lineTo(ex - uy * 18, ey + ux * 18)
  ctx.lineTo(ex + uy * 18, ey - ux * 18)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
function chip(ctx, u, step, done, k) {
  if (k <= 0) return
  const x = 64,
    y = 64,
    s = springU(u, Math.floor(u), SPRING.snappy)
  ctx.save()
  ctx.globalAlpha = k
  ctx.shadowColor = 'rgba(40,25,10,.22)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  rrect(ctx, x, y, 236, 92, 46)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.beginPath()
  ctx.arc(x + 46, y + 46, 34, 0, Math.PI * 2)
  ctx.fillStyle = done ? C.good : C.orange
  ctx.fill()
  if (done) {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x + 31, y + 47)
    ctx.lineTo(x + 42, y + 58)
    ctx.lineTo(x + 62, y + 35)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#fff'
    ctx.font = font(46, 600, 'Display')
    ctx.textAlign = 'center'
    ctx.fillText(String(step), x + 46, y + 62)
  }
  for (let i = 0; i < 3; i++) {
    rrect(ctx, x + 98 + i * 44, y + 38, 34, 16, 8)
    ctx.fillStyle = done || i < step - 1 ? C.good : i === step - 1 ? C.orange : '#E4DDD2'
    ctx.fill()
  }
  ctx.restore()
}
function check(ctx, u) {
  const k = springU(u, 19.5, SPRING.bouncy)
  if (k <= 0) return
  ctx.save()
  ctx.translate(W - 150, 150)
  ctx.scale(k, k)
  ctx.shadowColor = 'rgba(40,25,10,.25)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 10
  ctx.beginPath()
  ctx.arc(0, 0, 78, 0, Math.PI * 2)
  ctx.fillStyle = C.good
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-34, 2)
  ctx.lineTo(-10, 26)
  ctx.lineTo(36, -24)
  ctx.stroke()
  ctx.restore()
}
function endCard(ctx, u, IMG) {
  if (u < 21.6) return
  const p = E.outQuint(prog(u, 21.6, 22.4))
  // un rond crème qui s'ouvre depuis la coche et couvre l'image
  ctx.save()
  ctx.beginPath()
  ctx.arc(W - 150, 150, p * W * 1.6, 0, Math.PI * 2)
  ctx.fillStyle = C.cream
  ctx.fill()
  ctx.restore()
  const k = springU(u, 21.7, SPRING.bouncy)
  if (k <= 0) return
  const s = 0.6 + 0.4 * k,
    img = IMG.logo,
    w = 420,
    h = (w * img.height) / img.width
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.scale(s, s)
  ctx.globalAlpha = clamp(k)
  ctx.shadowColor = 'rgba(40,25,10,.18)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 14
  ctx.beginPath()
  ctx.arc(0, 0, 330, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.drawImage(img, -w / 2, -h / 2 - 6, w, h)
  ctx.restore()
}

function sparkles(ctx, pts, u, u0) {
  pts.forEach(([x, y], i) => {
    const p = prog(u, u0 + i * 0.12, u0 + 0.9 + i * 0.12)
    if (p <= 0 || p >= 1) return
    const s = Math.sin(p * Math.PI) * 26
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(p * 1.5)
    ctx.fillStyle = '#fff'
    ctx.shadowColor = 'rgba(255,200,120,.8)'
    ctx.shadowBlur = 16
    ctx.beginPath()
    ctx.moveTo(0, -s)
    ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0)
    ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s)
    ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0)
    ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s)
    ctx.fill()
    ctx.restore()
  })
}
function stopwatch(ctx, x, y, p, op) {
  if (op <= 0) return
  const r = 52,
    k = E.outBack(clamp(op))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.globalAlpha = clamp(op)
  ctx.shadowColor = 'rgba(40,25,10,.25)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  ctx.fillStyle = C.navy
  rrect(ctx, -12, -r - 34, 24, 20, 5)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, r + 16, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineWidth = 14
  ctx.strokeStyle = '#ECE5DA'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = C.orange
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = C.navy
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.sin(p * Math.PI * 2) * 32, -Math.cos(p * Math.PI * 2) * 32)
  ctx.stroke()
  ctx.restore()
}

function cross(ctx, x, y, k, good) {
  if (k <= 0) return
  const s = E.outBack(clamp(k))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.globalAlpha = clamp(k * 2)
  ctx.shadowColor = 'rgba(40,25,10,.25)'
  ctx.shadowBlur = 20
  ctx.shadowOffsetY = 6
  ctx.beginPath()
  ctx.arc(0, 0, 46, 0, Math.PI * 2)
  ctx.fillStyle = good ? C.good : C.bad
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 11
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (good) {
    ctx.moveTo(-20, 1)
    ctx.lineTo(-6, 16)
    ctx.lineTo(21, -14)
  } else {
    ctx.moveTo(-15, -15)
    ctx.lineTo(15, 15)
    ctx.moveTo(15, -15)
    ctx.lineTo(-15, 15)
  }
  ctx.stroke()
  ctx.restore()
}
function moon(ctx, x, y, k) {
  if (k <= 0) return
  const s = E.outBack(clamp(k))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.shadowColor = 'rgba(0,0,0,.3)'
  ctx.shadowBlur = 20
  ctx.beginPath()
  ctx.arc(0, 0, 54, 0, Math.PI * 2)
  ctx.fillStyle = C.navy
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.beginPath()
  ctx.arc(0, 0, 30, 0, Math.PI * 2)
  ctx.fillStyle = '#FFE7A8'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(13, -9, 26, 0, Math.PI * 2)
  ctx.fillStyle = C.navy
  ctx.fill()
  ctx.restore()
}
export { background, screenOf, arcArrow, chip, check, endCard, sparkles, stopwatch, cross, moon }
