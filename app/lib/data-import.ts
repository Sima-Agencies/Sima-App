import {z} from 'zod';
export const identityImportSchema=z.object({registeredName:z.string().trim().min(2).max(160),registrationNumber:z.string().regex(/^\d{4}\/\d{6}\/\d{2}$/),taxReference:z.string().max(100).optional(),physicalAddress:z.string().max(1000).optional()});
export function parseIncomeCsv(text:string){
 if(text.length>200000)throw Error('Use a CSV smaller than 200 KB.');
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('Unclosed CSV quote.');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);
 if(rows.length<2||rows.length>501)throw Error('Use between 1 and 500 income rows.');
 if(rows.shift()!.map(v=>v.trim().toLowerCase()).join(',')!=='date,description,amount')throw Error('Headers must be date,description,amount.');
 return rows.map((r,index)=>{const amount=Number(r[2]);if(r.length!==3||!/^\d{4}-\d{2}-\d{2}$/.test(r[0])||!r[1].trim()||r[1].length>200||!r[2].trim()||!Number.isFinite(amount)||amount<=0||amount>1e12)throw Error('Check income row '+(index+2)+'. Use YYYY-MM-DD dates and positive amounts without currency symbols.');return {date:r[0],title:r[1].trim(),amount};});
}
