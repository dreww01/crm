import { createApp, h, nextTick, reactive } from 'vue'
import KanbanView from '@/components/Kanban/KanbanView.vue'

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
            h(
              'button',
              { 'data-option': o.label, onClick: o.onClick },
              o.label,
            ),
          ),
        ]),
  })
  const Empty = defineComponent({ setup: () => () => null })
  return { Dropdown, Combobox: Empty, Popover: Empty }
})
vi.mock('vuedraggable', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { list: { type: Array, default: () => [] } },
      setup:
        (props, { slots }) =>
        () =>
          h(
            'div',
            props.list.map((element) => slots.item({ element })),
          ),
    }),
  }
})
vi.mock('@/utils', () => ({
  isTouchScreenDevice: () => false,
  colors: ['gray'],
  parseColor: () => '',
}))
vi.mock('@/components/Icons/RefreshIcon.vue', () => ({ default: {} }))

let app

function mountBoard(props) {
  const kanban = reactive({
    data: {
      view_type: 'kanban',
      title_field: 'lead_name',
      data: [
        {
          column: { name: 'Needs reply', color: 'red', count: 2, all_count: 2 },
          fields: [],
          data: [
            { name: 'L1', lead_name: 'One' },
            { name: 'L2', lead_name: 'Two' },
          ],
        },
        {
          column: { name: 'Ready', color: 'green', count: 1, all_count: 1 },
          fields: [],
          data: [{ name: 'L3', lead_name: 'Three' }],
        },
      ],
    },
  })
  const updates = []
  const root = document.createElement('div')
  app = createApp({
    render: () =>
      h(KanbanView, {
        modelValue: kanban,
        options: {},
        onUpdate: (data) => updates.push(data),
        ...props,
      }),
  })
  app.config.globalProperties.__ = globalThis.__
  app.component('Button', { render: () => null })
  app.mount(root)
  return { root, updates, columns: kanban.data.data }
}

describe('moving a card without dragging', () => {
  afterEach(() => app.unmount())

  it('puts the card on top of the chosen stage and saves it like a drag', async () => {
    const { root, updates, columns } = mountBoard({ compact: true })
    root.querySelectorAll('[data-name="L2"] [data-option="Ready"]')[0].click()
    await nextTick()

    expect(columns[0].data.map((row) => row.name)).toEqual(['L1'])
    expect(columns[1].data.map((row) => row.name)).toEqual(['L2', 'L3'])
    expect(updates).toHaveLength(1)
    expect(updates[0]).toMatchObject({
      item: 'L2',
      from: 'Needs reply',
      to: 'Ready',
      fromIndex: 1,
    })
  })

  it('does not offer the stage the card is already in', () => {
    const { root } = mountBoard({ compact: true })
    const offered = [
      ...root.querySelectorAll('[data-name="L1"] [data-option]'),
    ].map((el) => el.dataset.option)
    expect(offered).toEqual(['Ready'])
  })

  it('adds nothing to boards that are not compact', () => {
    const { root } = mountBoard({})
    expect(root.querySelector('[data-name="L1"] [data-option]')).toBeNull()
    expect(root.querySelector('nav')).toBeNull()
  })
})
