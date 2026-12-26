import frappe
from frappe.tests import IntegrationTestCase

from crm.buyers_board import STAGES, STOCK_STAGES, set_stages, skip_guided_setup
from crm.www.crm import will_see_guided_setup


class TestBuyersBoard(IntegrationTestCase):
	"""The steps that change no table columns, so the test can roll them back."""

	def setUp(self):
		for name in STOCK_STAGES:
			if not frappe.db.exists("CRM Lead Status", name):
				frappe.get_doc({"doctype": "CRM Lead Status", "lead_status": name, "type": "Open"}).insert()

	def tearDown(self):
		frappe.db.rollback()

	def stages(self):
		return frappe.get_all("CRM Lead Status", order_by="position", pluck="name")

	def test_the_six_stages_replace_the_stock_ones(self):
		frappe.db.delete("CRM Lead", {"status": ["in", STOCK_STAGES]})
		set_stages()
		set_stages()
		self.assertEqual(self.stages(), [stage["lead_status"] for stage in STAGES])

	def test_a_stock_stage_with_a_lead_in_it_stays(self):
		lead = frappe.get_doc({"doctype": "CRM Lead", "first_name": "Test", "status": "Nurture"}).insert()
		set_stages()
		self.assertIn("Nurture", self.stages())
		self.assertEqual(frappe.db.get_value("CRM Lead", lead.name, "status"), "Nurture")

	def test_no_guided_setup_and_no_demo_data(self):
		frappe.db.set_single_value("FCRM Settings", "setup_completed", 0)
		skip_guided_setup()
		self.assertFalse(will_see_guided_setup())
