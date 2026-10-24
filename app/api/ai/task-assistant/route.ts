import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export async function POST(req: NextRequest) {
  try {
    const { goal = "Complete key deliverables", business = "My Business" } =
      await req.json();

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: `You are an operations planning assistant for "${business}". Based on this goal: "${goal}", generate 3 to 5 realistic, high-impact tasks to execute. Assign each task a priority ("urgent", "high", "medium", or "low") and a realistic deadline in days from today (1 to 21).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Concise actionable task title",
              },
              priority: {
                type: Type.STRING,
                description: "Task priority level",
              },
              daysFromNow: {
                type: Type.INTEGER,
                description: "Target completion days from now",
              },
              suggestedStage: {
                type: Type.STRING,
                description: "Initial stage (todo, doing, or review)",
              },
            },
            required: ["title", "priority"],
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || "[]");
    return NextResponse.json({ tasks: parsed });
  } catch (error) {
    console.error("Task assistant error:", error);
    // Graceful fallback if Gemini API is temporarily unavailable
    return NextResponse.json({
      tasks: [
        {
          title: "Clarify project deliverables and brief",
          priority: "urgent",
          daysFromNow: 2,
          suggestedStage: "todo",
        },
        {
          title: "Draft first review milestone materials",
          priority: "high",
          daysFromNow: 5,
          suggestedStage: "todo",
        },
        {
          title: "Client check-in and feedback consolidation",
          priority: "medium",
          daysFromNow: 9,
          suggestedStage: "todo",
        },
        {
          title: "Final sign-off, invoice, and asset archiving",
          priority: "medium",
          daysFromNow: 14,
          suggestedStage: "todo",
        },
      ],
    });
  }
}
