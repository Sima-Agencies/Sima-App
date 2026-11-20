const artworkFields={headline:120,body:400,cta:200};
export const draftFields={
  flyer:artworkFields,poster:artworkFields,social:artworkFields,card:artworkFields,
  profile:{headline:120,subtitle:200,contact:200,summary:2000,services:2000,mission:1000,experience:2000},
  cv:{headline:120,subtitle:200,contact:200,summary:2000,experience:2000,education:1000,skills:1000},
  campaign:{subject:200,message:4000},
  email:{summary:2000,nextAction:500},
  salesDocument:{title:200,items:1600,notes:2000},
  graphic:{headline:120,body:400,cta:100,style:300},
  followups:{plan:3000},
} as const;
export type DraftKind=keyof typeof draftFields;
export function isDraftKind(kind:string):kind is DraftKind{return Object.hasOwn(draftFields,kind);}
