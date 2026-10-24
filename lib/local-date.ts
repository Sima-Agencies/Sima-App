export function localDate(value=new Date()) {
  return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
}
export function dateAfterDays(days:number) {
  const value=new Date();value.setDate(value.getDate()+days);return localDate(value);
}
