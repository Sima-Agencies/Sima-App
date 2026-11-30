'use client';
import { useState, type ReactNode } from 'react';

export function ClientDeliveryTabs({ files, documents, history }: { files: ReactNode; documents: ReactNode; history: ReactNode }) {
  const [active, setActive] = useState('Files');
  const tabs = [{ name: 'Files', body: files }, { name: 'Documents', body: documents }, { name: 'History', body: history }];
  return <section className="panel client-delivery-library" id="files">
    <nav className="client-file-sections" aria-label="Client project sections">
      {tabs.map(tab => <button type="button" className={'btn ' + (active === tab.name ? 'primary' : '')} key={tab.name} aria-pressed={active === tab.name} onClick={() => setActive(tab.name)}>{tab.name}</button>)}
    </nav>
    {tabs.find(tab => tab.name === active)?.body}
  </section>;
}
