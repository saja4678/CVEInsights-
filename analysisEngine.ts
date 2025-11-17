/**
 * Analysis Engine Service
 * Handles CVSS validation, priority calculation, and LLM-powered analysis
 */

import { invokeLLM } from "../_core/llm";
import { parseCVSSVector, CVSSMetrics } from "./nvdClient";

/**
 * Validates CVSS score (0-10 range)
 */
export function isValidCVSSScore(score: unknown): boolean {
  if (typeof score !== "number") return false;
  return score >= 0 && score <= 10;
}

/**
 * Validates CVSS vector string format
 * Example: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"
 */
export function isValidCVSSVector(vector: string): boolean {
  if (!vector || typeof vector !== "string") return false;
  // Must start with CVSS: and contain at least one metric
  return /^CVSS:\d+\.\d+\/[A-Z]+:[A-Z]+/.test(vector);
}

/**
 * Priority calculation using weighted formula
 * Priority = (CVSS Score / 10 * cvssWeight) + (Asset Importance / 10 * assetImportanceWeight)
 * Result is normalized to 0-100 scale
 */
export function calculatePriority(
  cvssScore: number,
  assetImportance: number,
  cvssWeight: number = 70,
  assetImportanceWeight: number = 30
): number {
  // Validate inputs
  if (!isValidCVSSScore(cvssScore)) {
    throw new Error("Invalid CVSS score");
  }

  if (assetImportance < 1 || assetImportance > 10) {
    throw new Error("Asset importance must be between 1 and 10");
  }

  const totalWeight = cvssWeight + assetImportanceWeight;
  if (totalWeight === 0) {
    throw new Error("Total weight cannot be zero");
  }

  // Normalize weights to sum to 100
  const normalizedCvssWeight = (cvssWeight / totalWeight) * 100;
  const normalizedAssetWeight = (assetImportanceWeight / totalWeight) * 100;

  // Calculate priority (0-100 scale)
  const cvssComponent = (cvssScore / 10) * normalizedCvssWeight;
  const assetComponent = (assetImportance / 10) * normalizedAssetWeight;

  const priority = cvssComponent + assetComponent;

  // Round to 2 decimal places
  return Math.round(priority * 100) / 100;
}

/**
 * Generates a simple, non-technical explanation of a vulnerability
 */
export async function generateSimpleExplanation(
  cveId: string,
  description: string,
  cvssMetrics: CVSSMetrics | null
): Promise<string> {
  const metricsContext = cvssMetrics
    ? `
Attack Vector: ${cvssMetrics.attackVector || "N/A"}
Attack Complexity: ${cvssMetrics.attackComplexity || "N/A"}
Privileges Required: ${cvssMetrics.privilegesRequired || "N/A"}
User Interaction: ${cvssMetrics.userInteraction || "N/A"}
Scope: ${cvssMetrics.scope || "N/A"}
Confidentiality Impact: ${cvssMetrics.confidentiality || "N/A"}
Integrity Impact: ${cvssMetrics.integrity || "N/A"}
Availability Impact: ${cvssMetrics.availability || "N/A"}
`
    : "No CVSS metrics available";

  const prompt = `
You are a security expert who explains vulnerabilities in simple, non-technical terms that business stakeholders can understand.

CVE ID: ${cveId}
Technical Description: ${description}
CVSS Metrics:
${metricsContext}

Please provide a brief, clear explanation (2-3 sentences) of what this vulnerability is and why it matters, using simple language that avoids technical jargon. Focus on the business impact and what could go wrong if this vulnerability is not fixed.
`;

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "You are a security expert who explains vulnerabilities in simple, non-technical terms.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (typeof content === "string") {
      return content.trim();
    }

    return "Unable to generate explanation";
  } catch (error) {
    console.error("[Analysis] Error generating explanation:", error);
    throw error;
  }
}

/**
 * Generates actionable mitigation strategies
 */
export async function generateMitigationStrategies(
  cveId: string,
  description: string,
  severity: string
): Promise<string[]> {
  const prompt = `
You are a cybersecurity expert providing practical mitigation advice.

CVE ID: ${cveId}
Description: ${description}
Severity: ${severity}

Please provide 3-5 specific, actionable mitigation strategies to address this vulnerability. Format each strategy as a separate bullet point. Focus on practical steps that can be implemented immediately or in the near term.
`;

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "You are a cybersecurity expert providing practical mitigation advice. Provide actionable steps.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (typeof content !== "string") {
      return [];
    }

    // Parse bullet points from response
    const strategies = content
      .split("\n")
      .filter((line) => line.trim().startsWith("-") || line.trim().startsWith("•"))
      .map((line) => line.replace(/^[-•]\s*/, "").trim())
      .filter((line) => line.length > 0);

    return strategies.length > 0 ? strategies : [content.trim()];
  } catch (error) {
    console.error("[Analysis] Error generating mitigation strategies:", error);
    throw error;
  }
}

/**
 * Summarizes vendor advisories and patches
 */
export async function generateAdvisorySummary(
  cveId: string,
  affectedProducts: string[],
  references: string[]
): Promise<string> {
  const productsText = affectedProducts.slice(0, 5).join(", ");
  const referencesText = references.slice(0, 3).join(", ");

  const prompt = `
You are a security analyst summarizing vendor advisories for a CVE.

CVE ID: ${cveId}
Affected Products: ${productsText}
Reference URLs: ${referencesText}

Please provide a brief summary (2-3 sentences) of the key advisory information, including which vendors have released patches and any important notes about the vulnerability's impact. If you don't have specific information about patches, provide general guidance on where to find them.
`;

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "You are a security analyst summarizing vendor advisories.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (typeof content === "string") {
      return content.trim();
    }

    return "Advisory information not available";
  } catch (error) {
    console.error("[Analysis] Error generating advisory summary:", error);
    throw error;
  }
}

/**
 * Performs complete vulnerability analysis
 */
export async function performVulnerabilityAnalysis(params: {
  cveId: string;
  description: string;
  cvssScore: number;
  cvssVector: string | null;
  severity: string | null;
  assetImportance: number;
  affectedProducts: string[];
  references: string[];
  cvssWeight?: number;
  assetImportanceWeight?: number;
}): Promise<{
  priorityScore: number;
  simpleExplanation: string;
  mitigationStrategies: string[];
  advisorySummary: string;
}> {
  // Parse CVSS metrics if available
  const cvssMetrics = params.cvssVector ? parseCVSSVector(params.cvssVector) : null;

  // Calculate priority
  const priorityScore = calculatePriority(
    params.cvssScore,
    params.assetImportance,
    params.cvssWeight,
    params.assetImportanceWeight
  );

  // Generate analysis components in parallel
  const [simpleExplanation, mitigationStrategies, advisorySummary] = await Promise.all([
    generateSimpleExplanation(params.cveId, params.description, cvssMetrics),
    generateMitigationStrategies(params.cveId, params.description, params.severity || "Unknown"),
    generateAdvisorySummary(params.cveId, params.affectedProducts, params.references),
  ]);

  return {
    priorityScore,
    simpleExplanation,
    mitigationStrategies,
    advisorySummary,
  };
}
