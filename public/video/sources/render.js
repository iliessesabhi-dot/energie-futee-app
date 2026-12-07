// node render.js <scene> : images 1080×1080 à 30 i/s dans frames-<scene>/
const { chromium } = require('playwright')
const fs = require('fs')
;(async () => {
  const sc = process.argv[2]
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 540, height: 540 }, deviceScaleFactor: 2 })
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto('file://' + __dirname + '/poses.html?render&scene=' + sc)
  const T = await p.evaluate(() => window.__DUR())
  const N = Math.round(T * 30)
  const dir = 'frames-' + sc
  fs.mkdirSync(dir, { recursive: true })
  for (let i = 0; i < N; i++) {
    await p.evaluate((t) => window.__draw(t), i / 30)
    await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.png` })
  }
  await b.close()
  console.log(sc, N, 'images', errs.length ? errs : 'sans erreur')
})()
