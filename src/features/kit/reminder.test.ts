import { describe, expect, it } from 'vitest'
import { buildReminderIcs, reminderHref, surveyUrl } from './reminder'

const base = {
  now: new Date(2027, 0, 10, 9, 30),
  summary: 'Énergie Futée : votre avis à 3 mois',
  description: 'Dites-nous ce qui a changé, avec le kit ; merci : https://exemple.test/q/mulhouse',
  url: 'https://exemple.test/q/mulhouse',
  uid: 'rappel-1@energie-futee',
}

describe('rappel agenda', () => {
  it('place le rappel 90 jours plus tard à 18 h, en heure locale flottante', () => {
    const ics = buildReminderIcs(base)
    expect(ics).toContain('DTSTART:20270410T180000\r\n')
    expect(ics).toContain('DTEND:20270410T183000\r\n')
    expect(ics).not.toMatch(/DTSTART[^\r]*Z/)
    expect(ics).not.toContain('TZID')
  })

  it('est un VCALENDAR 2.0 avec une alarme à l’heure', () => {
    const ics = buildReminderIcs(base)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Energie Futee//Rappel//FR\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('UID:rappel-1@energie-futee\r\n')
    expect(ics).toContain('URL:https://exemple.test/q/mulhouse\r\n')
    expect(ics).toContain('ACTION:DISPLAY')
    expect(ics).toContain('TRIGGER:PT0M')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1)
  })

  it('termine chaque ligne par \\r\\n et échappe virgule, point-virgule, barre et retour', () => {
    const ics = buildReminderIcs({ ...base, description: 'a, b; c\\d\ne' })
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    expect(ics).toContain('DESCRIPTION:a\\, b\\; c\\\\d\\ne')
  })

  it('ne dépasse jamais 75 octets par ligne, accents compris', () => {
    const long = 'Énergie Futée à 3 mois, dites-nous ce qui a changé. '.repeat(8)
    const ics = buildReminderIcs({ ...base, description: long, summary: long })
    const lines = ics.split('\r\n')
    expect(lines.length).toBeGreaterThan(10)
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    // dépliée, la description est intacte
    const unfolded = ics.replace(/\r\n /g, '')
    expect(unfolded).toContain(`DESCRIPTION:${long.replace(/,/g, '\\,')}`)
  })

  it('fabrique le lien de téléchargement', () => {
    const ics = buildReminderIcs(base)
    expect(reminderHref(ics)).toBe(`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`)
  })

  it('pointe vers le questionnaire du partenaire, ou le questionnaire général', () => {
    expect(surveyUrl('https://exemple.test', 'mulhouse')).toBe('https://exemple.test/q/mulhouse?rappel=1')
    expect(surveyUrl('https://exemple.test', null)).toBe('https://exemple.test/q')
  })
})
