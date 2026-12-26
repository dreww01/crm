<template>
  <div class="flex h-dvh w-screen">
    <MobileSidebar v-if="isNarrowView" />
    <AppSidebar v-else-if="!isSidebarHidden" />
    <div
      class="flex-1 min-w-0 flex flex-col h-full overflow-auto bg-surface-base"
    >
      <AppHeader />
      <slot />
    </div>
    <GlobalModals />
    <Settings />
  </div>
</template>
<script setup>
import AppSidebar from '@/components/Layouts/AppSidebar.vue'
import AppHeader from '@/components/Layouts/AppHeader.vue'
import MobileSidebar from '@/components/Mobile/MobileSidebar.vue'
import Settings from '@/components/Settings/Settings.vue'
import GlobalModals from '@/components/Modals/GlobalModals.vue'
import { isNarrowView, isSidebarHidden } from '@/composables/settings'
import { availabilityStore } from '@/stores/availability'
import { globalStore } from '@/stores/global'
import { notifications } from '@/stores/notifications'
import { onBeforeUnmount, onMounted } from 'vue'

// listen for status changes from the start, not only once a picker opens
availabilityStore()

// here and not in the notifications panel, which goes away with the sidebar
const { $socket } = globalStore()
const reloadNotifications = () => notifications.reload()
onMounted(() => $socket.on('crm_notification', reloadNotifications))
onBeforeUnmount(() => $socket.off('crm_notification', reloadNotifications))
</script>
