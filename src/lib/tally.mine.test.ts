import { expect, it } from 'vitest'
import { goalGap } from './tally'

it('46 of 60 is 14 short', () => expect(goalGap(46, 60)).toBe(14))
it('exactly on the goal is 0', () => expect(goalGap(60, 60)).toBe(0))
it('past the goal is 0, never a minus number', () => expect(goalGap(63, 60)).toBe(0))
it('no result yet is null, not 60 short', () => expect(goalGap(null, 60)).toBeNull())
