"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import { MingleIcon } from "@/components/MingleLogo";

interface AiMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "Give me 3 fun icebreakers for an OAUSTECH Computer Science student",
  "Help me write a short, confident campus bio",
  "Safe first meetup ideas around Okitipupa campus",
];

function generateWingmanReply(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes("icebreaker") || lower.includes("opener") || lower.includes("message")) {
    return [
      "Here are 3 low-pressure openers that work great on campus:",
      "1. \"Quick debate: best spot for suya or snacks around Okitipupa after lectures?\"",
      "2. \"Saw you're in Computer Science — how are you surviving the semester so far?\"",
      "3. \"Your playlist taste looks elite. Drop 1 song I need to hear today.\"",
    ].join("\n\n");
  }
  if (lower.includes("bio")) {
    return "Try this formula (short, warm, easy to reply to): \"300L [Your Dept] · Powered by Afrobeats, late-night snacks, and good conversations. Tell me your go-to spot on campus.\"";
  }
  if (lower.includes("date") || lower.includes("meetup") || lower.includes("safe")) {
    return "Keep first meetups daytime, public, and low-pressure: grab cold drinks or snacks near the main campus gate, take an evening walk around campus with friends nearby, or study together at a busy spot before dinner.";
  }
  return "I'm Mingle AI — your campus wingman! Ask me for opening lines tailored to someone's department or interests, a bio refresh, or safe first-meetup ideas on OAUSTECH.";
}

export function MingleAiAssistant() {
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hey! I'm Mingle AI — your OAUSTECH campus wingman. Need an icebreaker, a better bio, or safe meetup ideas? Ask me anything.",
    },
  ]);
  const [input, setInput] = useState("");

  function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: AiMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const replyMsg: AiMessage = {
      id: `a_${Date.now() + 1}`,
      role: "assistant",
      text: generateWingmanReply(trimmed),
    };

    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput("");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF7] pb-24">
      <AppNavbar activePage="ai" />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6 sm:px-6">
        <div className="animate-header-in mb-5 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white bg-white shadow-[0_0_24px_rgba(232,74,95,0.25)]">
            <MingleIcon className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
              Mingle{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                AI
              </span>
            </h1>
            <p className="text-xs text-[#6E6273]">
              Icebreakers, bio polish, and safe campus meetup ideas
            </p>
          </div>
        </div>

        {/* Quick Prompts */}
        <div className="animate-fade-up mb-4 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendPrompt(q)}
              className="btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-left text-xs font-medium text-[#463B4C] transition active:scale-[0.98]"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-[#E84A5F]" />
              <span>{q}</span>
            </button>
          ))}
        </div>

        {/* Chat Card */}
        <div className="animate-fade-up flex flex-1 flex-col overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-sm">
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCF9FA] p-4 sm:p-6">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                    m.role === "user"
                      ? "rounded-br-sm bg-[#E84A5F] text-white"
                      : "rounded-bl-sm border border-[#EFE4E6] bg-white text-[#1C1520]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2.5 border-t border-[#F4EAEC] bg-white p-3.5 sm:px-5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Mingle AI for an opener or bio tip..."
              className="flex-1 rounded-full border border-[#E5D8DB] bg-[#FCF9FA] px-5 py-3 text-sm text-[#1C1520] outline-none transition focus:border-[#E84A5F] focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send to Mingle AI"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-sm transition hover:bg-[#D1364C] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>

      <BottomDock active="ai" />
    </div>
  );
}
