import { ref, get, type Database } from "firebase/database"

/** Record that may carry a branchId in RTDB. */
export interface Branchable {
  branchId?: string | null
}

/**
 * Resolve the ID of the main branch (branch with `isMain === true`)
 * by reading the `branches` node. This is intentionally dynamic:
 * if an admin flips `isMain` to another branch, the app follows.
 * Returns null when no main branch exists (callers then show everything,
 * i.e. fail open, so the app never goes blank because of a data miss).
 */
export async function getMainBranchId(db: Database): Promise<string | null> {
  try {
    const snap = await get(ref(db, "branches"))
    if (!snap.exists()) return null
    const branches = snap.val() as Record<string, { isMain?: boolean }>
    for (const [id, b] of Object.entries(branches)) {
      if (b && b.isMain === true) return id
    }
  } catch (e) {
    console.error("[branch] Failed to resolve main branch:", e)
  }
  return null
}

/**
 * Main-branch visibility policy (shared by cameras and bookings):
 * - record has branchId === mainBranchId  -> visible
 * - record has no branchId                -> visible (legacy records)
 * - record has branchId !== mainBranchId  -> hidden
 * - mainBranchId unknown (null)           -> visible (fail open)
 * Note: since no camera currently lacks branchId, cameras are effectively
 * restricted to the main branch; the legacy clause keeps older views safe.
 */
export function isMainBranchRecord(rec: Branchable, mainBranchId: string | null): boolean {
  if (!mainBranchId) return true
  if (rec.branchId === undefined || rec.branchId === null) return true
  return rec.branchId === mainBranchId
}
