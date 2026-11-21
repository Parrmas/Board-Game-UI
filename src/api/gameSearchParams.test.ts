import { describe, expect, it } from 'vitest'
import { parseGameSearchParams } from './gameSearchParams'

describe('parseGameSearchParams', () => {
  it('defaults missing or invalid page values to page 1', () => {
    expect(parseGameSearchParams('')).toEqual({ page: 1, name: '' })
    expect(parseGameSearchParams('?page=0&name=')).toEqual({ page: 1, name: '' })
    expect(parseGameSearchParams('?page=2.5')).toEqual({ page: 1, name: '' })
    expect(parseGameSearchParams('?page=nope')).toEqual({ page: 1, name: '' })
  })

  it('reads a positive page and name from the URL query', () => {
    expect(parseGameSearchParams('?page=3&name=forest+shuffle')).toEqual({ page: 3, name: 'forest shuffle' })
  })

  it('uses the first value when a query key is repeated', () => {
    expect(parseGameSearchParams('?page=2&page=4&name=one&name=two')).toEqual({ page: 2, name: 'one' })
  })

  it('caps restored names at the API limit', () => {
    expect(parseGameSearchParams(`?name=${'a'.repeat(105)}`).name).toHaveLength(100)
  })
})
