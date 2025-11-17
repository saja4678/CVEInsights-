/**
 * Analysis History Component
 * Displays user's recent vulnerability analyses
 */

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2, Eye } from "lucide-react";
import { PRIORITY_THRESHOLDS } from "@/const";
import { trpc } from "@/lib/trpc";
import { formatDistanceToNow } from "date-fns";

interface AnalysisHistoryProps {
  onAnalysisSelect?: (analysisId: number) => void;
}

function getPriorityLevel(score: number | null): string {
  if (!score) return "UNKNOWN";
  if (score >= PRIORITY_THRESHOLDS.CRITICAL) return "CRITICAL";
  if (score >= PRIORITY_THRESHOLDS.HIGH) return "HIGH";
  if (score >= PRIORITY_THRESHOLDS.MEDIUM) return "MEDIUM";
  if (score >= PRIORITY_THRESHOLDS.LOW) return "LOW";
  return "MINIMAL";
}

function getPriorityColor(score: number | null): string {
  const level = getPriorityLevel(score);
  const colors: Record<string, string> = {
    CRITICAL: "bg-red-600 text-white",
    HIGH: "bg-orange-600 text-white",
    MEDIUM: "bg-yellow-500 text-white",
    LOW: "bg-green-600 text-white",
    MINIMAL: "bg-gray-500 text-white",
    UNKNOWN: "bg-gray-400 text-white",
  };
  return colors[level] || "bg-gray-500 text-white";
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    analyzed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    mitigated: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    archived: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}

export function AnalysisHistory({ onAnalysisSelect }: AnalysisHistoryProps) {
  const [limit] = useState(50);

  const { data: analyses, isLoading, error } = trpc.vulnerability.getAnalysisHistory.useQuery({
    limit,
  });

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950">
        <CardHeader>
          <CardTitle className="text-lg text-red-800 dark:text-red-200">Error Loading History</CardTitle>
          <CardDescription className="text-red-700 dark:text-red-300">
            {error.message}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Analysis History</CardTitle>
        <CardDescription>
          Your recent vulnerability analyses
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : !analyses || analyses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 py-8 text-center dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400">
              No analyses yet. Start by analyzing a CVE above.
            </p>
          </div>
        ) : (
          <div className="space-y-2 overflow-x-auto">
            <div className="inline-block min-w-full">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="px-4 py-2 text-left font-semibold">CVE ID</th>
                    <th className="px-4 py-2 text-left font-semibold">Priority</th>
                    <th className="px-4 py-2 text-left font-semibold">Status</th>
                    <th className="px-4 py-2 text-left font-semibold">Asset Importance</th>
                    <th className="px-4 py-2 text-left font-semibold">Date</th>
                    <th className="px-4 py-2 text-left font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {analyses.map((analysis) => (
                    <tr
                      key={analysis.id}
                      className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
                    >
                      <td className="px-4 py-3 font-mono font-semibold">{analysis.cveId}</td>
                      <td className="px-4 py-3">
                        <Badge className={getPriorityColor(analysis.priorityScore)}>
                          {getPriorityLevel(analysis.priorityScore)} ({analysis.priorityScore?.toFixed(1)})
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={getStatusColor(analysis.status || 'pending')}>
                          {analysis.status || 'pending'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">{analysis.assetImportance}/10</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                        {formatDistanceToNow(new Date(analysis.createdAt), { addSuffix: true })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onAnalysisSelect?.(analysis.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
