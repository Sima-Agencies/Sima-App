import { and, eq } from 'drizzle-orm';
import { getDb } from '../../db';
import { hubUsers, workspaces } from '../../db/schema';
import { serializeWorkspace } from '../workspace-storage';

export const workspaceRepository = {
  touchUser(user: { userId: string; email: string; displayName: string }, at: string) {
    return getDb().insert(hubUsers).values({
      id: user.userId,
      email: user.email,
      name: user.displayName,
      lastSeen: at,
    }).onConflictDoUpdate({
      target: hubUsers.id,
      set: { name: user.displayName, email: user.email, lastSeen: at },
    });
  },
  findById(id: string) {
    return getDb().select().from(workspaces).where(eq(workspaces.userId, id)).limit(1);
  },
  /** Saves a workspace object; shared images are stored once and oversize rows are refused. */
  async save(id: string, revision: number, workspace: unknown, updatedAt: string) {
    const db = getDb();
    const data = serializeWorkspace(workspace);
    return revision === 0
      ? db.insert(workspaces).values({ userId: id, data, revision: 1, updatedAt })
        .onConflictDoNothing().returning({ revision: workspaces.revision })
      : db.update(workspaces).set({ data, revision: revision + 1, updatedAt })
        .where(and(eq(workspaces.userId, id), eq(workspaces.revision, revision)))
        .returning({ revision: workspaces.revision });
  },
};
