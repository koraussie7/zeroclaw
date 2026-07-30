// IPFS utility — connects to local Kubo node (api: 127.0.0.1:5001)
import { Buffer } from 'buffer'

const IPFS_API = process.env.IPFS_API_URL || 'http://127.0.0.1:5001'

// ===== Low-level IPFS calls =====

/** Add raw bytes to IPFS. Returns CID string */
export async function ipfsAdd(bytes: Uint8Array): Promise<string> {
  const buf = Buffer.from(bytes)
  const res = await fetch(`${IPFS_API}/api/v0/add`, {
    method: 'POST',
    body: new Blob([buf]),
    signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`IPFS add failed: ${res.status} ${err}`)
  }
  const data = await res.json() as any
  return data.Hash
}

/** Add JSON object to IPFS. Returns CID string */
export async function ipfsAddJSON(obj: Record<string, any>): Promise<string> {
  const json = JSON.stringify(obj, null, 2)
  return ipfsAdd(new TextEncoder().encode(json))
}

/** Add a file from a Buffer. Returns CID string */
export async function ipfsAddFile(buffer: Buffer): Promise<string> {
  return ipfsAdd(new Uint8Array(buffer))
}

/** Read data from IPFS by CID. Returns raw string */
export async function ipfsCat(cid: string): Promise<string> {
  const res = await fetch(`${IPFS_API}/api/v0/cat?arg=${cid}`, {
    signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`IPFS cat failed: ${res.status} ${err}`)
  }
  return res.text()
}

/** Pin a CID to keep it local */
export async function ipfsPin(cid: string): Promise<void> {
  await fetch(`${IPFS_API}/api/v0/pin/add?arg=${cid}`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000)
  })
}

/** Unpin a CID */
export async function ipfsUnpin(cid: string): Promise<void> {
  await fetch(`${IPFS_API}/api/v0/pin/rm?arg=${cid}`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000)
  })
}

// ===== High-level helpers =====

export interface IPFSChainRecord {
  action: string
  timestamp: string
  data: Record<string, any>
  previousCid?: string | null
}

/**
 * Create a linked chain record on IPFS
 * Each step links to previous CID → tamper-proof audit trail
 */
export async function ipfsChainAppend(
  action: string,
  data: Record<string, any>,
  previousCid?: string | null
): Promise<{ cid: string; record: IPFSChainRecord }> {
  const record: IPFSChainRecord = {
    action,
    timestamp: new Date().toISOString(),
    data,
    previousCid: previousCid || null
  }

  const cid = await ipfsAddJSON(record)
  await ipfsPin(cid)
  return { cid, record }
}

/** Gateway URL for public IPFS access */
export function ipfsGatewayUrl(cid: string): string {
  // Uses Caddy proxy: https://fx.kbizhub.com/ipfs/{cid}
  return `/ipfs/${cid}`
}
