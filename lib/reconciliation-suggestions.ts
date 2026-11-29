import type {BankTransaction} from './reconciliation.ts';

export type ReconciliationCandidate={type:NonNullable<BankTransaction['matchType']>;id:string;label:string;amount:number;reference?:string};

const compact=(value:string)=>value.toUpperCase().replace(/[^A-Z0-9]/g,'');

export function suggestedBankMatch(row:BankTransaction,candidates:ReconciliationCandidate[],used:Set<string>){
 if(row.matchId)return null;
 const evidence=compact(row.reference+' '+row.description);
 const possible=candidates.filter(candidate=>{
  if(Math.abs(candidate.amount-row.amount)>0.01||used.has(candidate.type+':'+candidate.id))return false;
  const identifiers=[candidate.reference||'',candidate.label.split(' · ')[0]].map(compact).filter(value=>value.length>=5);
  return identifiers.some(value=>evidence.includes(value));
 });
 return possible.length===1?possible[0]:null;
}

export function possibleRepeatedBankEntries(row:BankTransaction,rows:BankTransaction[]){
 const description=compact(row.description),reference=compact(row.reference);
 return rows.filter(other=>other.id!==row.id&&other.date===row.date&&Math.abs(other.amount-row.amount)<0.01&&compact(other.description)===description&&compact(other.reference)===reference).length;
}
