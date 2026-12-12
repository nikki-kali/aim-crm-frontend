// Sales Reps use only the sales rep app (/rep, src/rep), scoped to their own
// leads and doctors. Staff use the full CRM scoped to their own records.
// Admins see everything.
export const ROLES = ['admin', 'sales_rep', 'staff']

export const ROLE_LABELS = {
  admin: 'Admin',
  sales_rep: 'Sales Rep',
  staff: 'Staff',
}

export const ROLE_DESCRIPTIONS = {
  admin: 'Full access, plus Reports, Automations, and Users',
  sales_rep: 'Sales rep app only: own leads, doctors, cases and sales',
  staff: 'Own leads, clients, cases & pipeline — no lead notifications',
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role
}
