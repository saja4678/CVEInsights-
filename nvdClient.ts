/**
 * NVD API Client Service
 * Handles fetching CVE data from the National Vulnerability Database
 * Includes caching and rate limiting to respect API quotas
 */

import { InsertVulnerability } from "../../drizzle/schema";

const NVD_API_BASE = "https://services.nvd.nist.gov/rest/json/cves/2.0";
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const RATE_LIMIT_DELAY = 1000; // 1 second between requests (NVD recommends 6 seconds, but we'll be conservative)

// In-memory cache for CVE data
const cveCache = new Map<string, { data: NVDCVEResponse; timestamp: number }>();

// Rate limiting queue
let lastRequestTime = 0;

/**
 * Validates CVE ID format (e.g., CVE-2024-1234)
 */
export function isValidCveId(cveId: string): boolean {
  const cvePattern = /^CVE-\d{4}-\d{4,}$/;
  return cvePattern.test(cveId);
}

/**
 * Parses CVSS vector string to extract individual metrics
 * Example: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"
 */
export interface CVSSMetrics {
  version: string;
  baseScore?: number;
  attackVector?: string;
  attackComplexity?: string;
  privilegesRequired?: string;
  userInteraction?: string;
  scope?: string;
  confidentiality?: string;
  integrity?: string;
  availability?: string;
}

export function parseCVSSVector(vector: string): CVSSMetrics {
  const metrics: CVSSMetrics = { version: "3.1" };

  if (!vector) return metrics;

  // Extract version
  const versionMatch = vector.match(/CVSS:(\d+\.\d+)/);
  if (versionMatch) {
    metrics.version = versionMatch[1];
  }

  // Extract individual metrics
  const metricMap: Record<string, keyof CVSSMetrics> = {
    AV: "attackVector",
    AC: "attackComplexity",
    PR: "privilegesRequired",
    UI: "userInteraction",
    S: "scope",
    C: "confidentiality",
    I: "integrity",
    A: "availability",
  };

  Object.entries(metricMap).forEach(([key, field]) => {
    const regex = new RegExp(`${key}:([A-Z]+)`);
    const match = vector.match(regex);
    if (match) {
      (metrics as Record<string, any>)[field] = match[1];
    }
  });

  return metrics;
}

/**
 * Determines severity level based on CVSS score
 * CVSS 3.1 scale: 0.0=None, 0.1-3.9=Low, 4.0-6.9=Medium, 7.0-8.9=High, 9.0-10.0=Critical
 */
export function getSeverityFromScore(score: number): string {
  if (score === 0) return "NONE";
  if (score < 4) return "LOW";
  if (score < 7) return "MEDIUM";
  if (score < 9) return "HIGH";
  return "CRITICAL";
}

/**
 * NVD API response types
 */
interface CVSSData {
  version: string;
  baseScore?: number;
  baseSeverity?: string;
  vectorString?: string;
}

interface Metric {
  cvssV31?: CVSSData;
  cvssV30?: CVSSData;
  cvssV2?: CVSSData;
}

interface Weakness {
  source: string;
  type: string;
  description: Array<{ value: string }>;
}

interface Reference {
  url: string;
  source?: string;
}

interface Configuration {
  nodes: Array<{
    operator: string;
    cpeMatch: Array<{
      vulnerable: boolean;
      criteria: string;
      versionStartIncluding?: string;
      versionEndIncluding?: string;
      versionStartExcluding?: string;
      versionEndExcluding?: string;
    }>;
  }>;
}

interface CVEItem {
  id: string;
  sourceIdentifier: string;
  published: string;
  lastModified: string;
  vulnStatus: string;
  descriptions: Array<{ lang: string; value: string }>;
  metrics: Metric;
  weaknesses?: Weakness[];
  configurations?: Configuration[];
  references?: Reference[];
}

interface NVDCVEResponse {
  resultsPerPage: number;
  startIndex: number;
  totalResults: number;
  format: string;
  version: string;
  timestamp: string;
  vulnerabilities: Array<{ cve: CVEItem }>;
}

/**
 * Applies rate limiting to respect NVD API quotas
 */
async function applyRateLimit(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < RATE_LIMIT_DELAY) {
    await new Promise((resolve) =>
      setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastRequest)
    );
  }

  lastRequestTime = Date.now();
}

/**
 * Fetches CVE data from NVD API
 * Implements caching to reduce API calls
 */
export async function fetchCVEFromNVD(cveId: string): Promise<NVDCVEResponse | null> {
  if (!isValidCveId(cveId)) {
    throw new Error(`Invalid CVE ID format: ${cveId}`);
  }

  // Check cache first
  const cached = cveCache.get(cveId);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`[NVD] Cache hit for ${cveId}`);
    return cached.data;
  }

  try {
    // Apply rate limiting
    await applyRateLimit();

    console.log(`[NVD] Fetching ${cveId} from API...`);
    const response = await fetch(`${NVD_API_BASE}?cveId=${cveId}`, {
      headers: {
        "User-Agent": "CVEInsight-Platform/1.0",
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`[NVD] CVE not found: ${cveId}`);
        return null;
      }
      throw new Error(`NVD API error: ${response.status} ${response.statusText}`);
    }

    const data: NVDCVEResponse = await response.json();

    // Cache the result
    cveCache.set(cveId, { data, timestamp: Date.now() });

    return data;
  } catch (error) {
    console.error(`[NVD] Error fetching ${cveId}:`, error);
    throw error;
  }
}

/**
 * Converts NVD API response to our Vulnerability schema
 */
export function convertNVDToVulnerability(
  nvdData: NVDCVEResponse
): InsertVulnerability | null {
  if (!nvdData.vulnerabilities || nvdData.vulnerabilities.length === 0) {
    return null;
  }

  const cveItem = nvdData.vulnerabilities[0].cve;

  // Extract CVSS score and vector from metrics (prefer v3.1 > v3.0 > v2.0)
  let cvssScore: number | undefined;
  let cvssVector: string | undefined;
  let cvssVersion: string | undefined;
  let severity: string | undefined;

  if (cveItem.metrics?.cvssV31) {
    cvssScore = cveItem.metrics.cvssV31.baseScore;
    cvssVector = cveItem.metrics.cvssV31.vectorString;
    cvssVersion = "3.1";
    severity = cveItem.metrics.cvssV31.baseSeverity;
  } else if (cveItem.metrics?.cvssV30) {
    cvssScore = cveItem.metrics.cvssV30.baseScore;
    cvssVector = cveItem.metrics.cvssV30.vectorString;
    cvssVersion = "3.0";
    severity = cveItem.metrics.cvssV30.baseSeverity;
  } else if (cveItem.metrics?.cvssV2) {
    cvssScore = cveItem.metrics.cvssV2.baseScore;
    cvssVector = cveItem.metrics.cvssV2.vectorString;
    cvssVersion = "2.0";
    severity = cveItem.metrics.cvssV2.baseSeverity;
  }

  // If no severity from metrics, calculate from score
  if (!severity && cvssScore !== undefined) {
    severity = getSeverityFromScore(cvssScore);
  }

  // Extract affected products from configurations
  const affectedProducts: string[] = [];
  if (cveItem.configurations) {
    cveItem.configurations.forEach((config) => {
      config.nodes.forEach((node) => {
        node.cpeMatch.forEach((match) => {
          if (match.vulnerable) {
            affectedProducts.push(match.criteria);
          }
        });
      });
    });
  }

  // Extract references
  const references: string[] = [];
  if (cveItem.references) {
    cveItem.references.forEach((ref) => {
      references.push(ref.url);
    });
  }

  // Get description
  const description = cveItem.descriptions
    .find((d) => d.lang === "en")
    ?.value || cveItem.descriptions[0]?.value;

  return {
    cveId: cveItem.id,
    description: description || null,
    cvssScore: cvssScore ? (cvssScore.toString() as any) : null,
    cvssVector: cvssVector || null,
    cvssVersion: cvssVersion || null,
    severity: severity || null,
    publishedDate: new Date(cveItem.published),
    lastModifiedDate: new Date(cveItem.lastModified),
    affectedProducts: JSON.stringify(affectedProducts),
    references: JSON.stringify(references),
  };
}

/**
 * Complete flow: fetch from NVD and convert to our schema
 */
export async function fetchAndConvertCVE(
  cveId: string
): Promise<InsertVulnerability | null> {
  const nvdData = await fetchCVEFromNVD(cveId);
  if (!nvdData) return null;

  return convertNVDToVulnerability(nvdData);
}
