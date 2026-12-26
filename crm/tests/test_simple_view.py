import frappe
from frappe.tests import IntegrationTestCase

from crm.api.simple_view import SHOWN_KEY, set_shown


class TestSimpleView(IntegrationTestCase):
	def test_choices_are_a_user_default(self):
		set_shown(["deals", "company_fields"])
		self.assertEqual(frappe.defaults.get_user_default(SHOWN_KEY), "deals,company_fields")

	def test_nothing_shown_clears_the_choices(self):
		set_shown(["deals"])
		set_shown([])
		self.assertIsNone(frappe.defaults.get_user_default(SHOWN_KEY))

	def test_rejects_values_that_are_not_switch_names(self):
		self.assertRaises(frappe.ValidationError, set_shown, ["deals,notes"])
