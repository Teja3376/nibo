// Google sends the person back to nibo://auth; the waiting sign-in reads it, so there is no page to open.
export const redirectSystemPath = ({ path }: { path: string; initial: boolean }) => (/(^|\/)auth(\?|$)/.test(path) ? '/' : path);
