import { call } from 'frappe-ui'
import dayjs from 'dayjs'
import { ref } from 'vue'

export const SHOWN_KEY = 'crm_simple_view_shown'

// What the simple view hides until its switch is turned on in Settings > Simple view.
export const simpleViewSwitches = [
  {
    label: 'Left menu',
    items: [
      { key: 'home', label: 'Home', route: 'Home' },
      { key: 'dashboard', label: 'Dashboard', route: 'Dashboard' },
      { key: 'deals', label: 'Deals', route: 'Deals' },
      { key: 'contacts', label: 'Contacts', route: 'Contacts' },
      { key: 'organizations', label: 'Organizations', route: 'Organizations' },
      { key: 'notes', label: 'Notes', route: 'Notes' },
      { key: 'call_logs', label: 'Call Logs', route: 'Call Logs' },
      { key: 'flow', label: 'Flow' },
    ],
  },
  {
    label: 'Buyers',
    items: [
      {
        key: 'company_fields',
        label: 'Company fields',
        description: 'Organization, website, industry, territory and similar',
        section: 'company_section',
      },
      {
        key: 'person_fields',
        label: 'Other person fields',
        description: 'Salutation, last name, gender and email',
        section: 'person_extra_section',
      },
      {
        key: 'card_icons',
        label: 'Icons on board cards',
        description: 'Emails, notes, tasks and comments, with the + menu',
      },
      {
        key: 'column_controls',
        label: 'Column controls on the board',
        description: 'The menu of each column, and Add Column on a wide window',
      },
      {
        key: 'more_tabs',
        label: 'Emails, Data and Calls tabs',
        description: 'On a buyer. Data lists the standard fields as well',
        tabs: ['Emails', 'Data', 'Calls'],
      },
      {
        key: 'sales_buttons',
        label: 'Sales buttons',
        description: 'Enrich, Assign To, Convert to Deal, email and website',
      },
    ],
  },
]

const items = simpleViewSwitches.flatMap((group) => group.items)

const shown = ref(readShown())

function readShown() {
  return (window.sysdefaults?.[SHOWN_KEY] || '').split(',').filter(Boolean)
}

export function isShown(key) {
  return shown.value.includes(key)
}

/** Saves one switch for this user; puts it back and throws when the save fails. */
export async function setShown(key, value) {
  const previous = shown.value
  shown.value = items
    .map((item) => item.key)
    .filter((k) => (k === key ? value : previous.includes(k)))
  try {
    await call('crm.api.simple_view.set_shown', { items: shown.value })
    window.sysdefaults = {
      ...window.sysdefaults,
      [SHOWN_KEY]: shown.value.join(','),
    }
  } catch (error) {
    shown.value = previous
    throw error
  }
}

function isPartShown(matches) {
  const item = items.find(matches)
  return !item || isShown(item.key)
}

export function isRouteShown(routeName) {
  return isPartShown((item) => item.route === routeName)
}

export function isLeadTabShown(tabName) {
  return isPartShown((item) => item.tabs?.includes(tabName))
}

export function shownLeadSections(sections) {
  return (sections || []).filter((section) =>
    isPartShown((item) => item.section === section.name),
  )
}

/** The chat link for a number, or '' when it has no country code: wa.me needs one. */
export function whatsappChatUrl(phone) {
  const number = (phone || '').trim()
  if (!/^(\+|00)/.test(number)) return ''
  const digits = number.replace(/\D/g, '').replace(/^0+/, '')
  return digits ? `https://wa.me/${digits}` : ''
}

/** A follow-up date for a board card; `late` when it has passed on a buyer not won or lost. */
export function followUpCell(date, statusType, today = undefined) {
  if (!date) return { label: '', late: false }
  const closed = ['Won', 'Lost'].includes(statusType)
  return {
    label: dayjs(date).format('D MMM'),
    late: !closed && dayjs(date).isBefore(dayjs(today), 'day'),
  }
}
