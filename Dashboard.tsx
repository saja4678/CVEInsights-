/**
 * Dashboard Page
 * Main page for CVE analysis and vulnerability management
 */

import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { CVEAnalysisForm } from "@/components/CVEAnalysisForm";
import { VulnerabilityDetails } from "@/components/VulnerabilityDetails";
import { AnalysisHistory } from "@/components/AnalysisHistory";
import { ChatBot } from "@/components/ChatBot";
import { trpc } from "@/lib/trpc";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<number | null>(null);

  const { data: analysisDetails, isLoading: detailsLoading } = trpc.vulnerability.getAnalysis.useQuery(
    { analysisId: selectedAnalysisId! },
    { enabled: !!selectedAnalysisId }
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
            CVE Analysis Dashboard
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Welcome, {user?.name || "Security Professional"}! Analyze vulnerabilities and prioritize your response.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left Column - Analysis Form and History */}
          <div className="space-y-6 lg:col-span-1">
            <CVEAnalysisForm
              onAnalysisComplete={(analysisId) => {
                setSelectedAnalysisId(analysisId);
              }}
            />
            <AnalysisHistory onAnalysisSelect={setSelectedAnalysisId} />
          </div>

          {/* Right Column - Details */}
          <div className="lg:col-span-2">
            {selectedAnalysisId && analysisDetails ? (
              <div className="space-y-4">
                {detailsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <VulnerabilityDetails
                    cveId={analysisDetails.cveId}
                    cvssScore={0} // Will be fetched from analysis
                    severity={null}
                    description=""
                    priorityScore={analysisDetails.priorityScore}
                    simpleExplanation={analysisDetails.simpleExplanation || ""}
                    mitigationStrategies={analysisDetails.mitigationStrategies || []}
                    advisorySummary={analysisDetails.advisorySummary || ""}
                    affectedProducts={[]}
                    references={[]}
                  />
                )}
              </div>
            ) : (
              <div className="rounded-lg border-2 border-dashed border-gray-300 py-12 text-center dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-400">
                  Select an analysis from the history or create a new one to view details
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Chatbot */}
      <ChatBot />
    </div>
  );
}
