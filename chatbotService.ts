/**
 * Chatbot Service
 * Handles AI-powered chatbot responses for vulnerability guidance
 */

import { invokeLLM } from "../_core/llm";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * System prompt for the chatbot
 */
const SYSTEM_PROMPT = `You are CVEInsight, a helpful cybersecurity assistant specialized in vulnerability analysis and mitigation.

Your role is to:
1. Help users understand CVE vulnerabilities in simple, non-technical language
2. Provide guidance on vulnerability prioritization and risk assessment
3. Suggest practical mitigation strategies
4. Answer questions about the CVEInsight platform and its features
5. Provide security best practices and recommendations

Guidelines:
- Always be helpful and professional
- Explain complex security concepts in simple terms
- Focus on practical, actionable advice
- When discussing vulnerabilities, consider business impact and asset importance
- Recommend users analyze specific CVEs using the platform for detailed assessments
- If you don't know something, be honest and suggest consulting official security resources`;

/**
 * Generates a chatbot response based on conversation history
 */
export async function generateChatbotResponse(
  userMessage: string,
  conversationHistory: ChatMessage[] = []
): Promise<string> {
  try {
    // Build messages array with system prompt and conversation history
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },
      ...conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user",
        content: userMessage,
      },
    ];

    // Call LLM
    const response = await invokeLLM({
      messages: messages as any,
    });

    const content = response.choices[0]?.message?.content;
    if (typeof content === "string") {
      return content.trim();
    }

    return "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("[Chatbot] Error generating response:", error);
    throw error;
  }
}

/**
 * Generates a contextual response for a specific CVE
 */
export async function generateCVEContextResponse(
  cveId: string,
  userQuestion: string,
  cveDescription?: string
): Promise<string> {
  const context = cveDescription
    ? `\n\nContext: The user is asking about ${cveId}. Description: ${cveDescription}`
    : `\n\nContext: The user is asking about ${cveId}.`;

  const enhancedMessage = userQuestion + context;

  return generateChatbotResponse(enhancedMessage);
}

/**
 * Provides quick guidance on a specific topic
 */
export async function getQuickGuidance(topic: string): Promise<string> {
  const guidancePrompts: Record<string, string> = {
    priority: "How should I prioritize vulnerability remediation?",
    cvss: "What is CVSS and how does it work?",
    mitigation: "What are the general steps for vulnerability mitigation?",
    asset_importance: "How should I assess asset importance for vulnerability prioritization?",
    patching: "What's the best approach to patch management?",
    disclosure: "What should I know about vulnerability disclosure?",
  };

  const prompt = guidancePrompts[topic] || topic;
  return generateChatbotResponse(prompt);
}
