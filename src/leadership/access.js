// Which screens open after sign-in. The server decides who is in the portal
// (user.leadership) and checks it again on every request.
import { savedView } from './device'

export const hasTwoViews = (user) => user?.leadership === true && user.role === 'sales_rep'

export function homePathFor(user) {
  if (user?.leadership === true) {
    if (!hasTwoViews(user)) return '/leadership'
    return { lead: '/leadership', rep: '/rep' }[savedView()] || '/leadership/view'
  }
  return user?.role === 'sales_rep' ? '/rep' : '/dashboard'
}
