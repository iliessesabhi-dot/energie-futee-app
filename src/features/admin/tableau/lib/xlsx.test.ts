import { describe, expect, it } from 'vitest'
import { buildXlsx, colName, crc32, escapeXml, excelSerial, sheetName } from './xlsx'

const dec = new TextDecoder()

/** Relit les fichiers d'une archive zip « stockée » (sans compression). */
function unzip(bytes: Uint8Array): Record<string, string> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const out: Record<string, string> = {}
  let p = 0
  while (dv.getUint32(p, true) === 0x04034b50) {
    const size = dv.getUint32(p + 18, true)
    const nameLen = dv.getUint16(p + 26, true)
    const name = dec.decode(bytes.subarray(p + 30, p + 30 + nameLen))
    const data = bytes.subarray(p + 30 + nameLen, p + 30 + nameLen + size)
    expect(crc32(data)).toBe(dv.getUint32(p + 14, true))
    out[name] = dec.decode(data)
    p += 30 + nameLen + size
  }
  return out
}

describe('xlsx', () => {
  it('calcule le CRC32 standard', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })

  it('nomme les colonnes comme Excel', () => {
    expect([0, 25, 26, 27, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA'])
  })

  it('nettoie les noms d’onglets', () => {
    expect(sheetName('a/b:c*?[d]')).toBe('a b c   d')
    expect(sheetName('x'.repeat(40))).toHaveLength(31)
    expect(sheetName('')).toBe('Feuille')
  })

  it('échappe le XML et retire les caractères interdits', () => {
    expect(escapeXml('a<b & "c"\u0001')).toBe('a&lt;b &amp; &quot;c&quot;')
  })

  it('convertit les dates en numéro de série', () => {
    expect(excelSerial(new Date(2026, 11, 4))).toBe(46360)
    expect(excelSerial(new Date(1900, 0, 1))).toBe(2)
  })

  it('produit une archive avec les parties attendues', () => {
    const files = unzip(
      buildXlsx([
        {
          name: 'Réponses',
          header: true,
          rows: [
            ['Date', 'Texte'],
            [new Date(2026, 11, 4), '=1+1 <danger>'],
            [null, 3],
          ],
        },
        { name: 'Réponses', rows: [['doublon']] },
      ]),
    )
    expect(Object.keys(files)).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
    ])
    expect(files['xl/workbook.xml']).toContain('name="Réponses"')
    expect(files['xl/workbook.xml']).toContain('name="Réponses 2"')
    const s1 = files['xl/worksheets/sheet1.xml']
    // Une cellule qui commence par « = » reste du texte, jamais une formule
    expect(s1).toContain('<c r="B2" t="inlineStr"><is><t xml:space="preserve">=1+1 &lt;danger&gt;</t></is></c>')
    expect(s1).not.toContain('<f>')
    expect(s1).toContain('<c r="A2" s="2"><v>46360</v></c>')
    expect(s1).toContain('<c r="B3"><v>3</v></c>')
    expect(s1).toContain('<autoFilter ref="A1:B3"/>')
    expect(s1).toContain('state="frozen"')
  })
})
