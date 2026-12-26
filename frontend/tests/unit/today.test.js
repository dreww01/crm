import { createApp, h, nextTick } from 'vue'
import Today from '@/pages/Today.vue'

const { call } = vi.hoisted(() => ({ call: vi.fn() }))

vi.mock('frappe-ui', async () => {
  const { defineComponent, h } = await import('vue')
  const Dropdown = defineComponent({
    props: { options: { type: Array, default: () => [] } },
    setup:
      (props, { slots }) =>
      () =>
        h('div', [
          slots.default?.({}),
          ...props.options.map((o) =>
            h('button', { 'data-option': o.label, onClick: o.onClick }),
          ),
        ]),
  })
  const dayjs = () => ({ format: () => '2026-12-25' })
  return {
    Dropdown,
    Popover: { render: () => null },
    call,
    dayjs,
    dayjsLocal: dayjs,
    toast: { success: vi.fn(), error: vi.fn() },
    usePageMeta: vi.fn(),
  }
})
vi.mock('@/stores/statuses', () => ({
  statusesStore: () => ({
    leadStatuses: { data: [], list: { promise: Promise.resolve() } },
    getLeadStatus: () => ({ type: 'Open' }),
    statusOptions: (_doctype, _statuses, change) => [
      { label: 'Ready', onClick: () => change('Ready') },
    ],
  }),
}))
vi.mock('@/utils/dueBuyers', () => ({
  dueBuyersRequest: () => ({}),
  groupDueBuyers: (buyers) => [{ key: 'today', label: 'Today', buyers }],
}))
vi.mock('@/utils/simpleView', () => ({ followUpCell: () => ({ label: '' }) }))
vi.mock('@/components/LayoutHeader.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/FollowUp/FollowUpDates.vue', () => ({ default: {} }))
vi.mock('@/components/Icons/IndicatorIcon.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/Modals/LostReasonModal.vue', () => ({ default: {} }))
vi.mock('@/components/WhatsAppChatButton.vue', () => ({
  default: { render: () => null },
}))

let app
// every request waits here until the test answers it
let requests

const buyer = (name) => ({ name, lead_name: name, status: 'Needs reply' })
const pending = (method) => requests.filter((r) => r.method === method)
const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve))
  await nextTick()
}

async function mountToday(buyers) {
  requests = []
  call.mockImplementation(
    (method, params) =>
      new Promise((resolve) => requests.push({ method, params, resolve })),
  )
  const root = document.createElement('div')
  app = createApp(Today)
  app.config.globalProperties.__ = globalThis.__
  app.component('Button', {
    props: { disabled: Boolean },
    render() {
      return h(
        'i',
        { 'data-disabled': String(this.disabled) },
        this.$slots.default?.(),
      )
    },
  })
  app.component('RouterLink', {
    render() {
      return this.$slots.default?.()
    },
  })
  app.mount(root)
  await flush()
  pending('frappe.client.get_list')[0].resolve(buyers)
  await flush()
  return root
}

const names = (root) =>
  [...root.querySelectorAll('li')].map((li) => li.textContent.trim())

describe('Today', () => {
  afterEach(() => app.unmount())

  it('ignores an older list that arrives after a newer one', async () => {
    const root = await mountToday([buyer('A'), buyer('B')])
    document.dispatchEvent(new Event('visibilitychange'))
    document.dispatchEvent(new Event('visibilitychange'))
    await flush()

    const [, older, newer] = pending('frappe.client.get_list')
    newer.resolve([buyer('B')])
    await flush()
    older.resolve([buyer('A'), buyer('B')])
    await flush()

    expect(names(root)).toHaveLength(1)
    expect(names(root)[0]).toContain('B')
  })

  it('keeps a buyer locked until its own save is finished', async () => {
    const root = await mountToday([buyer('A'), buyer('B')])
    const row = (i) => root.querySelectorAll('li')[i]
    const locked = (i) =>
      row(i).querySelector('[data-disabled]').dataset.disabled
    row(0).querySelector('[data-option]').click()
    row(1).querySelector('[data-option]').click()
    await flush()
    expect([locked(0), locked(1)]).toEqual(['true', 'true'])

    pending('frappe.client.set_value')[0].resolve()
    await flush()
    pending('frappe.client.get_list')[1].resolve([buyer('A'), buyer('B')])
    await flush()

    expect([locked(0), locked(1)]).toEqual(['false', 'true'])
  })
})
