<!-- The stages with their counts, above a board too narrow to show them all. Tap one to go to it. -->
<template>
  <nav
    ref="tabs"
    class="flex shrink-0 gap-1 overflow-x-auto motion-safe:scroll-smooth border-b px-2 pb-1.5 xl:hidden"
    :aria-label="__('Stages')"
  >
    <button
      v-for="column in columns"
      :key="column.name"
      type="button"
      class="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-4 px-3 text-base text-ink-gray-7 focus-visible:focus-ring"
      :class="
        visible.includes(column.name) &&
        'bg-surface-gray-3 font-medium text-ink-gray-9'
      "
      :aria-current="visible.includes(column.name) || undefined"
      @click="goTo(column.name)"
    >
      <IndicatorIcon :class="parseColor(column.color)" />
      {{ __(column.name) }}
      <span class="text-ink-gray-6">{{ column.all_count }}</span>
    </button>
  </nav>
</template>

<script setup>
import IndicatorIcon from '@/components/Icons/IndicatorIcon.vue'
import { parseColor } from '@/utils'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import { nextTick, ref, watch } from 'vue'

const props = defineProps({
  columns: { type: Array, required: true },
  // the scrolling element that holds one [data-stage] element per column
  board: { type: Object, default: null },
})

const tabs = ref(null)
// the stages at least half on screen
const visible = ref([])

function stageElements() {
  return [...(props.board?.querySelectorAll('[data-stage]') || [])]
}

function updateVisible() {
  if (!props.board) return
  const { left, right } = props.board.getBoundingClientRect()
  const names = stageElements()
    .filter((el) => {
      const box = el.getBoundingClientRect()
      const middle = (box.left + box.right) / 2
      return middle >= left && middle <= right
    })
    .map((el) => el.dataset.stage)
  if (names.join() !== visible.value.join()) visible.value = names
}

function goTo(name) {
  const column = stageElements().find((el) => el.dataset.stage === name)
  if (!column) return
  const offset =
    column.getBoundingClientRect().left -
    props.board.getBoundingClientRect().left
  props.board.scrollBy({ left: offset })
}

useEventListener(() => props.board, 'scroll', updateVisible, { passive: true })
useResizeObserver(() => props.board, updateVisible)
watch(
  () => [props.board, props.columns.map((column) => column.name).join()],
  () => nextTick(updateVisible),
  { immediate: true },
)

// keep the tab of the stage on screen in sight
watch(visible, async () => {
  await nextTick()
  const tab = tabs.value?.querySelector('[aria-current]')
  if (tab) {
    tabs.value.scrollTo({
      left: tab.offsetLeft - tabs.value.offsetLeft - 48,
    })
  }
})
</script>
