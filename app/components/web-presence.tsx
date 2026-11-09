'use client';
import {ExternalLink, MapPin, SearchCheck, Store} from 'lucide-react';
import type {Workspace} from '../lib/workspace';

function safeWebsite(value:string){try{const url=new URL(value.startsWith('http')?value:'https://'+value);return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}}

export function WebPresence({data}:{data:Workspace}){
 const name=data.brand.business||data.businessDetails?.tradingName||'';
 const address=data.businessDetails?.physicalAddress||'';
 const website=safeWebsite(data.brand.website);
 const mapUrl='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([name,address].filter(Boolean).join(', '));
 return <section className="panel form-panel web-presence"><div className="section-heading"><div><span className="eyebrow">BE FOUND ONLINE</span><h2>Search & location</h2><p>Give customers a clear way to find your business, then manage its presence through your own Google account.</p></div><SearchCheck size={30}/></div><div className="home-tool-grid"><article className="note-card"><MapPin size={25}/><h3>Your business on Maps</h3><p>{address||'Add a physical address in Business Profile to prepare a more precise Maps search.'}</p><a className="btn" href={mapUrl} target="_blank" rel="noopener noreferrer">Find on Google Maps <ExternalLink size={15}/></a></article><article className="note-card"><Store size={25}/><h3>Google Business Profile</h3><p>Claim or add your business listing, set your hours and services, and confirm ownership with Google.</p><a className="btn" href="https://www.google.com/business/" target="_blank" rel="noopener noreferrer">Set up your listing <ExternalLink size={15}/></a></article><article className="note-card"><SearchCheck size={25}/><h3>Google Search</h3><p>{website?'Use Search Console to verify your website, submit a sitemap and review search visibility.':'Add your website in Business Profile when it is ready for Search Console.'}</p><a className="btn" href="https://search.google.com/search-console/about" target="_blank" rel="noopener noreferrer">Open Search Console <ExternalLink size={15}/></a>{website&&<a className="text-btn" href={website} target="_blank" rel="noopener noreferrer">Open your website ↗</a>}</article></div><p className="muted">These actions open Google. This workspace does not claim that a listing is verified or that a site is indexed. Google account connection requires OAuth configuration and your approval.</p></section>;
}
