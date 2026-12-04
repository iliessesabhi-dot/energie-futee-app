import { describe, expect, it } from 'vitest'
import { qrSvgFile, qrSvgPath, qrUrls } from './qr'
import { Ecc, QrCode } from './qrcodegen'

describe('QR codes', () => {
  it('construit les deux adresses du partenaire', () => {
    expect(qrUrls('https://energie-futee-app.vercel.app/', 'mulhouse')).toEqual({
      kit: 'https://energie-futee-app.vercel.app/b/mulhouse',
      survey: 'https://energie-futee-app.vercel.app/q/mulhouse',
    })
  })

  it('encode une adresse courte dans un petit QR lisible', () => {
    const qr = QrCode.encodeText('https://energie-futee-app.vercel.app/b/mulhouse', Ecc.MEDIUM)
    expect(qr.version).toBeLessThanOrEqual(4)
    // motif de repérage en haut à gauche : coin sombre, anneau clair au centre du carré 7x7
    expect(qr.getModule(0, 0)).toBe(true)
    expect(qr.getModule(1, 1)).toBe(false)
    expect(qr.getModule(3, 3)).toBe(true)
  })

  it('produit un SVG avec marge de 4 modules', () => {
    const { size, path } = qrSvgPath('https://exemple.org/q/mulhouse')
    expect(size).toBeGreaterThanOrEqual(21 + 8)
    expect(path.startsWith('M4,4h1v1h-1z')).toBe(true)
    expect(qrSvgFile('x')).toMatch(/^<svg xmlns/)
  })
})
