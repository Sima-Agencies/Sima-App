import { GoogleGenAI } from "@google/genai";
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
    const { messages, model = "gemini-3.8-flash", systemInstruction } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Messages array is required." }, { status: 400 });
    }

    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: m.content || "" }],
    }));

    const response = await ai.models.generateContent({
      model: model || "gemini-3.8-flash",
      contents,
      config: {
        systemInstruction:
          systemInstruction ||
          "You are Sima Business Hub AI, an everyday digital business partner for small and medium businesses (SMMEs). You help business owners organize their brand, schedule tasks, set realistic priorities, clarify deadlines, and draft quotes and marketing briefs. Keep answers concise, actionable, and encouraging.",
      },
    });

    return NextResponse.json({ text: response.text ?? "" });
  } catch (error) {
    console.error("Gemini chat route error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to communicate with AI service.",
      },
      { status: 500 }
    );
  }
}
