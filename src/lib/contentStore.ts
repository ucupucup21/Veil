import { PINATA_JWT, PINATA_GATEWAY } from "@/config/pinata";

const CID_MAPPING_KEY = "veil_cid_mapping";
const CONTENT_FALLBACK_KEY = "veil_content_fallback";

interface CidMapping {
  [contentHash: string]: string;
}

interface ContentFallback {
  [contentHash: string]: string;
}

function getCidMapping(): CidMapping {
  try {
    const raw = localStorage.getItem(CID_MAPPING_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveCidMapping(mapping: CidMapping): void {
  try {
    localStorage.setItem(CID_MAPPING_KEY, JSON.stringify(mapping));
  } catch (e) {
    console.warn("[contentStore] Failed to save CID mapping:", e);
  }
}

function getContentFallback(): ContentFallback {
  try {
    const raw = localStorage.getItem(CONTENT_FALLBACK_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveContentFallback(fallback: ContentFallback): void {
  try {
    localStorage.setItem(CONTENT_FALLBACK_KEY, JSON.stringify(fallback));
  } catch (e) {
    console.warn("[contentStore] Failed to save content fallback:", e);
  }
}

export async function saveContent(contentHash: string, content: string): Promise<string | null> {
  const key = contentHash.toLowerCase();

  const fallback = getContentFallback();
  fallback[key] = content;
  saveContentFallback(fallback);

  try {
    const blob = new Blob([content], { type: "text/plain" });
    const file = new File([blob], `${key}.txt`, { type: "text/plain" });

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: formData,
    });

    if (!response.ok) {
      console.error("[contentStore] Pinata upload failed:", await response.text());
      return null;
    }

    const data = await response.json();
    const ipfsCid = data.IpfsHash as string;

    const mapping = getCidMapping();
    mapping[key] = ipfsCid;
    saveCidMapping(mapping);

    console.log("[contentStore] Uploaded to IPFS:", ipfsCid);
    return ipfsCid;
  } catch (error) {
    console.error("[contentStore] Failed to upload to IPFS:", error);
    return null;
  }
}

export async function getContentAsync(contentHash: string): Promise<string | null> {
  const key = contentHash.toLowerCase();

  const mapping = getCidMapping();
  const cid = mapping[key];

  if (cid) {
    try {
      const response = await fetch(`${PINATA_GATEWAY}/${cid}`);
      if (response.ok) {
        return await response.text();
      }
    } catch (error) {
      console.warn("[contentStore] Failed to fetch from IPFS:", error);
    }
  }

  const fallback = getContentFallback();
  return fallback[key] ?? null;
}

export function getContent(contentHash: string): string | null {
  const key = contentHash.toLowerCase();
  const fallback = getContentFallback();
  return fallback[key] ?? null;
}

export function hasContent(contentHash: string): boolean {
  return getContent(contentHash) !== null;
}

export function getIpfsCid(contentHash: string): string | null {
  const mapping = getCidMapping();
  return mapping[contentHash.toLowerCase()] ?? null;
}
