import { workspaceSchema, type Workspace } from '../../../lib/workspace';
import {compactWorkspace} from '../../../lib/workspace-storage';

export type WorkspaceSnapshot = {
  data: unknown;
  revision: number;
  role?: string;
  demo?: boolean;
};

export const parseWorkspaceSnapshot = (snapshot: WorkspaceSnapshot): Workspace =>
  workspaceSchema.parse(snapshot.data);

export async function fetchWorkspace(workspaceId: string): Promise<WorkspaceSnapshot> {
  const response = await fetch(`/api/workspace?workspace=${encodeURIComponent(workspaceId)}`);
  const value = await response.json() as WorkspaceSnapshot & { error?: string };
  if (!response.ok) throw new Error(value.error || 'Your workspace could not be loaded.');
  return value;
}

export async function persistWorkspace(workspaceId: string, data: Workspace, revision: number): Promise<WorkspaceSnapshot> {
  const response = await fetch(`/api/workspace?workspace=${encodeURIComponent(workspaceId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: compactWorkspace(data), revision }),
  });
  const value = await response.json() as WorkspaceSnapshot & { error?: string };
  if (!response.ok) throw new Error(value.error || 'Your changes could not be saved.');
  return value;
}
