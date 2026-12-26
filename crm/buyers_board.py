"""Turns a new CRM site into the simple buyers board: a phone number, a size, an area, six stages
and a follow-up date for each buyer.

    bench --site <site> execute crm.buyers_board.setup

Running it again puts the fields, labels, filters, forms and start page below back, over changes
made in the app. Saved views and stages that are already there stay as they are.
It adds no buyers and deletes none.
"""

import json

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields
from frappe.custom.doctype.property_setter.property_setter import make_property_setter

from crm.demo.api import DEMO_DISCARDED_KEY
from crm.fcrm.doctype.crm_view_settings.crm_view_settings import (
	create,
	create_or_update_standard_view,
	get_default_view_key,
)

LEAD = "CRM Lead"
USER = "Administrator"
BOARD = "Buyers board"

STAGES = [
	{"lead_status": "Needs reply", "type": "Open", "color": "red"},
	{"lead_status": "Ready", "type": "Ongoing", "color": "green"},
	{"lead_status": "Said later", "type": "On Hold", "color": "orange"},
	{"lead_status": "Quiet after price", "type": "On Hold", "color": "amber"},
	{"lead_status": "Delivered", "type": "Won", "color": "teal"},
	{"lead_status": "No go", "type": "Lost", "color": "gray"},
]

# the stages crm.install adds to every new site
STOCK_STAGES = ["New", "Contacted", "Nurture", "Qualified", "Converted", "Unqualified", "Junk"]

FIELDS = [
	{
		"fieldname": "custom_size",
		"label": "Size",
		"fieldtype": "Select",
		"options": "\nBig one (27k)\nSmall one (19k)",
		"insert_after": "mobile_no",
	},
	{"fieldname": "custom_area", "label": "Area", "fieldtype": "Data", "insert_after": "custom_size"},
	{
		"fieldname": "custom_follow_up_date",
		"label": "Follow-up date",
		"fieldtype": "Date",
		"insert_after": "custom_area",
	},
	{
		"fieldname": "custom_note",
		"label": "Note",
		"fieldtype": "Small Text",
		"insert_after": "custom_follow_up_date",
	},
]

LABELS = {"first_name": "Name", "mobile_no": "Phone", "status": "Stage"}

# which fields the list offers as standard filters
STANDARD_FILTERS = {
	"mobile_no": 1,
	"email": 0,
	"organization": 0,
	"status": 0,
	"converted": 0,
	"lead_temperature": 0,
}

QUICK_FILTERS = ["lead_name", "mobile_no"]

CARD_FIELDS = ["custom_size", "custom_area", "custom_follow_up_date"]


def _section(name, columns, **options):
	return {
		"name": name,
		**options,
		"columns": [{"name": column, "fields": fields} for column, fields in columns.items()],
	}


# Settings > Simple view hides person_extra_section and company_section by these names
LAYOUTS = {
	"Quick Entry": [
		_section(
			"buyer_section",
			{"column_buyer1": ["first_name"], "column_buyer2": ["mobile_no"]},
			hideBorder=True,
		),
		_section(
			"product_section",
			{"column_product1": ["custom_size"], "column_product2": ["custom_area"]},
			hideBorder=True,
		),
		_section(
			"next_step_section",
			{"column_next_step1": ["status"], "column_next_step2": ["custom_follow_up_date"]},
			hideBorder=True,
		),
		_section("note_section", {"column_b3": ["custom_note"]}, hideBorder=True),
		_section(
			"person_extra_section",
			{"column_p1": ["salutation", "last_name"], "column_p2": ["gender", "email"]},
			label="Other details",
		),
		_section(
			"company_section",
			{
				"column_c1": ["organization", "company_description", "website", "annual_revenue"],
				"column_c2": ["territory", "industry", "no_of_employees", "lead_owner"],
				"column_c3": ["linkedin", "twitter", "facebook"],
			},
			label="Company",
		),
	],
	"Side Panel": [
		_section(
			"buyer_section",
			{
				"column_b1": [
					"first_name",
					"mobile_no",
					"custom_size",
					"custom_area",
					"status",
					"custom_follow_up_date",
					"custom_note",
				]
			},
			label="Buyer",
			opened=True,
		),
		_section(
			"person_extra_section",
			{"column_p1": ["salutation", "last_name", "gender", "email"]},
			label="Other details",
			opened=True,
		),
		_section(
			"company_section",
			{
				"column_c1": [
					"organization",
					"company_description",
					"website",
					"territory",
					"industry",
					"no_of_employees",
					"job_title",
					"source",
					"lead_owner",
					"linkedin",
					"twitter",
					"facebook",
				]
			},
			label="Company",
			opened=True,
		),
	],
}


def setup():
	frappe.set_user(USER)
	skip_guided_setup()
	set_stages()
	create_custom_fields({LEAD: FIELDS})
	set_field_properties()
	set_layouts()
	set_quick_filters()
	set_board_views()
	frappe.clear_cache()


def skip_guided_setup():
	"""The guided setup would also fill a new site with demo leads and deals."""
	frappe.db.set_single_value("FCRM Settings", "setup_completed", 1)
	frappe.db.set_default(DEMO_DISCARDED_KEY, "1")


def set_stages():
	"""Add the six stages. A stock stage goes, unless a lead is still in it."""
	for position, stage in enumerate(STAGES, 1):
		if not frappe.db.exists("CRM Lead Status", stage["lead_status"]):
			frappe.get_doc({"doctype": "CRM Lead Status", "position": position, **stage}).insert()
	for name in STOCK_STAGES:
		if frappe.db.exists("CRM Lead Status", name) and not frappe.db.exists(LEAD, {"status": name}):
			frappe.delete_doc("CRM Lead Status", name)


def set_field_properties():
	for fieldname, label in LABELS.items():
		make_property_setter(LEAD, fieldname, "label", label, "Data", is_system_generated=False)
	for fieldname, value in STANDARD_FILTERS.items():
		make_property_setter(LEAD, fieldname, "in_standard_filter", value, "Check", is_system_generated=False)


def set_layouts():
	for layout_type, sections in LAYOUTS.items():
		name = f"{LEAD}-{layout_type}"
		if frappe.db.exists("CRM Fields Layout", name):
			doc = frappe.get_doc("CRM Fields Layout", name)
		else:
			doc = frappe.new_doc("CRM Fields Layout", dt=LEAD, type=layout_type)
		doc.layout = json.dumps(sections)
		doc.save()


def set_quick_filters():
	filters = {"dt": LEAD, "type": "Quick Filters"}
	name = frappe.db.exists("CRM Global Settings", filters)
	doc = (
		frappe.get_doc("CRM Global Settings", name)
		if name
		else frappe.new_doc("CRM Global Settings", **filters)
	)
	doc.json = json.dumps(QUICK_FILTERS)
	doc.save()


def set_board_views():
	"""Open on the board, and give the plain Kanban view the same cards."""
	view = {
		"doctype": LEAD,
		"type": "kanban",
		"order_by": "modified desc",
		"column_field": "status",
		"title_field": "lead_name",
		"kanban_columns": [{"name": s["lead_status"], "color": s["color"]} for s in STAGES],
		"kanban_fields": CARD_FIELDS,
		"rows": ["name", "lead_name", "status", *CARD_FIELDS],
	}
	owned = {"dt": LEAD, "type": "kanban", "user": USER}
	board = frappe.db.exists("CRM View Settings", {**owned, "label": BOARD, "is_standard": 0})
	if not board:
		board = create({**view, "label": BOARD}).name
	if not frappe.db.exists("CRM View Settings", {**owned, "is_standard": 1}):
		create_or_update_standard_view({**view, "label": "Kanban", "load_default_columns": True})
	frappe.defaults.set_user_default(get_default_view_key(LEAD), str(board), USER)
	frappe.defaults.set_user_default("crm_landing_page", "Leads", USER)
