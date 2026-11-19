import {z} from 'zod';

export const bankTransactionSchema=z.object({
 id:z.string().min(1).max(100),
 date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value),
 description:z.string().trim().min(1).max(300),
 amount:z.number().finite().min(-1e12).max(1e12).refine(value=>value!==0),
 reference:z.string().max(120).default(''),
 source:z.enum(['manual','csv','bank-link']).default('manual'),
 matchType:z.enum(['invoice-payment','expense','income']).optional(),
 matchId:z.string().max(100).optional(),
 createdAt:z.string().max(40)
});
export type BankTransaction=z.infer<typeof bankTransactionSchema>;

function csvRows(input:string){
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
 for(let i=0;i<input.length;i++){
  const char=input[i];
  if(char==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(char===','&&!quoted){row.push(cell);cell='';}
  else if((char==='\n'||char==='\r')&&!quoted){if(char==='\r'&&input[i+1]==='\n')i++;row.push(cell);if(row.some(value=>value.trim()))rows.push(row);row=[];cell='';}
  else cell+=char;
 }
 if(quoted)throw Error('The CSV has an unclosed quoted field.');
 row.push(cell);if(row.some(value=>value.trim()))rows.push(row);
 return rows;
}
export function bankTransactionKey(row:Pick<BankTransaction,'date'|'description'|'amount'|'reference'>){return [row.date,row.amount.toFixed(2),row.reference.trim().toLowerCase(),row.description.trim().toLowerCase()].join('|')}
export function parseBankCsv(input:string,existing:BankTransaction[]=[],at=new Date().toISOString()){
 if(input.length>1000000)throw Error('The statement is too large. Import at most 500 rows at a time.');
 const rows=csvRows(input.replace(/^\uFEFF/,''));
 if(rows.length<2)throw Error('Add a header and at least one transaction.');
 const headers=rows[0].map(value=>value.trim().toLowerCase());
 const column=(name:string)=>headers.indexOf(name);
 for(const required of ['date','description','amount'])if(column(required)<0)throw Error(`Missing ${required} column. Use date,description,amount,reference.`);
 if(rows.length>501)throw Error('Import at most 500 transactions at a time.');
 const known=new Map<string,number>();for(const row of existing){const key=bankTransactionKey(row);known.set(key,(known.get(key)||0)+1)}const seen=new Map<string,number>(),result:BankTransaction[]=[];
 for(const [index,row] of rows.slice(1).entries()){
  const amount=Number((row[column('amount')]||'').trim());
  const parsed=bankTransactionSchema.safeParse({id:crypto.randomUUID(),date:(row[column('date')]||'').trim(),description:(row[column('description')]||'').trim(),amount,reference:column('reference')<0?'':(row[column('reference')]||'').trim(),source:'csv',createdAt:at});
  if(!parsed.success)throw Error(`Check statement row ${index+2}. Dates must be YYYY-MM-DD and amounts must use a decimal point. Money paid out should be negative.`);
  const key=bankTransactionKey(parsed.data),count=(seen.get(key)||0)+1;seen.set(key,count);if(count>(known.get(key)||0))result.push(parsed.data);
 }
 return result;
}
