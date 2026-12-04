import { useMemo } from 'react'
import { Button } from '../../../../ui'
import { qrSvgFile, qrSvgPath } from '../qr/qr'

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Convertit le SVG en PNG 1024 px (pour un logiciel de mise en page qui n'accepte pas le SVG). */
function downloadPng(name: string, svg: string) {
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(img, 0, 0, 1024, 1024)
    canvas.toBlob((b) => b && download(name, b), 'image/png')
  }
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** Un QR code affiché, avec son adresse et les téléchargements SVG / PNG pour l'imprimeur. */
export function QrCard({ title, url, fileName }: { title: string; url: string; fileName: string }) {
  const { size, path } = useMemo(() => qrSvgPath(url), [url])
  return (
    <figure className="space-y-2 rounded-md border border-ligne bg-blanc p-3 text-center break-inside-avoid">
      <figcaption className="font-bold text-bleu">{title}</figcaption>
      <svg
        role="img"
        aria-label={`QR code vers ${url}`}
        viewBox={`0 0 ${size} ${size}`}
        className="mx-auto size-44"
        shapeRendering="crispEdges"
      >
        <rect width="100%" height="100%" className="fill-blanc" />
        <path d={path} className="fill-texte" />
      </svg>
      <p className="text-sm break-all text-gris">{url}</p>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <Button
          variant="secondary"
          onClick={() => download(`${fileName}.svg`, new Blob([qrSvgFile(url)], { type: 'image/svg+xml' }))}
        >
          SVG
        </Button>
        <Button variant="secondary" onClick={() => downloadPng(`${fileName}.png`, qrSvgFile(url))}>
          PNG
        </Button>
      </div>
    </figure>
  )
}
