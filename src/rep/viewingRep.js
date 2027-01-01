// An admin in the sales rep app looks at one rep at a time. The choice is kept
// for this visit; a sales rep always gets their own data from the server.
let rep = null // { id, name }, admins only

export const viewingRep = () => rep
export const setViewingRep = (next) => { rep = next }
