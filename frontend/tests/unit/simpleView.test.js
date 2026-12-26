import {
  SHOWN_KEY,
  followUpCell,
  isLeadTabShown,
  isRouteShown,
  setShown,
  shownLeadSections,
  whatsappChatUrl,
} from '@/utils/simpleView'
import { call } from 'frappe-ui'

vi.mock('frappe-ui', () => ({ call: vi.fn() }))

describe('whatsappChatUrl', () => {
  it('builds a chat link from a number with its country code', () => {
    expect(whatsappChatUrl('+1 202-555-0101')).toBe('https://wa.me/12025550101')
    expect(whatsappChatUrl('0012025550101')).toBe('https://wa.me/12025550101')
  })
  it('gives no link when the country code is missing', () => {
    expect(whatsappChatUrl('08025550101')).toBe('')
    expect(whatsappChatUrl('')).toBe('')
    expect(whatsappChatUrl(null)).toBe('')
    expect(whatsappChatUrl('+')).toBe('')
  })
})

describe('followUpCell', () => {
  const today = '2026-12-25'
  it('is late only before today and while the buyer is still open', () => {
    expect(followUpCell('2026-12-24', 'Open', today)).toEqual({
      label: '24 Dec',
      late: true,
    })
    expect(followUpCell('2026-12-25', 'Open', today).late).toBe(false)
    expect(followUpCell('2026-12-24', 'Won', today).late).toBe(false)
    expect(followUpCell('2026-12-24', 'Lost', today).late).toBe(false)
  })
  it('is empty without a date', () => {
    expect(followUpCell(null, 'Open', today)).toEqual({
      label: '',
      late: false,
    })
  })
})

describe('switches', () => {
  beforeEach(async () => {
    call.mockResolvedValue()
    for (const key of ['deals', 'company_fields', 'more_tabs']) {
      await setShown(key, false)
    }
  })

  it('hides a menu item until its switch is on, and never buyers or tasks', async () => {
    expect(isRouteShown('Deals')).toBe(false)
    expect(isRouteShown('Leads') && isRouteShown('Tasks')).toBe(true)
    await setShown('deals', true)
    expect(isRouteShown('Deals')).toBe(true)
    expect(call).toHaveBeenLastCalledWith('crm.api.simple_view.set_shown', {
      items: ['deals'],
    })
    expect(window.sysdefaults[SHOWN_KEY]).toBe('deals')
  })

  it('hides only the matching field section and tabs', async () => {
    const sections = [{ name: 'buyer_section' }, { name: 'company_section' }]
    expect(shownLeadSections(sections)).toEqual([sections[0]])
    expect(isLeadTabShown('Emails')).toBe(false)
    expect(isLeadTabShown('Notes')).toBe(true)
    await setShown('company_fields', true)
    expect(shownLeadSections(sections)).toEqual(sections)
  })

  it('puts a switch back when saving fails', async () => {
    call.mockRejectedValue(new Error('offline'))
    await expect(setShown('deals', true)).rejects.toThrow('offline')
    expect(isRouteShown('Deals')).toBe(false)
  })
})
