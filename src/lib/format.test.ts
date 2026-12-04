import { describe, expect, it } from 'vitest'
import { parseAmount, whenError } from './format'

describe('parseAmount', () => {
  it('accepta coma, punt, espais i el símbol €', () => {
    expect(parseAmount('12')).toEqual({ value: 12 })
    expect(parseAmount('12,5')).toEqual({ value: 12.5 })
    expect(parseAmount(' 12.50 € ')).toEqual({ value: 12.5 })
    expect(parseAmount(',5')).toEqual({ value: 0.5 })
    expect(parseAmount('12,')).toEqual({ value: 12 })
  })
  it('buit no és error', () => {
    expect(parseAmount('  ')).toEqual({})
  })
  it('explica què falla', () => {
    expect(parseAmount('12a').error).toBe('Només números, p. ex. 12,50')
    expect(parseAmount('-5').error).toBe('Només números, p. ex. 12,50')
    expect(parseAmount('1.234,56').error).toBe('Només números, p. ex. 12,50')
    expect(parseAmount('12,555').error).toBe('Com a màxim 2 decimals')
    expect(parseAmount('0').error).toBe('Ha de ser més gran que 0')
  })
})

describe('whenError', () => {
  it('només es queixa si hi ha hora de fi', () => {
    expect(whenError({})).toBeUndefined()
    expect(whenError({ date: '2026-12-22' })).toBeUndefined()
    expect(whenError({ date: '2026-12-22', start: '08:00' })).toBeUndefined()
    expect(whenError({ date: '2026-12-22', start: '08:00', end: '14:00' })).toBeUndefined()
  })
  it('detecta franges impossibles', () => {
    expect(whenError({ date: '2026-12-22', end: '14:00' })).toBe('Falta l’hora d’inici')
    expect(whenError({ date: '2026-12-22', start: '14:00', end: '08:00' })).toBe('L’hora de fi ha de ser posterior a la d’inici')
    expect(whenError({ date: '2026-12-22', start: '14:00', end: '14:00' })).toBe('L’hora de fi ha de ser posterior a la d’inici')
  })
})
