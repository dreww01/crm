<template>
  <div class="flex flex-wrap items-center border-b pr-3 lg:pr-5">
    <Button
      class="ml-1 !size-11 shrink-0 lg:ml-3 lg:!size-7"
      variant="ghost"
      :icon="isMenuShown ? 'lucide-panel-left-close' : 'lucide-panel-left'"
      :tooltip="menuLabel"
      :aria-label="menuLabel"
      :aria-expanded="isMenuShown"
      @click="toggleSidebar"
    />
    <div id="app-header" class="min-w-0 flex-1"></div>
    <!-- a call gets its own row on a phone -->
    <div class="flex items-center justify-center max-sm:basis-full">
      <CallUI />
    </div>
  </div>
</template>

<script setup>
import CallUI from '@/components/Telephony/CallUI.vue'
import {
  isNarrowView,
  isSidebarHidden,
  mobileSidebarOpened,
  toggleSidebar,
} from '@/composables/settings'
import { computed } from 'vue'

const isMenuShown = computed(() =>
  isNarrowView.value ? mobileSidebarOpened.value : !isSidebarHidden.value,
)

const menuLabel = computed(() =>
  isMenuShown.value ? __('Hide menu') : __('Show menu'),
)
</script>
