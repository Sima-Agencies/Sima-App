'use client';
import {DimensionalIcon} from './dimensional-icon';
import {UserRound} from 'lucide-react';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {BrandMedia} from './brand-media';
import {BusinessRecord} from './business-home';
import {ProfileEditor} from './profile-editor';
import {ProfileLinks} from './business-functions';
export function ProfileWorkspace({data,workspace,role,demo,revision,save,reload,onOpen}:{data:Workspace,workspace:string,role:string,demo:boolean,revision:number,save:(w:Workspace)=>Promise<boolean>,reload:()=>Promise<void>,onOpen:(view:string,tab?:string)=>void}){
 const [tab,setTab]=useState('Business details');const brand=data.brand,cover=data.publicProfile.cover;
 return <div className="profile-workspace"><section className="business-identity-card panel"><DimensionalIcon icon={UserRound} kind="profile"/><div className="business-identity-cover" style={{backgroundColor:brand.primary}}>{cover?<img src={cover} alt={brand.business+' cover'}/>:<><span>YOUR BUSINESS. YOUR STORY.</span><i/><i/></>}</div><div className="business-identity-body"><div className="business-identity-logo">{brand.logo?<img src={brand.logo} alt={brand.business}/>:<strong>{brand.business[0]||'B'}</strong>}</div><div><span className="eyebrow">BUSINESS PROFILE</span><h1>{brand.business||'Your business name'}</h1><p>{brand.tagline||brand.industry||'Make this space yours.'}</p><div className="identity-contact-row">{[brand.email,brand.phone,brand.website].filter(Boolean).map(v=><span key={v}>{v}</span>)}</div></div><button className="btn" onClick={()=>setTab('Logo & cover')}>Edit logo & cover ↗</button></div></section><div className="profile-section-tabs" aria-label="Business profile sections">{['Business details','Logo & cover','Public profile','Profile connections'].map(t=><button className={tab===t?'active':''} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>{tab==='Business details'&&<BusinessRecord key={workspace} data={data} save={save} readOnly={!['owner','editor'].includes(role)}/>} {tab==='Logo & cover'&&<BrandMedia data={data} role={role} save={save}/>} {tab==='Public profile'&&<ProfileEditor hideMedia data={data} workspace={workspace} role={role} demo={demo} revision={revision} save={save} reload={reload}/>} {tab==='Profile connections'&&<ProfileLinks data={data} onOpen={onOpen}/>}</div>;
}
