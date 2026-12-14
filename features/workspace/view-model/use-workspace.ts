'use client';
import {afterMount} from '../../../components/after-mount';

import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyWorkspace, type Brand, type Workspace } from '../../../lib/workspace';
import { publicDemoWorkspace } from '../../../lib/public-demo';
import { fetchWorkspace, parseWorkspaceSnapshot, persistWorkspace } from '../model/workspace-client';

export function useWorkspace(publicDemo: boolean) {
  const [data, setData] = useState<Workspace>(emptyWorkspace);
  const [draftBrand, setDraftBrand] = useState<Brand>(() => emptyWorkspace().brand);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const [workspace, setWorkspace] = useState('');
  const [role, setRole] = useState('owner');
  const [demo, setDemo] = useState(false);
  const revision = useRef(0);
  const busy = useRef(false);
  const unsaved = useRef<Workspace | null>(null);

  const reload = useCallback(async () => {
    if (publicDemo) {
      const sample = publicDemoWorkspace();
      setData(sample);
      setDraftBrand(sample.brand);
      setRole('viewer');
      setDemo(true);
      setWorkspace('public-preview');
      setReady(true);
      return;
    }
    const key = new URLSearchParams(location.search).get('workspace') || '';
    const snapshot = await fetchWorkspace(key);
    const next = parseWorkspaceSnapshot(snapshot);
    setData(next);
    setDraftBrand(next.brand);
    revision.current = snapshot.revision;
    setWorkspace(key);
    setRole(snapshot.role || 'owner');
    setDemo(!!snapshot.demo);
    setReady(true);
    return snapshot.role;
  }, [publicDemo]);

  useEffect(() => afterMount(() => { reload().catch(error => setFailure(error instanceof Error ? error.message : 'Unable to load workspace.')); }), [reload]);

  const save = useCallback(async (next: Workspace) => {
    if (!['owner', 'editor'].includes(role)) return false;
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    unsaved.current = next;
    try {
      const snapshot = await persistWorkspace(workspace, next, revision.current);
      setData(snapshot.data ? parseWorkspaceSnapshot(snapshot) : next);
      revision.current = snapshot.revision;
      unsaved.current = null;
      setFailure('');
      return true;
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to save.');
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }, [role, workspace]);

  return { data, setData, draftBrand, setDraftBrand, ready, saving, failure, setFailure, workspace, role, setRole, demo, revision, unsaved, reload, save };
}
