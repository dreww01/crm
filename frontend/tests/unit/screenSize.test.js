import { nextTick } from 'vue'
import {
  isMobileView,
  isNarrowView,
  isSidebarHidden,
  mobileSidebarOpened,
  toggleSidebar,
} from '@/composables/settings'

async function resizeTo(width) {
  window.innerWidth = width
  window.dispatchEvent(new Event('resize'))
  await nextTick()
}

describe('screen size', () => {
  beforeEach(async () => {
    isSidebarHidden.value = false
    mobileSidebarOpened.value = false
    await resizeTo(1280)
  })

  it('follows the window when it is resized', async () => {
    expect([isNarrowView.value, isMobileView.value]).toEqual([false, false])
    await resizeTo(1023)
    expect([isNarrowView.value, isMobileView.value]).toEqual([true, false])
    await resizeTo(550)
    expect([isNarrowView.value, isMobileView.value]).toEqual([true, true])
    await resizeTo(1024)
    expect([isNarrowView.value, isMobileView.value]).toEqual([false, false])
  })

  it('hides and shows the menu on a wide window', () => {
    toggleSidebar()
    expect(isSidebarHidden.value).toBe(true)
    expect(mobileSidebarOpened.value).toBe(false)
    toggleSidebar()
    expect(isSidebarHidden.value).toBe(false)
  })

  it('opens the menu over a narrow window and keeps the wide choice', async () => {
    toggleSidebar()
    await resizeTo(550)
    toggleSidebar()
    expect(mobileSidebarOpened.value).toBe(true)
    expect(isSidebarHidden.value).toBe(true)
  })

  it('closes the open menu when the window becomes wide', async () => {
    await resizeTo(550)
    toggleSidebar()
    await resizeTo(1280)
    expect(mobileSidebarOpened.value).toBe(false)
  })
})
