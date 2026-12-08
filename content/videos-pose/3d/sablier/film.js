// Sablier de douche : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Temps en beats (u), 1 beat = 0,625 s. 16 s = 25,6 beats.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
import { C, background, screenOf, chip, check, endCard, sparkles } from './lib/ui.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, kf } = M

const HITS = [
  [0, 'douche', 'swell', { len: 0.6 }],
  [4, 'étape 1', 'pop', { pitch: 'A5' }],
  [4.4, 'éponge', 'tick'],
  [7.4, 'propre', 'bell', { pitch: 'A6' }],
  [8, 'étape 2', 'pop', { pitch: 'C6' }],
  [9.4, 'goutte', 'tok', { pitch: 'E6' }],
  [11.6, 'ventouse', 'thud'],
  [14, 'étape 3', 'pop', { pitch: 'D6' }],
  [14.6, 'eau', 'swell', { len: 0.5 }],
  [15.6, 'retourné', 'whoosh', { len: 0.3 }],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const WZ = -0.5 // mur carrelé
const SP = new THREE.Vector3(0.45, 0.25, WZ) // emplacement du sablier
const HEAD = new THREE.Vector3(-0.55, 1.05, -0.2) // pomme de douche

function tiles() {
  const tex = G.canvasTexture(1024, 1024)
  tex.draw((c, w, h) => {
    c.fillStyle = '#8fb9c6'
    c.fillRect(0, 0, w, h)
    const n = 6,
      s = w / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = 0.96 + M.hash01(i * 7 + j, 3) * 0.06
        c.fillStyle = `rgb(${(200 * k) | 0},${(226 * k) | 0},${(234 * k) | 0})`
        c.fillRect(i * s + 4, j * s + 4, s - 8, s - 8)
      }
  })
  tex.texture = tex
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function showerSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(32)
  G.keyLights(scene, { key: 2.1, rim: 1.4, fill: 0.6, keyPos: [-3, 5, 5], rimPos: [4, 3, -2] })
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, metalness: 1, roughness: 0.08 })
  const grey = new THREE.MeshPhysicalMaterial({ color: 0xa9adb1, metalness: 0.4, roughness: 0.35, clearcoat: 0.6 })
  const glassM = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transparent: true,
    opacity: 0.3,
    clearcoat: 1,
    depthWrite: false,
  })
  const sand = new THREE.MeshStandardMaterial({ color: 0xf0b860, roughness: 0.9 })
  const cupM = new THREE.MeshPhysicalMaterial({
    color: 0xc9d3d8,
    roughness: 0.15,
    transparent: true,
    opacity: 0.9,
    clearcoat: 1,
  })
  const water = new THREE.MeshStandardMaterial({ color: 0x5fb0e8, transparent: true, opacity: 0.7, roughness: 0.1 })

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 6),
    new THREE.MeshStandardMaterial({ map: tiles(), roughness: 0.25 }),
  )
  wall.position.set(0, 0.5, WZ)
  scene.add(wall)
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.1, 3),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 }),
  )
  tray.position.set(0, -1.35, 1)
  scene.add(tray)
  // pomme de douche + barre
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 16), chrome)
  bar.position.set(-0.55, 0.1, WZ + 0.08)
  scene.add(bar)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 16), chrome)
  arm.rotation.x = Math.PI / 2
  arm.position.set(-0.55, 1.15, -0.33)
  scene.add(arm)
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.08, 40), chrome)
  head.position.copy(HEAD)
  head.rotation.x = 0.35
  scene.add(head)
  // saletés sur le carrelage
  const DN = 30,
    dirt = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 16),
      new THREE.MeshStandardMaterial({ color: 0xb9b08e, roughness: 1, transparent: true, opacity: 0.85 }),
      DN,
    )
  dirt.frustumCulled = false
  scene.add(dirt)
  // éponge
  const sponge = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 1 }),
  )
  scene.add(sponge)
  const scrub = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x2f9a5a, roughness: 1 }),
  )
  scrub.position.z = -0.06
  sponge.add(scrub)
  // sablier : deux embouts gris, verre, sable, ventouse sur le côté
  const hg = new THREE.Group()
  scene.add(hg)
  const inner = new THREE.Group()
  hg.add(inner)
  ;[0.3, -0.3].forEach((y) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40), grey)
    cap.position.y = y
    inner.add(cap)
  })
  const prof = []
  for (let i = 0; i <= 30; i++) {
    const y = -0.275 + (i / 30) * 0.55,
      k = Math.abs(y) / 0.275
    prof.push(new THREE.Vector2(0.025 + 0.085 * Math.pow(k, 0.7), y))
  }
  inner.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), glassM))
  const coneTop = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 32), sand)
  inner.add(coneTop)
  const pileBot = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 32), sand)
  inner.add(pileBot)
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 8), sand)
  inner.add(thread)
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.6), cupM)
  cup.rotation.x = -Math.PI / 2
  scene.add(cup)
  const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 16), grey)
  cupStem.rotation.x = Math.PI / 2
  scene.add(cupStem)
  const drop = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x8cc8f0, transparent: true, opacity: 0.85, clearcoat: 1 }),
  )
  scene.add(drop)
  // eau de la douche
  const NW = 40,
    streams = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), water, NW)
  streams.frustumCulled = false
  scene.add(streams)

  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s3 = new THREE.Vector3()
  const hide = new THREE.Matrix4().makeScale(0, 0, 0)
  const R = (i, k) => M.hash01(i, k)

  return {
    scene,
    camera: cam,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [0.3, 0.45, 4.2, 0, 0.35, WZ]],
          [3.6, [0.2, 0.45, 4.0, 0, 0.35, WZ]],
          [4.4, [0.6, 0.3, 2.3, 0.45, 0.25, WZ]],
          [7.6, [0.55, 0.3, 2.2, 0.45, 0.25, WZ]],
          [8.6, [1.0, 0.35, 1.9, 0.5, 0.25, WZ]],
          [13.4, [0.9, 0.3, 1.8, 0.45, 0.25, WZ]],
          [14.4, [0.1, 0.45, 3.6, 0, 0.35, WZ]],
          [15.2, [0.25, 0.45, 3.2, 0.1, 0.35, WZ]],
          [16.4, [0.45, 0.3, 2.0, 0.4, 0.25, WZ]],
          [19, [0.45, 0.3, 1.9, 0.45, 0.25, WZ]],
          [25.6, [0.4, 0.35, 2.4, 0.4, 0.3, WZ]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])

      // étape 1 : éponge (4.4-7.4) qui efface les saletés
      const wipe = prog(u, 4.4, 7.4)
      sponge.visible = u > 4.1 && u < 8
      const sIn = E.outBack(prog(u, 4.1, 4.5)) - E.inCubic(prog(u, 7.4, 8))
      const sx = SP.x + Math.sin(wipe * Math.PI * 5) * 0.32,
        sy = SP.y + 0.3 - wipe * 0.6
      sponge.position.set(sx + (1 - sIn) * 0.8, sy, WZ + 0.07)
      sponge.rotation.z = Math.sin(wipe * Math.PI * 5) * 0.2
      for (let i = 0; i < DN; i++) {
        const x = SP.x + (R(i, 1) - 0.5) * 0.7,
          y = SP.y + (R(i, 2) - 0.5) * 0.65
        const gone = u > 4.4 && (y > sy - 0.05 && u < 7.4 ? false : u >= 7.4 || y > sy)
        if (gone) {
          dirt.setMatrixAt(i, hide)
          continue
        }
        m4.compose(v.set(x, y, WZ + 0.004), q.identity(), s3.setScalar(0.012 + R(i, 3) * 0.02))
        dirt.setMatrixAt(i, m4)
      }
      dirt.instanceMatrix.needsUpdate = true

      // étape 2 : sablier arrive (8.2), goutte sur la ventouse (8.9-9.4), pressé au mur (10.4-11.6)
      const hin = springU(u, 8.2, SPRING.gentle)
      const push = E.inOutCubic(prog(u, 10.4, 11.4))
      const zFree = WZ + 0.75,
        zWall = WZ + 0.3
      const press = u > 11.4 ? 1 - 0.1 * Math.abs(wobble((u - 11.4) * 0.625, 3, 6)) : 1
      hg.visible = u > 8.1
      hg.position.set(SP.x + (1 - clamp(hin)) * 0.9, SP.y, lerp(zFree, zWall, push))
      hg.rotation.y = lerp(-0.6, 0, E.inOutCubic(prog(u, 9.6, 10.4)))
      cup.visible = hg.visible
      cupStem.visible = false
      const back = hg.position.clone()
      back.z -= 0.17
      cupStem.position
        .copy(hg.position)
        .add(new THREE.Vector3(0, 0, -0.16).applyAxisAngle(new THREE.Vector3(0, 1, 0), hg.rotation.y))
      cup.position
        .copy(hg.position)
        .add(new THREE.Vector3(0, 0, -0.26).applyAxisAngle(new THREE.Vector3(0, 1, 0), hg.rotation.y))
      cup.rotation.set(-Math.PI / 2, 0, 0)
      cup.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), hg.rotation.y)
      cup.scale.set(1 / press, 1 / press, press)
      drop.visible = u > 8.9 && u < 9.45
      const dp = prog(u, 8.9, 9.4)
      drop.position.copy(cup.position).add(new THREE.Vector3(0, 0.45 - dp * dp * 0.45, -0.02))

      // étape 3 : eau (14.6), sablier retourné (15.4-16.2), le sable coule (16.2-19.4)
      const flip = E.inOutCubic(prog(u, 15.4, 16.2))
      inner.rotation.z = flip * Math.PI
      const flow = prog(u, 16.2, 21.5)
      // avant retournement : tout le sable en bas (y local -), après : il part du haut (local -, puisque retourné) vers le bas (local +)
      const full = 1 - flow
      coneTop.scale.setScalar(Math.max(Math.cbrt(full), 0.001))
      coneTop.position.y = -0.275 + 0.1 * Math.cbrt(full)
      pileBot.position.y = 0.275 - 0.1 * Math.cbrt(flow)
      pileBot.rotation.x = Math.PI
      pileBot.scale.setScalar(Math.max(Math.cbrt(flow), 0.001))
      thread.visible = flow > 0 && flow < 1
      thread.scale.y = 0.4
      thread.position.y = 0.0
      const wOn = Math.max(E.outCubic(prog(u, 14.6, 15.0)), 1 - prog(u, 3.4, 3.9))
      for (let i = 0; i < NW; i++) {
        if (wOn <= 0) {
          streams.setMatrixAt(i, hide)
          continue
        }
        const a = R(i, 5) * Math.PI * 2,
          r = R(i, 6) * 0.16,
          ph = (t * 1.6 + R(i, 7)) % 1
        const x = HEAD.x + Math.cos(a) * r + ph * 0.45,
          z = HEAD.z + Math.sin(a) * r * 0.6 + ph * 0.5
        const y = HEAD.y - 0.06 - ph * 2.6
        m4.compose(v.set(x, y, z), q.identity(), s3.set(1, 0.4 * wOn, 1))
        streams.setMatrixAt(i, m4)
      }
      streams.instanceMatrix.needsUpdate = true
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
    await G.initGL({ exposure: 0.78 })
    SET = showerSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    if (u > 7.3 && u < 8.4) {
      const [x, y] = screenOf(SET.camera, SP)
      sparkles(
        ctx,
        [
          [x - 150, y - 80],
          [x + 140, y - 40],
          [x, y + 110],
        ],
        u,
        7.4,
      )
    }
    // flèche de retournement
    const k = Math.min(prog(u, 15.2, 15.6), 1 - prog(u, 16.2, 16.6))
    if (k > 0) {
      const [x, y] = screenOf(SET.camera, SP.clone().add(new THREE.Vector3(0, 0, 0.2)))
      ctx.save()
      ctx.globalAlpha = k
      ctx.strokeStyle = C.orange
      ctx.fillStyle = C.orange
      ctx.lineWidth = 12
      ctx.lineCap = 'round'
      const a0 = -Math.PI * 0.6,
        a1 = a0 + Math.PI * 1.1 * E.outCubic(k)
      ctx.beginPath()
      ctx.arc(x, y, 230, a0, a1)
      ctx.stroke()
      const ex = x + 230 * Math.cos(a1),
        ey = y + 230 * Math.sin(a1),
        tx = -Math.sin(a1),
        ty = Math.cos(a1)
      ctx.beginPath()
      ctx.moveTo(ex + tx * 28, ey + ty * 28)
      ctx.lineTo(ex - ty * 20, ey + tx * 20)
      ctx.lineTo(ex + ty * 20, ey - tx * 20)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    const step = u < 8 ? 1 : u < 14 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
