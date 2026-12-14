const southAfrica = 'Africa/Johannesburg';
const currency = new Intl.NumberFormat('en-ZA', {style:'currency',currency:'ZAR'});
const dates = new Intl.DateTimeFormat('en-ZA', {day:'numeric',month:'short',year:'numeric',timeZone:southAfrica});

export function formatMoney(amount:number) {
  return currency.format(amount);
}

export function formatDate(value:string | Date) {
  if (!value) return '—';
  const dateOnly = typeof value === 'string' && /^\d{4}[-/]\d{2}[-/]\d{2}$/.test(value);
  const date = dateOnly ? new Date(value.replaceAll('/', '-') + 'T12:00:00+02:00') : new Date(value);
  return Number.isFinite(date.getTime()) ? dates.format(date) : '—';
}

export function daysLate(due:string, today:string) {
  const asDay = (value:string) => Date.parse(value.slice(0,10).replaceAll('/', '-') + 'T12:00:00Z');
  return Math.max(0, Math.floor((asDay(today) - asDay(due)) / 86_400_000)) || 0;
}

export function lateLabel(days:number) {
  return `${days} ${days === 1 ? 'day' : 'days'} late`;
}
