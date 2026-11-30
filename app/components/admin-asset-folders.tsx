'use client';
import { useState } from 'react';
import { Download, FolderOpen, Upload } from 'lucide-react';
import { assetCategories, suggestAssetCategory } from '../lib/asset-categories';

export type AdminAsset = { id: string; name: string; category: string; approved?: boolean };

export function AdminAssetFolders({ workspace, files, onUpdated }: {
  workspace: string; files: AdminAsset[]; onUpdated: () => Promise<void>;
}) {
  const [destination, setDestination] = useState('Automatic');
  const [folder, setFolder] = useState('All files');
  const [hover, setHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const endpoint = '/api/admin/files?workspace=' + encodeURIComponent(workspace);
  const filtered = files.filter(file => folder === 'All files' || (folder === 'Approved' ? file.approved : file.category === folder));
  async function upload(selection: File[]) {
    if (!selection.length || busy) return;
    setBusy(true);
    setMessage('Uploading ' + selection.length + (selection.length === 1 ? ' file…' : ' files…'));
    const failures: string[] = [];
    for (const file of selection) {
      try {
        const payload = new FormData();
        payload.set('file', file);
        payload.set('category', destination === 'Automatic' ? suggestAssetCategory(file.name) : destination);
        const response = await fetch(endpoint, { method: 'POST', body: payload });
        const parsed = await response.json() as { error?: string };
        if (!response.ok) throw Error(parsed.error || 'Upload failed.');
      } catch (error) {
        failures.push(file.name + ': ' + (error instanceof Error ? error.message : 'Upload failed.'));
      }
    }
    await onUpdated();
    setFolder('All files');
    const count = selection.length - failures.length;
    setMessage([count + (count === 1 ? ' file saved.' : ' files saved.'), ...failures].join(' '));
    setBusy(false);
  }
  async function move(id: string, category: string) {
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, category }) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw Error(payload.error);
      await onUpdated();
      setMessage('File moved to ' + category + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to move this file.');
    } finally { setBusy(false); }
  }
  return <section className="panel admin-asset-folders">
    <header><div><h3>Client files</h3><p>Files uploaded here are visible to this business in Files & assets.</p></div>
      <label>Upload folder<select disabled={busy} value={destination} onChange={event => setDestination(event.target.value)}><option>Automatic</option>{assetCategories.map(category => <option key={category}>{category}</option>)}</select></label>
    </header>
    <div className={'client-dropzone' + (hover ? ' dragging' : '')} onDragOver={event => { event.preventDefault(); if (!busy) setHover(true); }}
      onDragLeave={() => setHover(false)} onDrop={event => { event.preventDefault(); setHover(false); void upload(Array.from(event.dataTransfer.files)); }}>
      <Upload size={22}/><b>Drop files here</b><small>Automatic filing uses filenames and formats. You can move any file later.</small>
      <label className="btn upload-button">Choose files<input type="file" multiple disabled={busy} onChange={event => {
        const selection = Array.from(event.currentTarget.files || []);
        event.currentTarget.value = '';
        void upload(selection);
      }}/></label>
    </div>
    <p role="status">{message}</p>
    <div className="admin-folder-browser">
      <nav aria-label="Asset folders">{['All files', 'Approved', ...assetCategories].map(category => <button className="btn" type="button" aria-pressed={folder === category} onClick={() => setFolder(category)} key={category}><FolderOpen size={15}/>{category}</button>)}</nav>
      <div className="admin-file-list"><h4>{folder}</h4>{filtered.length ? filtered.map(file => <article key={file.id}>
        <div><b>{file.name}</b><small>{file.approved ? 'Approved · ' : ''}{file.category}</small></div>
        <label><span className="sr-only">Folder for {file.name}</span><select disabled={busy} value={file.category} onChange={event => void move(file.id, event.target.value)}>{!assetCategories.some(category => category === file.category) && <option>{file.category}</option>}{assetCategories.map(category => <option key={category}>{category}</option>)}</select></label>
        <a className="btn small" href={endpoint + '&file=' + encodeURIComponent(file.id)} aria-label={'Download ' + file.name}><Download size={16}/></a>
      </article>) : <p>No files in this folder yet.</p>}</div>
    </div>
  </section>;
}
