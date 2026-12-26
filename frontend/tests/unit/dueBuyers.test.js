import { dueBuyersRequest, groupDueBuyers } from '@/utils/dueBuyers'

const statuses = [
  { name: 'Needs reply', type: 'Open' },
  { name: 'Delivered', type: 'Won' },
  { name: 'No go', type: 'Lost' },
]

describe('dueBuyersRequest', () => {
  it('asks for dates up to today, oldest first, without won, lost or converted buyers', () => {
    const request = dueBuyersRequest(statuses, '2026-12-25')
    expect(request.filters).toEqual([
      ['custom_follow_up_date', 'is', 'set'],
      ['custom_follow_up_date', '<=', '2026-12-25'],
      ['converted', '=', 0],
      ['status', 'not in', ['Delivered', 'No go']],
    ])
    expect(request.order_by).toMatch(/^custom_follow_up_date asc/)
  })

  it('leaves out the stage filter when no stage is won or lost', () => {
    const { filters } = dueBuyersRequest([statuses[0]], '2026-12-25')
    expect(filters.some(([field]) => field === 'status')).toBe(false)
  })
})

describe('groupDueBuyers', () => {
  const late = { name: 'A', custom_follow_up_date: '2026-12-23' }
  const today = { name: 'B', custom_follow_up_date: '2026-12-25' }

  it('puts late buyers before the ones due today', () => {
    const groups = groupDueBuyers([late, today], '2026-12-25')
    expect(groups.map((g) => [g.key, g.buyers])).toEqual([
      ['late', [late]],
      ['today', [today]],
    ])
  })

  it('leaves out an empty group', () => {
    const groups = groupDueBuyers([today], '2026-12-25')
    expect(groups.map((g) => g.key)).toEqual(['today'])
  })
})
