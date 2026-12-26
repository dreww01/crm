<template>
  <SettingsLayoutBase
    :title="__('Simple view')"
    :description="
      __('Anything switched off is hidden, not deleted. Its data is kept.')
    "
  >
    <template #content>
      <div
        v-for="group in groups"
        :key="group.label"
        class="mb-8 flex flex-col gap-4"
      >
        <div class="text-base-semibold text-ink-gray-9">
          {{ __(group.label) }}
        </div>
        <div
          v-for="item in group.items"
          :key="item.key"
          class="flex items-center justify-between gap-4"
        >
          <div class="flex flex-col gap-1">
            <span class="text-base-medium text-ink-gray-8">
              {{ __(item.label) }}
            </span>
            <span v-if="item.description" class="text-p-sm text-ink-gray-6">
              {{ __(item.description) }}
            </span>
          </div>
          <Switch
            :model-value="isShown(item.key)"
            size="sm"
            :aria-label="__(item.label)"
            :disabled="saving"
            @update:model-value="(value) => save(item.key, value)"
          />
        </div>
      </div>
    </template>
  </SettingsLayoutBase>
</template>

<script setup>
import SettingsLayoutBase from '@/components/Layouts/SettingsLayoutBase.vue'
import { hasFlowLauncher } from '@/utils/flowLauncher'
import { isShown, setShown, simpleViewSwitches } from '@/utils/simpleView'
import { Switch, toast } from 'frappe-ui'
import { ref } from 'vue'

const saving = ref(false)

// the Flow menu item needs Frappe's Flow launcher, which not every user or version has
const groups = simpleViewSwitches.map((group) => ({
  ...group,
  items: group.items.filter((item) => item.key !== 'flow' || hasFlowLauncher()),
}))

async function save(key, value) {
  saving.value = true
  try {
    await setShown(key, value)
  } catch (error) {
    toast.error(error.messages?.[0] || __('Could not update Simple view'))
  } finally {
    saving.value = false
  }
}
</script>
