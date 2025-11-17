/**
 * Home Page - Landing Page for CVEInsight Platform
 */

import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Shield, TrendingUp, Zap, BarChart3, Lock, AlertCircle } from "lucide-react";
import { APP_TITLE, APP_DESCRIPTION } from "@/const";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const features = [
    {
      icon: Shield,
      title: "CVE Analysis",
      description: "Analyze vulnerabilities from the National Vulnerability Database with AI-powered insights",
    },
    {
      icon: TrendingUp,
      title: "Priority Calculation",
      description: "Intelligent priority scoring based on CVSS metrics and asset importance",
    },
    {
      icon: Zap,
      title: "Instant Explanations",
      description: "Get simple, non-technical explanations of complex vulnerabilities",
    },
    {
      icon: BarChart3,
      title: "Mitigation Strategies",
      description: "Receive actionable mitigation recommendations tailored to your needs",
    },
    {
      icon: Lock,
      title: "Advisory Summaries",
      description: "Vendor advisories and patch information at a glance",
    },
    {
      icon: AlertCircle,
      title: "Analysis History",
      description: "Track and manage all your vulnerability analyses in one place",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-800">
      {/* Navigation */}
      <nav className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-blue-500" />
            <span className="text-xl font-bold text-white">{APP_TITLE}</span>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-gray-400">Welcome, {user?.name}</span>
                <Button
                  onClick={() => setLocation("/dashboard")}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Go to Dashboard
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setLocation("/dashboard")}>
                Sign In
              </Button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-5xl font-bold text-white md:text-6xl">
            Understand Vulnerabilities.
            <span className="block bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Prioritize Threats.
            </span>
          </h1>
          <p className="mt-6 text-xl text-gray-400">
            {APP_DESCRIPTION}
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Button
              size="lg"
              onClick={() => setLocation("/dashboard")}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Start Analyzing
            </Button>
            <Button size="lg" variant="outline" className="border-gray-600 text-white hover:bg-gray-800">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white">Powerful Features</h2>
            <p className="mt-2 text-gray-400">
              Everything you need to manage vulnerabilities effectively
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="border-gray-800 bg-gray-900/50 backdrop-blur-sm">
                  <CardHeader>
                    <div className="mb-2 inline-block rounded-lg bg-blue-500/10 p-3">
                      <Icon className="h-6 w-6 text-blue-500" />
                    </div>
                    <CardTitle className="text-white">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-gray-400">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-gray-800 bg-gray-900/50 py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white">Ready to Secure Your Infrastructure?</h2>
          <p className="mt-4 text-gray-400">
            Start analyzing vulnerabilities and prioritizing your security response today.
          </p>
          <Button
            size="lg"
            onClick={() => setLocation("/dashboard")}
            className="mt-8 bg-blue-600 hover:bg-blue-700"
          >
            Get Started
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 bg-gray-950 py-8">
        <div className="container mx-auto px-4 text-center text-gray-500">
          <p>&copy; 2024 {APP_TITLE}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
