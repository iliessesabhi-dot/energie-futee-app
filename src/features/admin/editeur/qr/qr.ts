// QR codes des partenaires : QR n°1 collé sur le kit (/b/<code>), QR n°2 pour le suivi à 3 mois (/q/<code>).
import { QR_KIT_PATH, QR_SURVEY_PATH } from '../../../../types/domain'
import { Ecc, QrCode } from './qrcodegen'

/** Adresse complète encodée dans les QR : origine de l'app + chemin. */
export function qrUrls(origin: string, partnerCode: string) {
  const base = origin.replace(/\/+$/, '')
  return { kit: base + QR_KIT_PATH(partnerCode), survey: base + QR_SURVEY_PATH(partnerCode) }
}

/**
 * Chemin SVG d'un QR code (un carré par module sombre), marge de 4 modules (norme).
 * Correction d'erreur « M » : 15 % de surface abîmée tolérée (autocollant sur un carton).
 */
export function qrSvgPath(text: string, border = 4): { size: number; path: string } {
  const qr = QrCode.encodeText(text, Ecc.MEDIUM)
  const parts: string[] = []
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++) if (qr.getModule(x, y)) parts.push(`M${x + border},${y + border}h1v1h-1z`)
  return { size: qr.size + border * 2, path: parts.join('') }
}

/** Fichier SVG autonome pour l'imprimeur : noir pur sur blanc (lisibilité du QR), hors charte volontairement. */
export function qrSvgFile(text: string, pixels = 1024): string {
  const { size, path } = qrSvgPath(text)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${pixels}" height="${pixels}" shape-rendering="crispEdges">` +
    `<rect width="100%" height="100%" fill="white"/><path d="${path}" fill="black"/></svg>`
  )
}
