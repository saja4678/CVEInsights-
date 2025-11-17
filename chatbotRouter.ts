/**
 * Chatbot Router
 * tRPC procedures for chatbot functionality
 */

import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { generateChatbotResponse, generateCVEContextResponse, getQuickGuidance } from "../services/chatbotService";
import { saveChatMessage, getUserChatHistory } from "../db";

export const chatbotRouter = router({
  /**
   * Send a message to the chatbot and get a response
   */
  sendMessage: protectedProcedure
    .input(
      z.object({
        message: z.string().min(1).max(2000),
        cveId: z.string().optional(),
        conversationHistory: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string(),
            })
          )
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        let response: string;

        // If CVE context is provided, use contextual response
        if (input.cveId) {
          response = await generateCVEContextResponse(input.cveId, input.message);
        } else {
          // Use general chatbot response
          response = await generateChatbotResponse(input.message, input.conversationHistory);
        }

        // Save user message to history
        await saveChatMessage({
          userId: ctx.user.id,
          role: "user",
          content: input.message,
        });

        // Save assistant response to history
        await saveChatMessage({
          userId: ctx.user.id,
          role: "assistant",
          content: response,
        });

        return {
          message: response,
          timestamp: new Date(),
        };
      } catch (error) {
        console.error("[Chatbot Router] Error sending message:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process your message. Please try again.",
        });
      }
    }),

  /**
   * Get conversation history for the current user
   */
  getHistory: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const messages = await getUserChatHistory(ctx.user.id, input.limit);
        return messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
          createdAt: msg.createdAt,
        }));
      } catch (error) {
        console.error("[Chatbot Router] Error fetching history:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch chat history",
        });
      }
    }),

  /**
   * Get quick guidance on a specific topic
   */
  getGuidance: protectedProcedure
    .input(
      z.object({
        topic: z.enum([
          "priority",
          "cvss",
          "mitigation",
          "asset_importance",
          "patching",
          "disclosure",
        ]),
      })
    )
    .query(async ({ input }) => {
      try {
        const guidance = await getQuickGuidance(input.topic);
        return {
          topic: input.topic,
          guidance,
        };
      } catch (error) {
        console.error("[Chatbot Router] Error getting guidance:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate guidance",
        });
      }
    }),
});
