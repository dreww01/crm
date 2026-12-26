import { computed, defineAsyncComponent, shallowRef } from 'vue'

const loader = () => import('./DesktopLayout.vue')
const lazy = defineAsyncComponent(loader)
const loaded = shallowRef(null)

/** The app shell, for every screen size. One loaded ahead with `preloadLayout` draws at once. */
export const appLayout = computed(() => loaded.value ?? lazy)

/** Loads the shell before the first page that needs it, such as the one setup hands over to. */
export async function preloadLayout() {
  const { default: layout } = await loader()
  loaded.value = layout
}
