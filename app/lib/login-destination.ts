export const BUSINESS_HOME = '/business';

export function salesReturnPath(value?:string|null):string {
  return value&&/^\/invoice\/[a-f0-9-]{72}$/.test(value)?value:BUSINESS_HOME;
}
