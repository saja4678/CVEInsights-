export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const APP_TITLE = import.meta.env.VITE_APP_TITLE || "App";

export const APP_LOGO = "https://placehold.co/128x128/E1E7EF/1F2937?text=App";

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = () => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  return url.toString();
};

// Application Description
export const APP_DESCRIPTION = "Understand, prioritize, and mitigate vulnerabilities effectively";

// Color Palette for Dark Theme
export const COLORS = {
  primary: "#3b82f6", // Blue
  secondary: "#8b5cf6", // Purple
  accent: "#ec4899", // Pink
  danger: "#ef4444", // Red
  warning: "#f59e0b", // Amber
  success: "#10b981", // Emerald
  info: "#06b6d4", // Cyan
};

// Severity Colors
export const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: "#dc2626", // Red-600
  HIGH: "#ea580c", // Orange-600
  MEDIUM: "#eab308", // Yellow-500
  LOW: "#22c55e", // Green-500
  NONE: "#6b7280", // Gray-500
};

// Priority Thresholds
export const PRIORITY_THRESHOLDS = {
  CRITICAL: 80,
  HIGH: 60,
  MEDIUM: 40,
  LOW: 20,
};

// Asset Importance Scale
export const ASSET_IMPORTANCE_LEVELS = [
  { value: 1, label: "Minimal", description: "Non-critical, easily replaceable" },
  { value: 2, label: "Low", description: "Limited business impact" },
  { value: 3, label: "Low-Medium", description: "Moderate importance" },
  { value: 4, label: "Medium", description: "Important for operations" },
  { value: 5, label: "Medium-High", description: "Critical for operations" },
  { value: 6, label: "High", description: "Very important asset" },
  { value: 7, label: "High", description: "Mission-critical" },
  { value: 8, label: "Critical", description: "Core infrastructure" },
  { value: 9, label: "Critical", description: "Highly sensitive data" },
  { value: 10, label: "Critical", description: "Business-critical system" },
];
