import { getStore } from "./store";
import type { ProofData } from "./proof";

export const PROOF_ID = /^[a-z0-9]{10}$/;
export const proofKey = (id: string) => `PROOF:${id}`;

export async function getProof(id: string): Promise<ProofData | null> {
  if (!PROOF_ID.test(id)) return null;
  const hit = await getStore().getSync(proofKey(id)).catch(() => null);
  if (!hit) return null;
  try {
    return JSON.parse(hit.data).data as ProofData;
  } catch {
    return null;
  }
}
