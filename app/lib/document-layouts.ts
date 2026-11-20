export const documentLayoutIds = [
 'modern','classic','minimal','executive','ledger','studio','type-led','banded','boxed','compact','contrast','editorial','column',
] as const;
export type DocumentLayoutId=typeof documentLayoutIds[number];
export const documentLogoPositions=['left','right','center','inline'] as const;
export const documentTypefaces=['sans','serif','humanist','geometric','mono'] as const;
type LogoPosition=typeof documentLogoPositions[number];
type Typeface=typeof documentTypefaces[number];
export const documentTypeStacks:Record<Typeface,string>={
 sans:'Arial, sans-serif',serif:'Georgia, serif',humanist:'Trebuchet MS, Arial, sans-serif',
 geometric:'Manrope, Arial, sans-serif',mono:'Courier New, monospace',
};
export const documentLayouts:Record<DocumentLayoutId,{name:string;description:string;logo:LogoPosition;typeface:Typeface}>={
 modern:{name:'Modern',description:'Colour rule and clear totals',logo:'left',typeface:'sans'},
 classic:{name:'Classic',description:'Traditional bordered document',logo:'left',typeface:'serif'},
 minimal:{name:'Minimal',description:'Quiet lines and a light table',logo:'left',typeface:'sans'},
 executive:{name:'Executive',description:'Dark heading band and right logo',logo:'right',typeface:'humanist'},
 ledger:{name:'Ledger',description:'Grid lines and aligned figures',logo:'inline',typeface:'mono'},
 studio:{name:'Studio',description:'Centred identity and rounded panels',logo:'center',typeface:'geometric'},
 'type-led':{name:'Type-led',description:'Large typography and sparse lines',logo:'right',typeface:'geometric'},
 banded:{name:'Banded',description:'Strong table header and striped rows',logo:'left',typeface:'humanist'},
 boxed:{name:'Boxed',description:'Framed customer and totals blocks',logo:'inline',typeface:'sans'},
 compact:{name:'Compact',description:'Tighter spacing for longer item lists',logo:'inline',typeface:'sans'},
 contrast:{name:'High contrast',description:'Bold dark table and visible dividers',logo:'center',typeface:'sans'},
 editorial:{name:'Editorial',description:'Serif headings and fine rules',logo:'right',typeface:'serif'},
 column:{name:'Column',description:'Asymmetric header and shaded details',logo:'left',typeface:'humanist'},
};

export function normalizedBusinessName(name:string){
 return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
}
export function businessDocumentLogo(brand:{business:string;logo:string}){
 const name=normalizedBusinessName(brand.business);
 if(brand.logo==='/assets/sima-logo.png'&&!['sima','sima digital agencies','sima digital agencies (pty) ltd'].includes(name))return '';
 if(brand.logo==='/assets/luleka-farming.png'&&name!=='luleka farming')return '';
 return brand.logo;
}

export type SalesGroup={id:string;name:string};
export function salesLineSections<T extends {groupId?:string}>(lines:T[],groups:SalesGroup[]){
 const sections=[{id:'',name:'',items:[] as {line:T;index:number}[]},...groups.map(group=>({...group,items:[] as {line:T;index:number}[]}))];
 const byId=new Map(sections.map(section=>[section.id,section]));
 lines.forEach((line,index)=>(byId.get(line.groupId||'')||sections[0]).items.push({line,index}));
 return sections;
}
