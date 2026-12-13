export const zar = (n: number | string) =>
  'R' + Number(n).toLocaleString('en-ZA', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).replace(/ /g, ',')
export const dateShort = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const dayMonth = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''
export const daysLeft = (d: string | null | undefined) =>
  d ? Math.max(0, Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)) : 0
export const cleanFilter = (s: string) => s.replace(/[,()%*]/g, ' ').trim()
export const waLink = (num: string, text: string) =>
  `https://wa.me/${num.replace(/[^\d]/g, '')}?text=${encodeURIComponent(text)}`
