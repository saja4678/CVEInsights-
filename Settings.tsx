/**
 * Organization Settings Page
 * Allows users to customize platform behavior and organization details
 */

import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function Settings() {
  const { user } = useAuth();
  const [organizationName, setOrganizationName] = useState("");
  const [cvssWeight, setCvssWeight] = useState(70);
  const [assetImportanceWeight, setAssetImportanceWeight] = useState(30);
  const [industryContext, setIndustryContext] = useState("");
  const [customAccentColor, setCustomAccentColor] = useState("#3b82f6");
  const [enableEmailNotifications, setEnableEmailNotifications] = useState(true);
  const [criticalThreshold, setCriticalThreshold] = useState(80);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // In a real implementation, you would fetch these from the backend
  // For now, we'll use local state

  const handleSaveSettings = () => {
    // Validate weights sum to 100
    if (cvssWeight + assetImportanceWeight !== 100) {
      alert("CVSS Weight and Asset Importance Weight must sum to 100");
      return;
    }

    // Here you would call the API to save settings
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Settings</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Customize your organization and platform preferences
          </p>
        </div>

        {saveSuccess && (
          <Alert className="mb-6 border-green-600 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>Settings saved successfully</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Organization Settings */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Organization Settings</CardTitle>
              <CardDescription>
                Configure your organization's details and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Organization Name */}
              <div className="space-y-2">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input
                  id="org-name"
                  placeholder="e.g., Acme Security Team"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                />
              </div>

              {/* Industry Context */}
              <div className="space-y-2">
                <Label htmlFor="industry">Industry Context</Label>
                <Select value={industryContext} onValueChange={setIndustryContext}>
                  <SelectTrigger id="industry">
                    <SelectValue placeholder="Select your industry" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="healthcare">Healthcare</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                    <SelectItem value="technology">Technology</SelectItem>
                    <SelectItem value="government">Government</SelectItem>
                    <SelectItem value="retail">Retail</SelectItem>
                    <SelectItem value="manufacturing">Manufacturing</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Priority Calculation Weights */}
              <div className="space-y-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                <h3 className="font-semibold">Priority Calculation Weights</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Adjust how CVSS score and asset importance affect the final priority score
                </p>

                <div className="space-y-3">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <Label>CVSS Score Weight</Label>
                      <span className="text-sm font-semibold">{cvssWeight}%</span>
                    </div>
                    <Slider
                      value={[cvssWeight]}
                      onValueChange={(value) => {
                        setCvssWeight(value[0]);
                        setAssetImportanceWeight(100 - value[0]);
                      }}
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <Label>Asset Importance Weight</Label>
                      <span className="text-sm font-semibold">{assetImportanceWeight}%</span>
                    </div>
                    <Slider
                      value={[assetImportanceWeight]}
                      onValueChange={(value) => {
                        setAssetImportanceWeight(value[0]);
                        setCvssWeight(100 - value[0]);
                      }}
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Critical Threshold */}
              <div className="space-y-2">
                <Label htmlFor="critical-threshold">Critical Priority Threshold</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    value={[criticalThreshold]}
                    onValueChange={(value) => setCriticalThreshold(value[0])}
                    min={0}
                    max={100}
                    step={5}
                    className="flex-1"
                  />
                  <span className="text-sm font-semibold">{criticalThreshold}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Vulnerabilities with priority scores above this threshold will be marked as critical
                </p>
              </div>

              {/* Accent Color */}
              <div className="space-y-2">
                <Label htmlFor="accent-color">Custom Accent Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    id="accent-color"
                    type="color"
                    value={customAccentColor}
                    onChange={(e) => setCustomAccentColor(e.target.value)}
                    className="h-10 w-20 cursor-pointer rounded border border-gray-300 dark:border-gray-600"
                  />
                  <Input
                    type="text"
                    value={customAccentColor}
                    onChange={(e) => setCustomAccentColor(e.target.value)}
                    placeholder="#3b82f6"
                    className="flex-1"
                  />
                </div>
              </div>

              {/* Email Notifications */}
              <div className="flex items-center justify-between rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                <div>
                  <Label className="text-base">Email Notifications</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Receive alerts for critical vulnerabilities
                  </p>
                </div>
                <Switch
                  checked={enableEmailNotifications}
                  onCheckedChange={setEnableEmailNotifications}
                />
              </div>

              {/* Save Button */}
              <Button onClick={handleSaveSettings} className="w-full" size="lg">
                Save Settings
              </Button>
            </CardContent>
          </Card>

          {/* Summary Card */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Current User</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <p className="text-gray-600 dark:text-gray-400">Name</p>
                  <p className="font-semibold">{user?.name || "Unknown"}</p>
                </div>
                <div>
                  <p className="text-gray-600 dark:text-gray-400">Email</p>
                  <p className="font-semibold">{user?.email || "Not provided"}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Priority Formula</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="rounded-lg bg-gray-50 p-3 font-mono text-xs dark:bg-gray-900">
                  <p>Priority = (CVSS / 10 × {cvssWeight}%) +</p>
                  <p>(Asset Importance / 10 × {assetImportanceWeight}%)</p>
                </div>
                <div className="space-y-2 text-xs">
                  <p>
                    <span className="font-semibold">Example:</span> CVE with CVSS 8.0 and Asset
                    Importance 7/10
                  </p>
                  <p className="text-gray-600 dark:text-gray-400">
                    = (8.0 / 10 × {cvssWeight}%) + (7 / 10 × {assetImportanceWeight}%)
                  </p>
                  <p className="font-semibold">
                    = {((8.0 / 10) * cvssWeight + (7 / 10) * assetImportanceWeight).toFixed(1)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
