// node render.js <scene> [sortie.mp4] : rend la scène en 1080 × 1080, 30 i/s, sans son
const { chromium } = require('playwright')
const fs = require('fs')
const { execSync } = require('child_process')
const path = require('path')
;(async () => {
  const sc = process.argv[2],
    out = process.argv[3] || sc + '.mp4'
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 540, height: 540 }, deviceScaleFactor: 2 })
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto('file://' + path.join(__dirname, 'poses.html') + '?render&scene=' + sc)
  await p.evaluate(() => document.fonts.ready)
  const T = await p.evaluate(() => window.__DUR())
  const N = Math.round(T * 30)
  const dir = path.join(__dirname, 'frames-' + sc)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir)
  for (let i = 0; i < N; i++) {
    await p.evaluate((t) => window.__draw(t), i / 30)
    await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.png` })
  }
  await b.close()
  execSync(
    `ffmpeg -loglevel error -y -framerate 30 -i ${dir}/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 21 -maxrate 1200k -bufsize 2400k -preset slow -an -movflags +faststart ${out}`,
  )
  console.log(sc, N, 'images', fs.statSync(out).size, 'octets', errs.length ? errs : 'sans erreur')
})()
