import re

import frappe
from frappe import _

from crm.utils import sales_user_only

SHOWN_KEY = "crm_simple_view_shown"


@frappe.whitelist(methods=["POST"])
@sales_user_only
def set_shown(items: list[str]):
	"""Save which hidden parts of the CRM the user turned back on (Settings > Simple view)."""
	if not all(re.fullmatch(r"[a-z_]+", item) for item in items):
		frappe.throw(_("Invalid Simple view setting"))
	if items:
		frappe.defaults.set_user_default(SHOWN_KEY, ",".join(items))
	else:
		frappe.defaults.clear_user_default(SHOWN_KEY)
