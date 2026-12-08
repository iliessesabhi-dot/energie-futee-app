// Bloc de prises coupe-veille : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Temps en beats (u), 1 beat = 0,625 s. 16 s = 25,6 beats.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
import { C, background, screenOf, chip, check, endCard, sparkles, moon } from './lib/ui.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, font, kf } = M

const HITS = [
  [0, 'veilles allumées', 'swell', { len: 0.6 }],
  [4, 'étape 1', 'pop', { pitch: 'A5' }],
  [6.5, 'prise murale', 'click'],
  [8, 'étape 2', 'pop', { pitch: 'C6' }],
  [9.6, 'télé', 'click'],
  [11.2, 'box', 'click'],
  [12.8, 'console', 'click'],
  [14, 'étape 3 : le soir', 'pop', { pitch: 'D6' }],
  [15.6, 'bouton', 'thud'],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const FY = -1.3
const WALLS = new THREE.Vector3(-1.75, -0.95, -0.47) // prise murale
const ST = new THREE.Vector3(-0.55, FY + 0.035, 0.55) // centre du bloc
const SOCK = [-0.17, 0.07, 0.31, 0.55].map((dx) => new THREE.Vector3(ST.x + dx - 0.12, ST.y + 0.035, ST.z))
const SWP = new THREE.Vector3(ST.x - 0.4, ST.y + 0.04, ST.z)

function roomSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(34)
  const lights = G.keyLights(scene, { key: 2.1, rim: 1.3, fill: 0.6, keyPos: [-3, 5, 5], rimPos: [4, 3, -2] })
  const amb = new THREE.HemisphereLight(0xffffff, 0x8a6a4a, 0.5)
  scene.add(amb)
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf7, roughness: 0.3, clearcoat: 0.4 })
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6d6bd, roughness: 0.95 })
  const wood = new THREE.MeshStandardMaterial({ color: 0xb07a4c, roughness: 0.6 })
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd3ac80, roughness: 0.7 })
  const black = new THREE.MeshPhysicalMaterial({ color: 0x1a1d21, roughness: 0.25, clearcoat: 0.6 })
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 })
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 })
  const darkCable = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6 })

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallMat)
  wall.position.set(0, 1, -0.5)
  scene.add(wall)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, FY, 2)
  scene.add(floor)
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 0.03), white)
  skirting.position.set(0, FY + 0.06, -0.49)
  scene.add(skirting)
  // prise murale française
  const wp = new THREE.Group()
  wp.position.copy(WALLS)
  scene.add(wp)
  wp.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.03), white))
  const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 40).rotateX(Math.PI / 2), holeMat)
  rec.position.z = 0.012
  wp.add(rec)
  // meuble télé + télé + box + console
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.6), wood)
  cab.position.set(0.45, FY + 0.3, -0.18)
  scene.add(cab)
  const tv = new THREE.Group()
  tv.position.set(0.45, FY + 0.6, -0.3)
  scene.add(tv)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 0.05), black)
  frame.position.y = 0.62
  tv.add(frame)
  const scrTex = G.canvasTexture(512, 300)
  scrTex.draw((c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#3f8fd0')
    g.addColorStop(1, '#9fd8f0')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(255,255,255,.5)'
    c.beginPath()
    c.arc(w * 0.7, h * 0.35, 40, 0, 7)
    c.fill()
    c.fillStyle = '#2f7a4a'
    c.beginPath()
    c.moveTo(0, h)
    c.lineTo(w * 0.35, h * 0.55)
    c.lineTo(w * 0.6, h * 0.8)
    c.lineTo(w, h * 0.5)
    c.lineTo(w, h)
    c.fill()
  })
  const screenMat = new THREE.MeshBasicMaterial({ map: scrTex, transparent: true })
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), screenMat)
  scr.position.set(0, 0.62, 0.027)
  tv.add(scr)
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.2), black)
  foot.position.y = 0.015
  tv.add(foot)
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), black)
  neck.position.y = 0.08
  tv.add(neck)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.26), white)
  box.position.set(-0.45, FY + 0.645, 0.0)
  scene.add(box)
  const con = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), black)
  con.position.set(1.3, FY + 0.64, 0.0)
  scene.add(con)
  // voyants de veille (rouges)
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f })
  const leds = [
    [0.45 + 0.75, FY + 0.6 + 0.15, -0.27],
    [-0.55, FY + 0.645, 0.131],
    [-0.45, FY + 0.645, 0.131],
    [1.42, FY + 0.64, 0.151],
  ].map((p) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), ledMat)
    m.position.set(...p)
    scene.add(m)
    return m
  })

  // bloc 4 prises
  const strip = new THREE.Group()
  scene.add(strip)
  const sb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.19), white)
  strip.add(sb)
  SOCK.forEach((p) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 32), holeMat)
    r.position.set(p.x - ST.x, 0.032, 0)
    strip.add(r)
  })
  const swMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0201a,
    roughness: 0.25,
    clearcoat: 0.8,
    emissive: 0xff2a1a,
    emissiveIntensity: 0,
  })
  const swb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.12), swMat)
  swb.position.set(SWP.x - ST.x, 0.045, 0)
  strip.add(swb)
  // fiches : 0 = bloc → mur, 1 = télé, 2 = box, 3 = console
  const plugGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.11, 24)
  const plugs = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(plugGeo, i === 3 || i === 1 ? black : white)
    scene.add(m)
    return m
  })
  const cables = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), i === 3 || i === 1 ? darkCable : cableMat)
    scene.add(m)
    return m
  })
  const SRC = [
    null,
    new THREE.Vector3(0.45, FY + 0.62, -0.45),
    new THREE.Vector3(-0.45, FY + 0.64, -0.14),
    new THREE.Vector3(1.3, FY + 0.64, -0.16),
  ]
  const setCable = (i, pts) => {
    cables[i].geometry.dispose()
    cables[i].geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.014, 8, false)
  }

  const lightsBase = scene.children.filter((o) => o.isLight).map((l) => [l, l.intensity])

  return {
    scene,
    camera: cam,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [0.6, -0.2, 3.6, 0.2, -0.75, 0]],
          [3.6, [0.3, -0.3, 3.4, 0.1, -0.8, 0]],
          [4.4, [-1.0, -0.45, 2.3, -1.2, -1.1, 0]],
          [7.6, [-1.1, -0.5, 2.2, -1.25, -1.1, 0]],
          [8.4, [-0.3, -0.35, 2.3, -0.35, -1.15, 0.35]],
          [13.4, [-0.2, -0.3, 2.35, -0.3, -1.15, 0.35]],
          [14.6, [-0.7, -0.75, 1.25, -0.95, -1.25, 0.5]],
          [16.2, [-0.7, -0.75, 1.3, -0.95, -1.25, 0.5]],
          [17.4, [-0.3, -0.3, 3.2, -0.45, -0.95, 0.2]],
          [25.6, [-0.2, -0.25, 3.5, -0.4, -0.9, 0.2]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])

      // le bloc arrive (4.2), sa fiche va au mur (5-6.5)
      const sIn = springU(u, 4.2, SPRING.gentle)
      strip.visible = u > 4.2
      strip.position.set(ST.x, ST.y + (1 - clamp(sIn)) * 0.6, ST.z)
      strip.scale.setScalar(Math.max(sIn, 0.001))
      const pw = E.inOutCubic(prog(u, 5, 6.5))
      const end = new THREE.Vector3(ST.x - 0.5, ST.y, ST.z)
      const p0a = new THREE.Vector3(ST.x - 0.75, FY + 0.06, ST.z + 0.1),
        p0b = WALLS.clone().add(new THREE.Vector3(0, 0, 0.09))
      const p0 = p0a.clone().lerp(p0b, pw)
      p0.y += Math.sin(pw * Math.PI) * 0.25
      plugs[0].visible = cables[0].visible = u > 4.6
      plugs[0].position.copy(p0)
      plugs[0].rotation.set(lerp(0, Math.PI / 2, pw), 0, lerp(Math.PI / 2, 0, pw))
      if (u > 4.6)
        setCable(0, [
          end,
          new THREE.Vector3(ST.x - 0.7, FY + 0.02, ST.z),
          new THREE.Vector3(lerp(ST.x - 0.85, -1.75, pw), FY + 0.02, lerp(ST.z, 0.0, pw)),
          p0.clone().add(new THREE.Vector3(0, -0.02, lerp(0, 0.06, pw))),
        ])
      const powered = u > 6.5
      // fiches des appareils : 8.4-9.6, 10-11.2, 11.6-12.8
      const T = [null, [8.4, 9.6], [10, 11.2], [11.6, 12.8]]
      for (let i = 1; i <= 3; i++) {
        const k = E.inOutCubic(prog(u, T[i][0], T[i][1]))
        plugs[i].visible = cables[i].visible = u > T[i][0] - 0.3
        if (!plugs[i].visible) continue
        const dst = SOCK[i - 1].clone().add(new THREE.Vector3(0, 0.05, 0))
        const start = new THREE.Vector3(SRC[i].x * 0.6 - 0.2, FY + 0.06, 0.25 + i * 0.06)
        const p = start.clone().lerp(dst, k)
        p.y += Math.sin(k * Math.PI) * 0.35 + (1 - k) * 0.0
        plugs[i].position.copy(p)
        plugs[i].rotation.set(0, 0, lerp(Math.PI / 2, 0, k))
        plugs[i].scale.setScalar(Math.max(E.outBack(prog(u, T[i][0] - 0.3, T[i][0])), 0.001))
        const mid = SRC[i].clone().add(p).multiplyScalar(0.5)
        mid.y = FY + 0.02
        setCable(i, [
          SRC[i],
          new THREE.Vector3(SRC[i].x, FY + 0.03, SRC[i].z + 0.25),
          mid,
          p.clone().add(new THREE.Vector3(0, 0.07, 0)),
        ])
      }
      // le soir : bouton pressé (15.6), tout s'éteint
      const night = E.inOutCubic(prog(u, 14, 14.8))
      const press = u > 15.6 ? 1 : 0
      swb.position.y = 0.045 - E.outCubic(prog(u, 15.5, 15.7)) * 0.02 + E.inCubic(prog(u, 15.7, 15.9)) * 0.012
      swMat.emissiveIntensity = powered && !press ? 1.2 : 0
      const ledOn = u < 15.7
      leds.forEach((l) => {
        l.visible = ledOn && Math.sin(t * 5 + l.position.x * 9) > -0.6
      })
      screenMat.opacity = 1 - E.inOutCubic(prog(u, 15.7, 16.0))
      lightsBase.forEach(([l, i]) => {
        l.intensity = i * (1 - 0.55 * night)
      })
    },
  }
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
    const night = E.inOutCubic(prog(u, 14, 14.8)) * (u < 21.6 ? 1 : 0)
    if (night > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'multiply'
      ctx.fillStyle = `rgba(70,90,140,${0.55 * night})`
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
    }
    // halo rouge du bouton allumé
    if (u > 6.5 && u < 15.65) {
      const [x, y] = screenOf(SET.camera, SWP)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const g = ctx.createRadialGradient(x, y, 0, x, y, 90)
      g.addColorStop(0, 'rgba(255,60,40,.45)')
      g.addColorStop(1, 'rgba(255,60,40,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - 90, y - 90, 180, 180)
      ctx.restore()
    }
    if (u > 6.5 && u < 7.6) {
      const [x, y] = screenOf(SET.camera, WALLS)
      sparkles(
        ctx,
        [
          [x - 70, y - 50],
          [x + 70, y - 40],
        ],
        u,
        6.55,
      )
    }
    moon(ctx, W - 150, 150, Math.min(prog(u, 14.2, 14.7), 1 - prog(u, 19.2, 19.5)))
    const step = u < 8 ? 1 : u < 14 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
