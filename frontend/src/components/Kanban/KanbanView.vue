<template>
  <StageTabs
    v-if="compact"
    :columns="columns.map((c) => c.column).filter((c) => !c.delete)"
    :board="board"
  />
  <div
    ref="board"
    class="flex overflow-x-auto h-full"
    :class="
      compact &&
      !dragging &&
      'snap-x snap-mandatory motion-safe:scroll-smooth xl:snap-none'
    "
  >
    <Draggable
      v-if="columns"
      :list="columns"
      item-key="column"
      :delay="isTouchScreenDevice() ? 200 : 0"
      class="flex pb-3.5"
      :class="compact ? 'w-full pt-2 xl:px-2.5 xl:pt-0' : 'sm:mx-2.5 mx-2'"
      @end="updateColumn"
    >
      <template #item="{ element: column }">
        <div
          v-if="!column.column.delete"
          :data-stage="column.column.name"
          class="flex flex-col gap-2.5 hover:bg-surface-gray-2 rounded-6"
          :class="
            compact
              ? [
                  'shrink-0 snap-start w-full px-3 min-[500px]:w-1/2 min-[500px]:p-1.5 md:w-1/3 xl:w-auto xl:min-w-40 xl:flex-1 xl:basis-0',
                  isSidebarHidden && 'lg:w-1/4',
                ]
              : 'min-w-72 w-72 p-2.5'
          "
        >
          <!-- on a phone the stage tabs above already name the stage -->
          <div
            class="flex gap-2 items-center group justify-between"
            :class="compact && 'max-[499px]:hidden'"
          >
            <div
              class="flex items-center text-base"
              :class="compact && 'min-w-0'"
            >
              <Popover bare>
                <template #trigger>
                  <Button
                    variant="ghost"
                    size="sm"
                    class="hover:!bg-surface-gray-2"
                  >
                    <IndicatorIcon :class="parseColor(column.column.color)" />
                  </Button>
                </template>
                <template #default>
                  <div
                    class="flex flex-col gap-3 px-3 py-2.5 min-w-40 rounded-6 bg-surface-elevation-2 shadow-2xl ring-1 ring-black ring-opacity-5 focus:outline-none"
                  >
                    <div class="flex gap-1">
                      <Button
                        v-for="color in colors"
                        :key="color"
                        variant="ghost"
                        @click="() => (column.column.color = color)"
                      >
                        <IndicatorIcon :class="parseColor(color)" />
                      </Button>
                    </div>
                    <div class="flex flex-row-reverse">
                      <Button
                        variant="solid"
                        :label="__('Apply')"
                        @click="updateColumn"
                      />
                    </div>
                  </div>
                </template>
              </Popover>
              <div class="text-ink-gray-9" :class="compact && 'truncate'">
                {{ column.column.name }}
              </div>
              <div v-if="compact" class="ml-1.5 shrink-0 text-ink-gray-5">
                {{ column.column.all_count }}
              </div>
            </div>
            <div class="flex">
              <Dropdown v-if="showColumnControls" :options="actions(column)">
                <template #default>
                  <Button
                    class="opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity"
                    icon="lucide-more-horizontal"
                    variant="ghost"
                  />
                </template>
              </Dropdown>
              <Button
                icon="lucide-plus"
                variant="ghost"
                :class="
                  compact &&
                  'xl:hidden xl:group-hover:inline-flex xl:group-focus-within:inline-flex'
                "
                @click="options.onNewClick(column)"
              />
            </div>
          </div>
          <div class="overflow-y-auto flex flex-col gap-2 h-full">
            <Draggable
              :list="column.data"
              group="fields"
              item-key="name"
              class="flex flex-col gap-3.5 flex-1"
              :delay="isTouchScreenDevice() ? 200 : 0"
              :data-column="column.column.name"
              @start="dragging = true"
              @end="onCardDrop"
            >
              <template #item="{ element: fields }">
                <div
                  class="relative pt-3 px-3.5 pb-2.5 rounded-6 border bg-surface-base text-base flex flex-col text-ink-gray-9"
                  :data-name="fields.name"
                  @click="options.onClick && options.onClick(fields)"
                >
                  <!-- covers the whole card so the actions row can hold its own buttons outside the link -->
                  <router-link
                    v-if="options.getRoute"
                    :to="options.getRoute(fields)"
                    class="absolute inset-0 rounded-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-gray-4"
                    :aria-label="fields[titleField] || __('No Title')"
                  />
                  <!-- clicks fall through to the card link; only tooltip triggers take hover -->
                  <div
                    class="relative pointer-events-none [&_[data-slot=trigger]]:pointer-events-auto"
                  >
                    <slot
                      name="title"
                      v-bind="{ fields, titleField, itemName: fields.name }"
                    >
                      <div class="h-5 flex items-center">
                        <div v-if="fields[titleField]">
                          {{ fields[titleField] }}
                        </div>
                        <div v-else class="text-ink-gray-4">
                          {{ __('No Title') }}
                        </div>
                      </div>
                    </slot>
                  </div>
                  <div class="border-b h-px my-2.5" />

                  <div
                    class="relative pointer-events-none [&_[data-slot=trigger]]:pointer-events-auto flex flex-col gap-3.5"
                    :class="
                      compact &&
                      '[&>*:last-child]:pr-20 xl:[&>*:last-child]:pr-0'
                    "
                  >
                    <template v-for="value in column.fields" :key="value">
                      <slot
                        name="fields"
                        v-bind="{
                          fields,
                          fieldName: value,
                          itemName: fields.name,
                        }"
                      >
                        <div v-if="fields[value]" class="truncate">
                          {{ fields[value] }}
                        </div>
                      </slot>
                    </template>
                  </div>
                  <Dropdown
                    v-if="compact"
                    align="end"
                    :options="moveOptions(column, fields)"
                  >
                    <template #default>
                      <Button
                        class="!absolute right-1 z-10 !h-11 xl:hidden"
                        :class="showActions ? 'bottom-12' : 'bottom-1'"
                        variant="ghost"
                        :aria-label="
                          __('Move {0} to another stage', [
                            fields[titleField] || fields.name,
                          ])
                        "
                        iconRight="lucide-chevron-down"
                        @click.stop
                        >{{ __('Move') }}</Button
                      >
                    </template>
                  </Dropdown>
                  <div v-if="showActions" class="border-b h-px mt-2.5 mb-2" />
                  <div
                    v-if="showActions"
                    class="relative z-10 pointer-events-none [&_button]:pointer-events-auto"
                  >
                    <slot name="actions" v-bind="{ itemName: fields.name }">
                      <div class="flex gap-2 items-center justify-between">
                        <div></div>
                        <Button
                          icon="lucide-plus"
                          variant="ghost"
                          @click.stop.prevent
                        />
                      </div>
                    </slot>
                  </div>
                </div>
              </template>
            </Draggable>
            <div
              v-if="column.column.count < column.column.all_count"
              class="flex items-center justify-center"
            >
              <Button
                :label="__('Load More')"
                @click="emit('loadMore', column.column.name)"
              />
            </div>
          </div>
        </div>
      </template>
    </Draggable>
    <div
      v-if="showColumnControls"
      class="shrink-0 min-w-64"
      :class="compact && 'max-xl:hidden'"
    >
      <Combobox
        :model-value="null"
        :options="deletedColumns"
        @update:selected-option="(e) => addColumn(e)"
      >
        <template #trigger="{ open, setOpen }">
          <Button
            class="w-full mt-2.5 mb-1 mr-5"
            :label="__('Add Column')"
            iconLeft="lucide-plus"
            @click="setOpen(!open)"
          />
        </template>
        <template #footer>
          <Button
            class="w-full"
            :label="__('Reload Columns')"
            :iconLeft="RefreshIcon"
            @click="updateColumn(null, true)"
          />
        </template>
      </Combobox>
    </div>
  </div>
</template>
<script setup>
import StageTabs from '@/components/Kanban/StageTabs.vue'
import RefreshIcon from '@/components/Icons/RefreshIcon.vue'
import IndicatorIcon from '@/components/Icons/IndicatorIcon.vue'
import { isTouchScreenDevice, colors, parseColor } from '@/utils'
import { isSidebarHidden } from '@/composables/settings'
import Draggable from 'vuedraggable'
import { Combobox, Dropdown, Popover } from 'frappe-ui'
import { computed, h, ref } from 'vue'

defineProps({
  // columns sized to the screen, with counts, stage tabs and a Move button on cards
  compact: { type: Boolean, default: false },
  showActions: { type: Boolean, default: true },
  // the menu of each column, and Add Column
  showColumnControls: { type: Boolean, default: true },
  options: {
    type: Object,
    default: () => ({
      getRoute: null,
      onClick: null,
      onNewClick: null,
    }),
  },
})

const emit = defineEmits(['update', 'loadMore'])

const kanban = defineModel({ type: Object })

const board = ref(null)
// snapping would pull the board back while a card is dragged past its edge
const dragging = ref(false)

const titleField = computed(() => {
  return kanban.value?.data?.title_field
})

const columns = computed(() => {
  if (!kanban.value?.data?.data || kanban.value.data.view_type != 'kanban')
    return []
  let _columns = kanban.value.data.data

  let has_color = _columns.some((column) => column.column?.color)
  if (!has_color) {
    _columns.forEach((column, i) => {
      column.column['color'] = colors[i % colors.length]
    })
  }
  return _columns
})

const deletedColumns = computed(() => {
  const _columns = kanban.value?.data?.kanban_columns || []
  return _columns
    ?.filter((col) => col['delete'])
    .map((col) => {
      return { label: col.name, value: col.name }
    })
})

function actions(column) {
  return [
    {
      group: __('Options'),
      hideLabel: true,
      options: [
        {
          label: __('Delete'),
          icon: 'lucide-trash-2',
          onClick: () => {
            column.column['delete'] = true
            updateColumn()
          },
        },
      ],
    },
  ]
}

function addColumn(e) {
  let column = columns.value.find((col) => col.column.name == e.value)
  column.column['delete'] = false
  columns.value.splice(columns.value.indexOf(column), 1)
  columns.value.push(column)
  updateColumn()
}

function onCardDrop(d) {
  dragging.value = false
  updateColumn(d)
}

function moveOptions(from, fields) {
  return columns.value
    .filter(({ column }) => !column.delete && column.name !== from.column.name)
    .map((to) => ({
      label: __(to.column.name),
      icon: () => h(IndicatorIcon, { class: parseColor(to.column.color) }),
      onClick: () => moveCard(fields.name, from, to),
    }))
}

function moveCard(name, from, to) {
  const oldIndex = from.data.findIndex((row) => row.name === name)
  if (oldIndex === -1) return
  to.data.unshift(...from.data.splice(oldIndex, 1))
  updateColumn({
    item: { dataset: { name } },
    from: { dataset: { column: from.column.name } },
    to: { dataset: { column: to.column.name } },
    oldIndex,
  })
}

function updateColumn(d, fetchNewColumns = false) {
  let toColumn = d?.to?.dataset.column
  let fromColumn = d?.from?.dataset.column
  let itemName = d?.item?.dataset.name

  let _columns = []
  columns.value.forEach((col) => {
    col.column['order'] = col.data.map((d) => d.name)
    if (col.column.page_length) {
      delete col.column.page_length
    }
    _columns.push(col.column)
  })

  let data = { kanban_columns: _columns, fetchNewColumns }

  if (toColumn != fromColumn) {
    data = {
      item: itemName,
      to: toColumn,
      from: fromColumn,
      fromIndex: d?.oldIndex,
      kanban_columns: _columns,
    }
  }

  emit('update', data)
}
</script>
