<template>
  <Button
    variant="solid"
    theme="green"
    :label="__('Open WhatsApp')"
    :disabled="!url"
    :tooltip="
      url ? '' : __('Add a phone number with its country code, like +234')
    "
    @click="openChat"
  >
    <template #prefix>
      <WhatsAppIcon class="h-4 w-4" />
    </template>
  </Button>
</template>

<script setup>
import WhatsAppIcon from '@/components/Icons/WhatsAppIcon.vue'
import { whatsappChatUrl } from '@/utils/simpleView'
import { computed } from 'vue'

const props = defineProps({
  phone: { type: String, default: '' },
})

const url = computed(() => whatsappChatUrl(props.phone))

// opens the chat only: no text is passed, so nothing can be sent from here
function openChat() {
  window.open(url.value, '_blank', 'noopener')
}
</script>
