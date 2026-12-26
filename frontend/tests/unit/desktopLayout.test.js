import { createApp, ref } from 'vue'
import DesktopLayout from '@/components/Layouts/DesktopLayout.vue'

const { notifications } = vi.hoisted(() => ({
  notifications: { reload: vi.fn() },
}))
const handlers = {}
const socket = {
  on: (event, fn) => (handlers[event] = fn),
  off: (event, fn) => handlers[event] === fn && delete handlers[event],
}

vi.mock('@/composables/settings', () => ({
  isNarrowView: ref(false),
  isSidebarHidden: ref(true),
}))
vi.mock('@/stores/availability', () => ({ availabilityStore: vi.fn() }))
vi.mock('@/stores/global', () => ({ globalStore: () => ({ $socket: socket }) }))
vi.mock('@/stores/notifications', () => ({ notifications }))
vi.mock('@/components/Layouts/AppSidebar.vue', () => ({ default: {} }))
vi.mock('@/components/Mobile/MobileSidebar.vue', () => ({ default: {} }))
vi.mock('@/components/Layouts/AppHeader.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/Settings/Settings.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/Modals/GlobalModals.vue', () => ({
  default: { render: () => null },
}))

it('refreshes notifications while the sidebar is hidden', () => {
  const app = createApp(DesktopLayout)
  app.mount(document.createElement('div'))
  handlers.crm_notification?.()
  expect(notifications.reload).toHaveBeenCalledTimes(1)
  app.unmount()
  expect(handlers.crm_notification).toBeUndefined()
})
