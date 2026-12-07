// Rappel « votre avis à 3 mois » : un fichier .ics fabriqué sur le téléphone, ouvert par l'agenda.
// Rien n'est envoyé au serveur. L'heure est « flottante » (sans fuseau) : 18 h où que soit la personne.
import { ROUTES } from '../../routes'
import { QR_SURVEY_PATH } from '../../types/domain'

/** Délai avant le rappel : le questionnaire est à 3 mois. */
const DELAY_DAYS = 90
const encoder = new TextEncoder()

const pad = (n: number, size = 2) => String(n).padStart(size, '0')
const dateStamp = (d: Date) => `${pad(d.getFullYear(), 4)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`

/** Échappement RFC 5545 des valeurs de type TEXT. */
const escapeText = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')

/** Replie une ligne à 75 octets au plus (suite de ligne = espace), sans couper un caractère. */
function fold(line: string): string[] {
  const out: string[] = []
  let current = ''
  let bytes = 0
  for (const ch of line) {
    const size = encoder.encode(ch).length
    const limit = out.length === 0 ? 75 : 74 // la suite commence par une espace
    if (bytes + size > limit) {
      out.push(current)
      current = ''
      bytes = 0
    }
    current += ch
    bytes += size
  }
  out.push(current)
  return out.map((l, i) => (i === 0 ? l : ` ${l}`))
}

export interface ReminderArgs {
  now: Date
  summary: string
  description: string
  url: string
  uid: string
}

export function buildReminderIcs({ now, summary, description, url, uid }: ReminderArgs): string {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DELAY_DAYS)
  const stamp = dateStamp(day)
  const utc = `${dateStamp(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())))}T000000Z`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Energie Futee//Rappel//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${utc}`,
    `DTSTART:${stamp}T180000`,
    `DTEND:${stamp}T183000`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.flatMap(fold).join('\r\n') + '\r\n'
}

export const reminderHref = (ics: string) => `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`

/** Marque des liens du rappel : /q/<code> ne les compte pas comme un scan du QR du questionnaire. */
export const REMINDER_PARAM = 'rappel'

/** Adresse du questionnaire : celui du partenaire du QR, sinon le questionnaire général. */
export const surveyUrl = (origin: string, partner: string | null) =>
  origin + (partner ? `${QR_SURVEY_PATH(partner)}?${REMINDER_PARAM}=1` : ROUTES.questionnaire)
