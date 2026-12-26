<template>
  <LayoutHeader>
    <template #left-header>
      <h1 class="text-lg-medium text-ink-gray-9">{{ __('Today') }}</h1>
    </template>
    <template #right-header>
      <Button
        class="max-lg:!size-11"
        variant="ghost"
        icon="lucide-refresh-ccw"
        :tooltip="__('Refresh')"
        :aria-label="__('Refresh')"
        :loading="loading"
        @click="load"
      />
    </template>
  </LayoutHeader>

  <div
    v-if="error"
    class="flex flex-1 flex-col items-center justify-center gap-3 p-5 text-center"
  >
    <p class="text-p-base text-ink-gray-7">
      {{ __('Could not load the buyers to message.') }}
    </p>
    <Button class="!h-11" :label="__('Try again')" @click="load" />
  </div>
  <div
    v-else-if="loaded && !groups.length"
    class="flex flex-1 flex-col items-center justify-center gap-1 p-5 text-center"
  >
    <p class="text-lg-medium text-ink-gray-9">{{ __('Nobody to message') }}</p>
    <p class="text-p-base text-ink-gray-6">
      {{ __('Buyers show here on their follow-up date.') }}
    </p>
  </div>
  <div v-else class="flex-1 overflow-y-auto px-3 pb-6 lg:px-5">
    <section v-for="group in groups" :key="group.key" class="pt-4">
      <h2
        class="pb-1 text-base-medium"
        :class="group.key === 'late' ? 'text-ink-red-7' : 'text-ink-gray-7'"
      >
        {{ group.label }} ({{ group.buyers.length }})
      </h2>
      <ul class="divide-y">
        <li
          v-for="buyer in group.buyers"
          :key="buyer.name"
          class="flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:gap-4"
        >
          <router-link
            :to="{ name: 'Lead', params: { leadId: buyer.name } }"
            class="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-1 rounded-4 focus-visible:focus-ring"
          >
            <span class="truncate text-lg-medium text-ink-gray-9">
              {{ buyer.lead_name }}
            </span>
            <span class="text-base text-ink-gray-6">
              {{ details(buyer) }}
            </span>
          </router-link>
          <div class="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
            <WhatsAppChatButton
              class="col-span-2 !h-11 lg:!h-8"
              :phone="buyer.mobile_no"
            />
            <Dropdown :options="stageOptions(buyer)">
              <template #default>
                <Button
                  class="!h-11 w-full lg:!h-8 lg:w-44"
                  :aria-label="
                    __('Stage of {0}: {1}', [buyer.lead_name, buyer.status])
                  "
                  iconRight="lucide-chevron-down"
                  :disabled="saving.has(buyer.name)"
                >
                  <template #prefix>
                    <IndicatorIcon
                      :class="getLeadStatus(buyer.status)?.color"
                    />
                  </template>
                  {{ __(buyer.status) }}
                </Button>
              </template>
            </Dropdown>
            <Popover side="bottom" align="end">
              <template #trigger>
                <Button
                  class="!h-11 w-full lg:!h-8 lg:w-auto"
                  :label="__('Next date')"
                  iconLeft="lucide-calendar"
                  :disabled="saving.has(buyer.name)"
                />
              </template>
              <template #default="{ close }">
                <FollowUpDates
                  class="w-64 max-lg:[&_[role=button]]:min-h-11"
                  @select="(date) => setNextDate(buyer, date, close)"
                />
              </template>
            </Popover>
          </div>
        </li>
      </ul>
    </section>
  </div>

  <LostReasonModal
    v-if="lostMove"
    :modelValue="true"
    doctype="CRM Lead"
    @save="(reason) => saveStage(lostMove.buyer, lostMove.stage, reason)"
    @cancel="lostMove = null"
  />
</template>

<script setup>
import FollowUpDates from '@/components/FollowUp/FollowUpDates.vue'
import IndicatorIcon from '@/components/Icons/IndicatorIcon.vue'
import LayoutHeader from '@/components/LayoutHeader.vue'
import LostReasonModal from '@/components/Modals/LostReasonModal.vue'
import WhatsAppChatButton from '@/components/WhatsAppChatButton.vue'
import { statusesStore } from '@/stores/statuses'
import { dueBuyersRequest, groupDueBuyers } from '@/utils/dueBuyers'
import { followUpCell } from '@/utils/simpleView'
import { useEventListener } from '@vueuse/core'
import {
  Dropdown,
  Popover,
  call,
  dayjs,
  dayjsLocal,
  toast,
  usePageMeta,
} from 'frappe-ui'
import { computed, ref } from 'vue'

const { leadStatuses, getLeadStatus, statusOptions } = statusesStore()

const buyers = ref([])
const today = ref('')
const loading = ref(false)
const loaded = ref(false)
const error = ref(false)
// names of the buyers being saved
const saving = ref(new Set())
// a move to a lost stage, waiting for its reason
const lostMove = ref(null)

const groups = computed(() => groupDueBuyers(buyers.value, today.value))

let lastLoad = 0

async function load() {
  const id = ++lastLoad
  loading.value = true
  try {
    await leadStatuses.list.promise
    const day = dayjsLocal().format('YYYY-MM-DD')
    const rows = await call(
      'frappe.client.get_list',
      dueBuyersRequest(leadStatuses.data || [], day),
    )
    // a newer load has started, so this answer may be out of date
    if (id !== lastLoad) return
    buyers.value = rows
    today.value = day
    error.value = false
    loaded.value = true
  } catch {
    if (id === lastLoad) error.value = true
  } finally {
    if (id === lastLoad) loading.value = false
  }
}

load()

// back from WhatsApp, or a phone unlocked on a new day
useEventListener(document, 'visibilitychange', () => {
  if (!document.hidden) load()
})

function details(buyer) {
  const { label } = followUpCell(buyer.custom_follow_up_date)
  return [buyer.custom_size, buyer.custom_area, label]
    .filter(Boolean)
    .join(' · ')
}

function stageOptions(buyer) {
  return statusOptions('lead', [], (stage) => {
    if (stage === buyer.status) return
    if (getLeadStatus(stage)?.type === 'Lost') lostMove.value = { buyer, stage }
    else return saveStage(buyer, stage)
  })
}

async function saveStage(buyer, stage, reason = {}) {
  lostMove.value = null
  await save(
    buyer,
    { status: stage, ...reason },
    __('{0} moved to {1}', [buyer.lead_name, __(stage)]),
  )
}

async function setNextDate(buyer, date, close) {
  close()
  await save(
    buyer,
    { custom_follow_up_date: date },
    __('{0}: next follow-up {1}', [
      buyer.lead_name,
      dayjs(date).format('ddd, D MMM'),
    ]),
  )
}

async function save(buyer, fields, message) {
  saving.value.add(buyer.name)
  try {
    await call('frappe.client.set_value', {
      doctype: 'CRM Lead',
      name: buyer.name,
      fieldname: fields,
    })
    toast.success(message)
    await load()
  } catch (e) {
    toast.error(e.messages?.[0] || __('Could not save. Please try again.'))
  } finally {
    saving.value.delete(buyer.name)
  }
}

usePageMeta(() => ({ title: __('Today') }))
</script>
