/**
 * CVE Analysis Form Component
 * Allows users to input a CVE ID and asset importance for analysis
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { ASSET_IMPORTANCE_LEVELS } from "@/const";
import { trpc } from "@/lib/trpc";

interface CVEAnalysisFormProps {
  onAnalysisComplete?: (analysisId: number) => void;
  isLoading?: boolean;
}

export function CVEAnalysisForm({ onAnalysisComplete, isLoading: externalLoading }: CVEAnalysisFormProps) {
  const [cveId, setCveId] = useState("");
  const [assetImportance, setAssetImportance] = useState("5");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const analyzeMutation = trpc.vulnerability.analyzeCVE.useMutation({
    onSuccess: (data) => {
      setSuccess(`Analysis complete for ${data.cveId}`);
      setCveId("");
      setAssetImportance("5");
      setError(null);
      if (onAnalysisComplete && data.analysisId) {
        setTimeout(() => onAnalysisComplete(data.analysisId), 1500);
      }
    },
    onError: (error) => {
      setError(error.message || "Failed to analyze CVE");
      setSuccess(null);
    },
  });

  const isLoading = analyzeMutation.isPending || externalLoading;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validate CVE ID format
    const cvePattern = /^CVE-\d{4}-\d{4,}$/i;
    if (!cvePattern.test(cveId.trim())) {
      setError("Invalid CVE ID format. Expected format: CVE-YYYY-NNNNN (e.g., CVE-2024-1234)");
      return;
    }

    analyzeMutation.mutate({
      cveId: cveId.toUpperCase().trim(),
      assetImportance: parseInt(assetImportance, 10),
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Analyze Vulnerability</CardTitle>
        <CardDescription>
          Enter a CVE ID and specify the importance of the affected asset to generate a comprehensive analysis
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-600 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="cve-id" className="text-sm font-medium">
              CVE ID <span className="text-red-500">*</span>
            </Label>
            <Input
              id="cve-id"
              placeholder="e.g., CVE-2024-1234"
              value={cveId}
              onChange={(e) => setCveId(e.target.value)}
              disabled={isLoading}
              className="font-mono"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Format: CVE-YYYY-NNNNN (e.g., CVE-2024-1234)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="asset-importance" className="text-sm font-medium">
              Asset Importance <span className="text-red-500">*</span>
            </Label>
            <Select value={assetImportance} onValueChange={setAssetImportance} disabled={isLoading}>
              <SelectTrigger id="asset-importance">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSET_IMPORTANCE_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value.toString()}>
                    <div className="flex flex-col">
                      <span>{level.value} - {level.label}</span>
                      <span className="text-xs text-gray-500">{level.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Higher values indicate more critical assets. This affects the priority calculation.
            </p>
          </div>

          <Button
            type="submit"
            disabled={isLoading || !cveId.trim()}
            className="w-full"
            size="lg"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? "Analyzing..." : "Analyze CVE"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
