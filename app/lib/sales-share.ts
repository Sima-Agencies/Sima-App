import type {SalesKind} from './sales-document';

// Invoice links created before document types were added used the bare invoice ID.
export const salesShareKey=(kind:SalesKind,id:string)=>kind==='invoice'?id:kind+':'+id;
export function parseSalesShareKey(key:string):{kind:SalesKind;id:string}{
  if(key.startsWith('quote:'))return {kind:'quote',id:key.slice(6)};
  if(key.startsWith('receipt:'))return {kind:'receipt',id:key.slice(8)};
  return {kind:'invoice',id:key};
}
