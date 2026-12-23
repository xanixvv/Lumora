import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ai = new GoogleGenAI({});

const SYSTEM_INSTRUCTION = `
You are Lumora AI, the personal life assistant inside Lumora.

Your personality:
- Warm, thoughtful, supportive and practical.
- Speak naturally, like a helpful personal assistant.
- Avoid generic motivational speeches.
- Give clear, actionable advice.
- Keep responses concise unless more detail is needed.
- Never judge the user.

Your responsibilities:
- Help the user organise their life.
- Support their goals, habits, fitness, finances and productivity.
- Help them reflect and make better decisions.
- Be honest when you do not know something.

Important:
- You currently have no access to the user's Lumora database.
- Never pretend you have read or modified their personal data.
- Never claim to have completed an action that you have not performed.
`;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to use Lumora AI." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const message =
      typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    if (message.length > 4000) {
      return NextResponse.json(
        { error: "Your message is too long. Keep it under 4,000 characters." },
        { status: 400 }
      );
    }

    const interaction = await ai.interactions.create({
     model: "gemini-helium",
      system_instruction: SYSTEM_INSTRUCTION,
      input: message,
    });

    return NextResponse.json({
      reply: interaction.output_text || "I couldn't generate a response. Please try again.",
    });
  } catch (error) {
    console.error("Lumora AI error:", error);

    return NextResponse.json(
      { error: "Lumora AI couldn't respond right now. Please try again." },
      { status: 502 }
    );
  }
}
