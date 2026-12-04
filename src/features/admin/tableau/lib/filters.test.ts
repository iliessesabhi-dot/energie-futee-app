import { describe, expect, it } from 'vitest'
import { dateRange, DEFAULT_FILTERS, periodText, readFilters, scopeText, writeFilters } from './filters'

const P = '00000000-0000-4000-a000-000000000001'
const today = new Date(2026, 11, 4)

describe('filtres', () => {
  it('relit ce qu’il écrit dans l’URL', () => {
    const f = { partnerId: P, period: 'perso' as const, from: '2026-09-01', to: '2026-11-30' }
    expect(readFilters(writeFilters(f))).toEqual(f)
    expect(writeFilters(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('ignore les valeurs invalides de l’URL', () => {
    const f = readFilters(new URLSearchParams('partenaire=abc&periode=nimp&du=hier&au=2026-13'))
    expect(f).toEqual(DEFAULT_FILTERS)
  })

  it('n’écrit pas les dates hors période personnalisée', () => {
    expect(writeFilters({ partnerId: null, period: '3m', from: '2026-01-01', to: null }).toString()).toBe('periode=3m')
  })

  it('calcule les bornes des périodes', () => {
    expect(dateRange({ ...DEFAULT_FILTERS }, today)).toEqual({ from: null, to: null })
    expect(dateRange({ ...DEFAULT_FILTERS, period: '30j' }, today)).toEqual({ from: '2026-11-05', to: null })
    expect(dateRange({ ...DEFAULT_FILTERS, period: '3m' }, today)).toEqual({ from: '2026-09-04', to: null })
    expect(dateRange({ ...DEFAULT_FILTERS, period: '12m' }, today)).toEqual({ from: '2025-12-04', to: null })
  })

  it('remet dans l’ordre des dates inversées', () => {
    expect(dateRange({ partnerId: null, period: 'perso', from: '2026-12-01', to: '2026-10-01' }, today)).toEqual({
      from: '2026-10-01',
      to: '2026-12-01',
    })
  })

  it('décrit la période et le périmètre', () => {
    expect(periodText({ from: null, to: null })).toBe('depuis le début')
    expect(periodText({ from: '2026-09-01', to: null })).toBe('depuis le 01/09/2026')
    expect(periodText({ from: '2026-09-01', to: '2026-11-30' })).toBe('du 01/09/2026 au 30/11/2026')
    expect(scopeText([{ id: P, name: 'CCAS de Mulhouse' }], P, { from: null, to: null })).toBe(
      'CCAS de Mulhouse, depuis le début',
    )
    expect(scopeText([], null, { from: null, to: '2026-01-31' })).toBe('Tous les partenaires, jusqu’au 31/01/2026')
  })
})
