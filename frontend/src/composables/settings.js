import { useStorage, useWindowSize } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

export const mobileSidebarOpened = ref(false)

let afterMobileSidebarClosed = null

// A callback whose close never finished (drawer unmounted mid-transition)
// must not fire on a later, unrelated close.
watch(mobileSidebarOpened, (opened) => {
  if (opened) afterMobileSidebarClosed = null
})

// The drawer traps focus until its leave transition ends, so anything that
// needs focus (like a dialog) must wait for it to be gone.
export function closeMobileSidebar(then) {
  if (!mobileSidebarOpened.value) return then?.()
  afterMobileSidebarClosed = then
  mobileSidebarOpened.value = false
}

export function onMobileSidebarClosed() {
  afterMobileSidebarClosed?.()
  afterMobileSidebarClosed = null
}

const { width } = useWindowSize()

export const isMobileView = computed(() => width.value < 768)

// below this the left menu opens over the page instead of taking width from it
export const isNarrowView = computed(() => width.value < 1024)

// the choice for wide windows, kept in this browser
export const isSidebarHidden = useStorage('isSidebarCollapsed', false)

export function toggleSidebar() {
  if (isNarrowView.value) mobileSidebarOpened.value = !mobileSidebarOpened.value
  else isSidebarHidden.value = !isSidebarHidden.value
}

watch(isNarrowView, () => (mobileSidebarOpened.value = false))

export const showSettings = ref(false)

export const disableSettingModalOutsideClick = ref(false)

export const activeSettingsPage = ref('')
