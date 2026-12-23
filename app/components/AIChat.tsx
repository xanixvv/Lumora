
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Sparkles,
  Plus,
  MessageCircle,
  Trash2,
  LoaderCircle,
  Bot,
  User,
  Copy,
  Check,
} from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const suggestions = [
  {
    title: "Plan my day",
    description: "Help me organise my priorities.",
    prompt: "Help me create a realistic and productive plan for today.",
  },
  {
    title: "Build consistency",
    description: "Get better at sticking to habits.",
    prompt: "Help me build consistency with my daily habits.",
  },
  {
    title: "Reflect & reset",
    description: "Think through how things are going.",
    prompt: "Help me reflect on my life and identify what I should improve.",
  },
  {
    title: "Set my goals",
    description: "Turn ambitions into actionable steps.",
    prompt: "Help me break my biggest goals into achievable steps.",
  },
];

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text: string) {
    const message = text.trim();

    if (!message || loading) return;

    setError("");
    setInput("");

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: message },
    ];

    setMessages(updatedMessages);
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      if (!data.reply || typeof data.reply !== "string") {
        throw new Error("Lumora AI returned an empty response.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach Lumora AI. Please try again."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function startNewChat() {
    if (loading) return;

    setMessages([]);
    setError("");
    setInput("");
    inputRef.current?.focus();
  }

  async function copyMessage(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      setError("Couldn't copy this message.");
    }
  }

  return (
    <main className="lumora-ai">
      <header className="lumora-ai-header">
        <div className="lumora-ai-heading">
          <div className="lumora-ai-icon">
            <Sparkles size={21} strokeWidth={1.7} />
          </div>

          <div>
            <div className="lumora-ai-eyebrow">YOUR PERSONAL ASSISTANT</div>
            <h1>Lumora AI</h1>
            <p>A little clarity for everything you're working towards.</p>
          </div>
        </div>

        <button
          className="lumora-ai-new-chat"
          onClick={startNewChat}
          disabled={loading}
          type="button"
        >
          <Plus size={16} />
          New conversation
        </button>
      </header>

      <section className="lumora-ai-workspace">
        <div className="lumora-ai-conversation">
          {messages.length === 0 ? (
            <div className="lumora-ai-welcome">
              <div className="lumora-ai-welcome-symbol">
                <Sparkles size={27} strokeWidth={1.5} />
              </div>

              <span className="lumora-ai-eyebrow">
                A FRESH START
              </span>

              <h2>What’s on your mind?</h2>

              <p>
                Your space to think, plan, reflect and make progress.
                Start wherever you are.
              </p>

              <div className="lumora-ai-suggestions">
                {suggestions.map((suggestion) => (
                  <button
                    type="button"
                    key={suggestion.title}
                    className="lumora-ai-suggestion"
                    onClick={() => sendMessage(suggestion.prompt)}
                    disabled={loading}
                  >
                    <span>
                      <strong>{suggestion.title}</strong>
                      <small>{suggestion.description}</small>
                    </span>
                    <ArrowUp size={16} className="lumora-ai-suggestion-arrow" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="lumora-ai-messages">
              {messages.map((message, index) => (
                <article
                  className={`lumora-ai-message ${
                    message.role === "user"
                      ? "lumora-ai-user-message"
                      : "lumora-ai-assistant-message"
                  }`}
                  key={index}
                >
                  <div className="lumora-ai-avatar">
                    {message.role === "user" ? (
                      <User size={17} />
                    ) : (
                      <Sparkles size={17} />
                    )}
                  </div>

                  <div className="lumora-ai-message-content">
                    <div className="lumora-ai-message-author">
                      {message.role === "user" ? "You" : "Lumora"}
                    </div>

                    <p>{message.content}</p>

                    {message.role === "assistant" && (
                      <button
                        type="button"
                        className="lumora-ai-copy"
                        onClick={() => copyMessage(message.content, index)}
                        aria-label="Copy response"
                      >
                        {copiedIndex === index ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                        {copiedIndex === index ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </article>
              ))}

              {loading && (
                <div className="lumora-ai-typing">
                  <div className="lumora-ai-avatar">
                    <Sparkles size={17} />
                  </div>
                  <div>
                    <span>Lumora is thinking</span>
                    <LoaderCircle size={16} className="lumora-ai-spinner" />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}

          {error && (
            <div className="lumora-ai-error">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")}>
                Dismiss
              </button>
            </div>
          )}
        </div>

        <form
  className="lumora-ai-composer"
  onSubmit={(event) => {
    event.preventDefault();
    sendMessage(input);
  }}
>
  <textarea
    ref={inputRef}
    value={input}
    onChange={(event) => setInput(event.target.value)}
    placeholder="Ask Lumora anything..."
    rows={1}
    disabled={loading}
    onKeyDown={(event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage(input);
      }
    }}
  />

  <button
    type="submit"
    disabled={!input.trim() || loading}
    aria-label="Send message"
    className="lumora-ai-send"
  >
    {loading ? (
      <LoaderCircle size={18} className="lumora-ai-spinner" />
    ) : (
      <ArrowUp size={19} />
    )}
  </button>
</form>
        <div className="lumora-ai-disclaimer">
          <MessageCircle size={12} />
          Lumora AI can make mistakes. Always review important decisions.
        </div>
      </section>
    </main>
  );
}
