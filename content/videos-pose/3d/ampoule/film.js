// Ampoule LED : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Temps en beats (u), 1 beat = 0,625 s. 16 s = 25,6 beats.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
import { C, background, screenOf, arcArrow, chip, check, endCard, sparkles, stopwatch } from './lib/ui.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, font, kf } = M

const HITS = [
  [0, 'ampoule chaude', 'swell', { len: 0.6 }],
  [4, 'étape 1', 'pop', { pitch: 'A5' }],
  [4.8, 'interrupteur', 'click'],
  [8, 'étape 2', 'pop', { pitch: 'C6' }],
  [10.8, 'ancienne posée', 'tok', { pitch: 'E5' }],
  [13.4, 'nouvelle vissée', 'click'],
  [14, 'étape 3', 'pop', { pitch: 'D6' }],
  [16, 'dans le bac', 'thud'],
  [17.6, 'lumière', 'swell', { len: 0.5 }],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const S = new THREE.Vector3(0, 1.2, 0) // bas de la douille
const SW = new THREE.Vector3(1.25, 0.35, -0.46) // interrupteur
const BOX = new THREE.Vector3(-1.05, -1.0, 0.3) // bac de collecte
const PARK = new THREE.Vector3(-0.75, 0.55, 0.1) // ancienne ampoule posée en attente

function bulbGeo(r = 0.26) {
  const pts = [new THREE.Vector2(0.0001, -0.3 - r)]
  for (let i = 1; i <= 40; i++) {
    const a = -Math.PI / 2 + (i / 40) * (Math.PI / 2 + 1.08)
    pts.push(new THREE.Vector2(Math.cos(a) * r, -0.3 + Math.sin(a) * r))
  }
  for (let i = 1; i <= 8; i++) {
    const k = i / 8,
      a0 = pts[pts.length - 1]
    pts.push(new THREE.Vector2(lerp(a0.x, 0.078, k * 0.6), lerp(a0.y, 0.0, k * 0.5)))
  }
  pts.push(new THREE.Vector2(0.078, 0.0))
  return new THREE.LatheGeometry(pts, 64)
}
function screwBase(metal) {
  const g = new THREE.Group()
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.13, 48), metal)
  core.position.y = 0.065
  g.add(core)
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 8, 48), metal)
    t.rotation.x = Math.PI / 2
    t.position.y = 0.02 + i * 0.03
    g.add(t)
  }
  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 0.02, 24),
    new THREE.MeshStandardMaterial({ color: 0x222222 }),
  )
  tip.position.y = 0.14
  g.add(tip)
  return g
}
function recycleTex() {
  const tex = G.canvasTexture(512, 512)
  tex.draw((c, w, h) => {
    c.fillStyle = '#2F9A5A'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.strokeStyle = '#fff'
    c.fillStyle = '#fff'
    c.lineWidth = 34
    c.lineCap = 'round'
    for (let k = 0; k < 3; k++) {
      c.save()
      c.rotate((k * Math.PI * 2) / 3)
      c.beginPath()
      c.arc(0, 0, 130, -Math.PI * 0.42, Math.PI * 0.05)
      c.stroke()
      const a = Math.PI * 0.05,
        x = Math.cos(a) * 130,
        y = Math.sin(a) * 130
      c.translate(x, y)
      c.rotate(a + Math.PI / 2)
      c.beginPath()
      c.moveTo(34, 0)
      c.lineTo(-22, -36)
      c.lineTo(-22, 36)
      c.closePath()
      c.fill()
      c.restore()
    }
  })
  return tex
}

function roomSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(32)
  G.keyLights(scene, { key: 2.0, rim: 1.3, fill: 0.6, keyPos: [-3, 5, 5], rimPos: [4, 3, -2] })
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9dcc6, roughness: 0.95 })
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf7, roughness: 0.3, clearcoat: 0.4 })
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xd9dde0, metalness: 1, roughness: 0.25 })
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.8 })
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xc89a6a, roughness: 0.7 })

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), wallMat)
  wall.position.set(0, 0.5, -0.5)
  scene.add(wall)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, -1.3, 2)
  scene.add(floor)
  // douille + fil
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3, 12), cordMat)
  cord.position.set(0, S.y + 0.3 + 1.5, 0)
  scene.add(cord)
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.3, 48), white)
  sock.position.set(0, S.y + 0.15, 0)
  scene.add(sock)
  const sockRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 12, 48), white)
  sockRing.rotation.x = Math.PI / 2
  sockRing.position.set(0, S.y + 0.01, 0)
  scene.add(sockRing)
  // interrupteur
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.03), white)
  plate.position.copy(SW)
  scene.add(plate)
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.05), white)
  rocker.position.copy(SW).add(new THREE.Vector3(0, 0, 0.03))
  scene.add(rocker)
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.022, 20), new THREE.MeshBasicMaterial({ color: 0xe2621b }))
  dot.position.set(0, 0.08, 0.027)
  rocker.add(dot)
  // bac de collecte
  const box = new THREE.Group()
  box.position.copy(BOX)
  scene.add(box)
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x2f9a5a, roughness: 0.6 })
  const front = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.6, 0.02),
    new THREE.MeshStandardMaterial({ map: recycleTex(), roughness: 0.6 }),
  )
  front.position.set(0, 0, 0.25)
  box.add(front)
  ;[
    [0, 0, -0.25, 0.7, 0.6, 0.02],
    [-0.34, 0, 0, 0.02, 0.6, 0.5],
    [0.34, 0, 0, 0.02, 0.6, 0.5],
    [0, -0.3, 0, 0.7, 0.02, 0.5],
  ].forEach(([x, y, z, a, b, c]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), boxMat)
    m.position.set(x, y, z)
    box.add(m)
  })
  box.position.y = BOX.y

  // ancienne ampoule (opale, chaude) et nouvelle LED filament (verre clair)
  const oldGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf3ead8,
    roughness: 0.4,
    emissive: 0xffb347,
    emissiveIntensity: 0,
  })
  const oldB = new THREE.Group()
  scene.add(oldB)
  oldB.add(new THREE.Mesh(bulbGeo(), oldGlass))
  oldB.add(screwBase(metal))
  const newGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1,
    envMapIntensity: 1.5,
    depthWrite: false,
  })
  const filMat = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff8a1e, emissiveIntensity: 0 })
  const newB = new THREE.Group()
  scene.add(newB)
  newB.add(screwBase(metal))
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.03, 0.16, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }),
  )
  stem.position.y = -0.09
  newB.add(stem)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4,
      f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8), filMat)
    f.position.set(Math.cos(a) * 0.06, -0.27, Math.sin(a) * 0.06)
    f.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2)
    newB.add(f)
  }
  const glassN = new THREE.Mesh(bulbGeo(), newGlass)
  newB.add(glassN)
  const lamp = new THREE.PointLight(0xffc27a, 0, 6, 1.4)
  scene.add(lamp)

  return {
    scene,
    camera: cam,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [0.5, 0.55, 3.0, 0.15, 0.85, 0]],
          [3.6, [0.4, 0.6, 2.7, 0.15, 0.85, 0]],
          [4.4, [1.0, 0.5, 0.8, 1.25, 0.35, -0.46]],
          [5.6, [1.0, 0.5, 0.85, 1.25, 0.35, -0.46]],
          [6.8, [0.35, 0.7, 2.2, 0, 0.85, 0]],
          [10.2, [0.1, 0.65, 2.3, -0.2, 0.8, 0]],
          [13.6, [0.15, 0.7, 2.2, -0.1, 0.85, 0]],
          [15, [-0.4, 0.1, 3.4, -0.7, -0.2, 0]],
          [16.4, [-0.5, 0.0, 3.4, -0.7, -0.3, 0]],
          [17.2, [1.0, 0.5, 0.85, 1.25, 0.35, -0.46]],
          [18.2, [0.5, 0.6, 2.8, 0.2, 0.75, 0]],
          [25.6, [0.6, 0.65, 3.2, 0.2, 0.8, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])

      const off = E.inOutCubic(prog(u, 4.6, 4.9)),
        on2 = E.inOutCubic(prog(u, 17.4, 17.7))
      rocker.rotation.x = lerp(-0.22, 0.22, off) - 0.44 * on2
      // ancienne : allumée puis refroidit ; dévissée 8.3-10 ; posée 10-10.8 ; vers le bac 14.2-16
      const glowOld = 1 - E.inOutCubic(prog(u, 4.8, 5.4))
      oldGlass.emissiveIntensity = 0.8 * glowOld
      const uns = E.inOutSine(prog(u, 8.3, 10))
      const park = E.inOutCubic(prog(u, 10, 10.8))
      const fly = prog(u, 14.2, 16)
      const atSock = new THREE.Vector3(0, S.y - 0.15 - uns * 0.1, 0)
      const p = atSock.clone().lerp(PARK, park)
      if (fly > 0) {
        const f = E.inOutCubic(fly)
        p.copy(PARK).lerp(new THREE.Vector3(BOX.x, BOX.y + 0.05, BOX.z), f)
        p.y += Math.sin(f * Math.PI) * 0.5
      }
      oldB.visible = u < 16.2
      oldB.position.copy(p)
      oldB.rotation.set(0, -uns * Math.PI * 4, fly > 0 ? E.inOutCubic(fly) * 2.5 : park * 0.3)
      oldB.position.y += 0.15 // le culot est au-dessus de l'origine du groupe
      oldB.position.y -= 0.15
      // le bac fait un petit saut quand l'ampoule tombe dedans
      const hop = u > 16 ? 0.06 * Math.abs(Math.sin((u - 16) * 5)) * Math.exp(-(u - 16) * 3) : 0
      box.position.y = BOX.y + hop
      // nouvelle : monte 10.6-11.6, vissée 11.8-13.4
      const rise = E.outCubic(prog(u, 10.6, 11.6)),
        scr = E.inOutSine(prog(u, 11.8, 13.4))
      newB.visible = u > 10.5
      newB.position.set(0, lerp(-0.5, S.y - 0.25, rise) + scr * 0.1, 0)
      newB.rotation.y = scr * Math.PI * 4
      const glowNew = E.inOutCubic(prog(u, 17.6, 18.2))
      filMat.emissiveIntensity = 2.4 * glowNew
      lamp.position.set(0, S.y - 0.3, 0.2)
      lamp.intensity = 2.2 * glowOld * (u < 8 ? 1 : 0) + 2.6 * glowNew
    },
    oldGlow: (u) => (u < 8 ? 1 - E.inOutCubic(prog(u, 4.8, 5.4)) : 0),
    newGlow: (u) => E.inOutCubic(prog(u, 17.6, 18.2)),
  }
}

function glow(ctx, x, y, r, k, col) {
  if (k <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${col},${0.3 * k})`)
  g.addColorStop(0.4, `rgba(${col},${0.1 * k})`)
  g.addColorStop(1, `rgba(${col},0)`)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
  ctx.restore()
}
function heat(ctx, x, y, k, t) {
  if (k <= 0.01) return
  ctx.save()
  ctx.globalAlpha = k * 0.8
  ctx.strokeStyle = C.orange
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath()
    for (let s = 0; s <= 20; s++) {
      const yy = y - s * 7,
        xx = x + i * 70 + Math.sin(s * 0.6 - t * 6 + i) * 10
      s ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy)
    }
    ctx.stroke()
  }
  ctx.restore()
}

let SET = null
M.film({
  fonts: [font(46, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  hits: HITS,
  samples: 6,
  async init() {
    await G.initGL({ exposure: 0.85 })
    SET = roomSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    const nb = SET.scene.children.find(() => false)
    // halo des ampoules
    const [ox, oy] = screenOf(SET.camera, new THREE.Vector3(0, S.y - 0.3, 0))
    glow(ctx, ox, oy, 380, SET.oldGlow(u), '255,190,90')
    glow(ctx, ox, oy, 460, SET.newGlow(u), '255,200,120')
    // chaleur au-dessus de l'ancienne ampoule (côté, pour rester visible)
    heat(ctx, ox + 190, oy + 40, (1 - prog(u, 5.2, 7.4)) * (u < 8 ? 1 : 0), t)
    stopwatch(ctx, W - 160, 300, prog(u, 5.4, 7.6), Math.min(prog(u, 5.3, 5.6), 1 - prog(u, 7.6, 7.9)))
    arcArrow(ctx, ox, oy - 40, 140, 46, -1, Math.min(prog(u, 8.3, 8.8), 1 - prog(u, 9.6, 10)), u)
    arcArrow(ctx, ox, oy - 40, 140, 46, 1, Math.min(prog(u, 11.8, 12.3), 1 - prog(u, 13, 13.4)), u)
    if (u > 16 && u < 17.2) {
      const [bx, by] = screenOf(SET.camera, BOX.clone().add(new THREE.Vector3(0, 0.35, 0.2)))
      sparkles(
        ctx,
        [
          [bx - 90, by],
          [bx, by - 50],
          [bx + 90, by],
        ],
        u,
        16.05,
      )
    }
    // impulsion sur l'interrupteur
    ;[4.75, 17.55].forEach((u0) => {
      const k = prog(u, u0, u0 + 0.9)
      if (k <= 0 || k >= 1) return
      const [sx, sy] = screenOf(SET.camera, SW)
      ctx.save()
      ctx.globalAlpha = 1 - k
      ctx.strokeStyle = C.orange
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.arc(sx, sy, 60 + k * 120, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    })
    const step = u < 8 ? 1 : u < 14 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
