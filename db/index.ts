import * as schema from "./schema";

export type WorkspaceRecord = {
  userId: string;
  data: string;
  revision: number;
  updatedAt: string;
};

// Global in-memory storage (preserved across HMR in Node.js dev server)
const globalStore = globalThis as unknown as {
  __sima_workspaces_map__?: Map<string, WorkspaceRecord>;
};
if (!globalStore.__sima_workspaces_map__) {
  globalStore.__sima_workspaces_map__ = new Map();
}
const store = globalStore.__sima_workspaces_map__;

export function getDb() {
  return {
    select: (..._args: unknown[]) => ({
      from: (..._args: unknown[]) => ({
        where: (..._args: unknown[]) => ({
          limit: async (..._args: unknown[]): Promise<WorkspaceRecord[]> => {
            const first = Array.from(store.values())[0];
            return first ? [first] : [];
          },
        }),
      }),
    }),
    insert: (..._args: unknown[]) => ({
      values: (val: { userId: string; data: string; revision: number; updatedAt: string }) => ({
        onConflictDoNothing: (..._args: unknown[]) => ({
          returning: async (..._args: unknown[]) => {
            const record: WorkspaceRecord = {
              userId: val.userId,
              data: val.data,
              revision: val.revision || 1,
              updatedAt: val.updatedAt || new Date().toISOString(),
            };
            store.set(val.userId, record);
            return [{ revision: record.revision }];
          },
        }),
      }),
    }),
    update: (..._args: unknown[]) => ({
      set: (val: Partial<WorkspaceRecord>) => ({
        where: (..._args: unknown[]) => ({
          returning: async (..._args: unknown[]) => {
            const existing = Array.from(store.values())[0];
            const userId = existing?.userId || "user_sima_default";
            const currentRev = existing?.revision ?? 0;
            const nextRev = typeof val.revision === "number" ? val.revision : currentRev + 1;
            const updated: WorkspaceRecord = {
              userId,
              data: typeof val.data === "string" ? val.data : existing?.data ?? "{}",
              revision: nextRev,
              updatedAt: typeof val.updatedAt === "string" ? val.updatedAt : new Date().toISOString(),
            };
            store.set(userId, updated);
            return [{ revision: updated.revision }];
          },
        }),
      }),
    }),
  };
}

export { schema };
