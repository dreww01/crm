const FIELD = 'custom_follow_up_date'

/** The list request for buyers to message by `today`: 500 at most, oldest date first. */
export function dueBuyersRequest(statuses, today) {
  const closed = statuses
    .filter((status) => ['Won', 'Lost'].includes(status.type))
    .map((status) => status.name)
  return {
    doctype: 'CRM Lead',
    fields: [
      'name',
      'lead_name',
      'mobile_no',
      'status',
      'custom_size',
      'custom_area',
      FIELD,
    ],
    filters: [
      [FIELD, 'is', 'set'],
      [FIELD, '<=', today],
      ['converted', '=', 0],
      ...(closed.length ? [['status', 'not in', closed]] : []),
    ],
    order_by: `${FIELD} asc, modified asc`,
    limit_page_length: 500,
  }
}

export function groupDueBuyers(buyers, today) {
  return [
    {
      key: 'late',
      label: __('Late'),
      buyers: buyers.filter((buyer) => buyer[FIELD] < today),
    },
    {
      key: 'today',
      label: __('Today'),
      buyers: buyers.filter((buyer) => buyer[FIELD] >= today),
    },
  ].filter((group) => group.buyers.length)
}
