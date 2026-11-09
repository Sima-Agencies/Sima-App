import type {LucideIcon} from 'lucide-react';

// Keep the existing component contract so every board retains its placement,
// while replacing the former CSS 3-D objects with Sima project photography.
const images:Record<string,{src:string,alt:string}>={
 home:{src:'/assets/sima-neon.jpg',alt:'Sima neon brand installation'},
 create:{src:'/assets/creative-work.jpg',alt:'Creative work in progress'},
 brand:{src:'/assets/sima-glow.jpg',alt:'Sima bird illuminated in a rock design'},
 assets:{src:'/assets/creative-work.jpg',alt:'Design assets on a workspace'},
 finance:{src:'/assets/business-workspace.jpg',alt:'Business owner reviewing documents'},
 crm:{src:'/assets/business-team.jpg',alt:'Business team working together'},
 operations:{src:'/assets/business-team.jpg',alt:'Team collaborating'},
 tasks:{src:'/assets/business-workspace.jpg',alt:'Planning work at a desk'},
 projects:{src:'/assets/business-team.jpg',alt:'Project team collaborating'},
 growth:{src:'/assets/business-team.jpg',alt:'Business team exploring opportunities'},
 website:{src:'/assets/digital-support.jpg',alt:'Digital services and support'},
 compliance:{src:'/assets/business-workspace.jpg',alt:'Business records ready for review'},
 profile:{src:'/assets/sima-neon.jpg',alt:'Sima brand display'},
 desk:{src:'/assets/digital-support.jpg',alt:'Support specialist at work'},
};
export function DimensionalIcon({icon:Icon,kind}:{icon:LucideIcon,kind:string}){
 const image=images[kind]||images.home;
 return <div className={'dimensional-scene board-image board-image-'+kind} aria-hidden="true"><img src={image.src} alt="" loading={kind==='home'?'eager':'lazy'}/><span className="board-image-glow"/><span className="board-image-symbol"><Icon size={23} strokeWidth={1.8}/></span></div>;
}
