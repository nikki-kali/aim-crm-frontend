// Leadership uses only the Leadership Portal (/leadership, src/leadership).
// Sales Reps use only the sales rep app (/rep, src/rep), scoped to their own
// leads and doctors. Staff use only the CRM, scoped to their own records.
// Admins see all three.
export const ROLES = ['admin', 'leadership', 'sales_rep', 'staff']

export const ROLE_LABELS = {
  admin: 'Admin',
  leadership: 'Leadership',
  sales_rep: 'Sales Rep',
  staff: 'Staff',
}

export const ROLE_DESCRIPTIONS = {
  admin: 'Everything: Leadership Portal, sales rep app and CRM',
  leadership: 'Leadership Portal only: company figures',
  sales_rep: 'Sales rep app only: own leads, doctors, cases and sales',
  staff: 'CRM only: own leads, clients, cases & pipeline, no lead notifications',
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role
}
