// Which of the three apps each person may open:
//   admin       CRM, Leadership Portal and sales rep app
//   leadership  the portal only
//   staff       the CRM only
//   sales_rep   the sales rep app only, plus the portal for a rep who was
//               given it by name (user.leadership)
// The server decides who is in the portal (user.leadership) and checks every
// request itself (backend utils/views.js); this only picks the screens.
import { savedView } from './device'

export const VIEW_PATHS = { crm: '/dashboard', lead: '/leadership', rep: '/rep' }

export function viewsFor(user) {
  switch (user?.role) {
    case 'admin': return user.leadership === true ? ['crm', 'lead', 'rep'] : ['crm', 'rep']
    case 'leadership': return ['lead']
    case 'sales_rep': return user.leadership === true ? ['lead', 'rep'] : ['rep']
    default: return ['crm']
  }
}

export const canOpen = (user, view) => viewsFor(user).includes(view)

// The view last chosen on this phone, else the CRM. A sales rep with both is
// asked the first time.
export function homePathFor(user) {
  const views = viewsFor(user)
  const saved = savedView()
  if (views.includes(saved)) return VIEW_PATHS[saved]
  return views.length > 1 && views[0] === 'lead' ? '/leadership/view' : VIEW_PATHS[views[0]]
}
