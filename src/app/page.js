"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const STORAGE_KEY = "morrow-chat-messages";

const suggestions = [
  {
    icon: "sparkles",
    title: "Make a complex idea simple",
    prompt: "Explain how the internet works like I'm 12.",
  },
  {
    icon: "code",
    title: "Get a little coding help",
    prompt:
      "Show me a simple JavaScript function to remove duplicates from an array.",
  },
  {
    icon: "lightbulb",
    title: "Find a fresh perspective",
    prompt:
      "What are a few small habits that can make a day feel more focused?",
  },
  {
    icon: "pen",
    title: "Write something together",
    prompt:
      "Help me write a warm, concise thank-you note after a job interview.",
  },
];

function Icon({ name, size = 18 }) {
  const paths = {
    arrow: <path d="M7 17 17 7M7 7h10v10" />,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    code: (
      <>
        <path d="m8 17-5-5 5-5M16 7l5 5-5 5M14 4l-4 16" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    plus: <path d="M12 5v14M5 12h14" />,
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z" />
      </>
    ),
    lightbulb: (
      <>
        <path d="M9 18h6M10 22h4M8.2 14.5A7 7 0 1 1 15.8 14.5c-.9.7-1.3 1.5-1.5 2.5h-4.6c-.2-1-.6-1.8-1.5-2.5Z" />
      </>
    ),
    pen: (
      <>
        <path d="m16 4 4 4L8 20H4v-4L16 4Z" />
        <path d="m14 6 4 4" />
      </>
    ),
    message: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
      </>
    ),
    x: <path d="m18 6-12 12M6 6l12 12" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Icon name="sparkles" size={19} />
    </span>
  );
}

function MessageContent({ content }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);
  const hasMessages = messages.length > 0;
  const conversationTitle =
    messages.find((message) => message.role === "user")?.content ||
    "New conversation";

  useEffect(() => {
    try {
      const savedMessages = window.localStorage.getItem(STORAGE_KEY);
      if (savedMessages) {
        const parsedMessages = JSON.parse(savedMessages);
        if (Array.isArray(parsedMessages)) setMessages(parsedMessages);
      }
    } catch (storageError) {
      console.error("Could not restore the saved conversation.", storageError);
      setStorageWarning(
        "This conversation could not be restored from this browser.",
      );
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;

    try {
      if (messages.length) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (storageError) {
      console.error("Could not save the conversation.", storageError);
      setStorageWarning(
        "Your latest messages could not be saved in this browser.",
      );
    }
  }, [messages, storageReady]);

  useEffect(() => {
    if (!messages.length && !isLoading) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  async function requestReply(conversation) {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Something went wrong. Please try again.",
        );
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "assistant", content: result.reply },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We couldn't reach the assistant. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoading) return;

    const nextMessages = [...messages, { role: "user", content: trimmedInput }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    await requestReply(nextMessages);
  }

  function startNewChat() {
    if (isLoading) return;
    setMessages([]);
    setInput("");
    setError("");
    textareaRef.current?.focus();
  }

  function fillSuggestion(prompt) {
    setInput(prompt);
    textareaRef.current?.focus();
  }

  function handleInputChange(event) {
    setInput(event.target.value);
    event.target.style.height = "auto";
    event.target.style.height = `${Math.min(event.target.scrollHeight, 180)}px`;
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Morrow home">
          <BrandMark />
          <span>morrow</span>
        </a>

        <button
          className="new-chat-button"
          onClick={startNewChat}
          type="button"
        >
          <Icon name="plus" size={17} />
          <span>New conversation</span>
          <span className="shortcut">⌘ K</span>
        </button>

        <div className="sidebar-section">
          <p className="sidebar-label">YOUR SPACE</p>
          <div
            className={`conversation-link ${hasMessages ? "is-active" : ""}`}
          >
            <Icon name="message" size={16} />
            <span>{conversationTitle}</span>
            {hasMessages && (
              <button
                aria-label="Clear conversation"
                className="clear-chat-button"
                onClick={startNewChat}
                title="Clear conversation"
                type="button"
              >
                <Icon name="trash" size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-note">
            <span className="privacy-dot" />
            <span>Your conversations stay yours.</span>
          </div>
          <div className="profile">
            <div className="profile-avatar">G</div>
            <div className="profile-copy">
              <span className="profile-name">Guest</span>
              <span className="profile-plan">A little room to think</span>
            </div>
            <span className="profile-menu" aria-hidden="true">
              ···
            </span>
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="mobile-brand">
            <BrandMark />
            <span>morrow</span>
          </div>
          <div className="topbar-status">
            <span className="status-dot" />
            <span>Ready when you are</span>
          </div>
          <button
            className="topbar-new-chat"
            onClick={startNewChat}
            type="button"
            aria-label="Start a new conversation"
          >
            <Icon name="plus" size={18} />
          </button>
        </header>

        <div className="chat-scroll-area">
          {!hasMessages ? (
            <section className="welcome">
              <div className="welcome-eyebrow">
                <span className="eyebrow-line" />A calmer kind of conversation
                <span className="eyebrow-line" />
              </div>
              <h1>
                A little more
                <br />
                <span>clarity,</span> a lot less noise.
              </h1>
              <p className="welcome-subtitle">
                A thoughtful space to explore ideas, solve problems, and figure
                out what&apos;s next.
              </p>

              <div className="suggestion-grid">
                {suggestions.map((suggestion, index) => (
                  <button
                    className="suggestion-card"
                    key={suggestion.title}
                    onClick={() => fillSuggestion(suggestion.prompt)}
                    style={{ "--card-index": index }}
                    type="button"
                  >
                    <span className="suggestion-icon">
                      <Icon name={suggestion.icon} size={17} />
                    </span>
                    <span className="suggestion-title">{suggestion.title}</span>
                    <span className="suggestion-prompt">
                      {suggestion.prompt}
                    </span>
                    <span className="suggestion-arrow">
                      <Icon name="arrow" size={15} />
                    </span>
                  </button>
                ))}
              </div>

              <div className="welcome-footnote">
                <span className="footnote-sparkle">✳</span>
                No question is too big, small, or half-formed.
              </div>
            </section>
          ) : (
            <section className="message-list" aria-live="polite">
              <div className="conversation-date">
                <span />
                YOUR CONVERSATION
                <span />
              </div>
              {messages.map((message, index) => (
                <article
                  className={`message-row ${message.role === "user" ? "user-row" : "assistant-row"}`}
                  key={`${message.role}-${index}`}
                >
                  {message.role === "assistant" && (
                    <div className="assistant-avatar">
                      <Icon name="sparkles" size={16} />
                    </div>
                  )}
                  <div className="message-body">
                    <div className="message-author">
                      {message.role === "user" ? "You" : "Morrow"}
                    </div>
                    {message.role === "assistant" ? (
                      <MessageContent content={message.content} />
                    ) : (
                      <p className="user-message">{message.content}</p>
                    )}
                  </div>
                  {message.role === "user" && (
                    <div className="user-avatar">G</div>
                  )}
                </article>
              ))}
              {isLoading && (
                <output className="message-row assistant-row loading-row">
                  <span className="sr-only">Morrow is thinking</span>
                  <div className="assistant-avatar">
                    <Icon name="sparkles" size={16} />
                  </div>
                  <div className="message-body">
                    <div className="message-author">Morrow</div>
                    <div className="thinking-indicator">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </output>
              )}
              {error && (
                <div className="error-banner" role="alert">
                  <span>{error}</span>
                  <button
                    onClick={() => requestReply(messages)}
                    type="button"
                    disabled={isLoading || messages.at(-1)?.role !== "user"}
                  >
                    Try again
                  </button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </section>
          )}
        </div>

        <div className={`composer-wrap ${hasMessages ? "has-messages" : ""}`}>
          {storageWarning && (
            <output className="storage-warning">{storageWarning}</output>
          )}
          {error && !hasMessages && (
            <p className="composer-error" role="alert">
              {error}
            </p>
          )}
          <form className="composer" onSubmit={handleSubmit}>
            <textarea
              aria-label="Message Morrow"
              autoComplete="off"
              maxLength={8000}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything, or just start somewhere…"
              ref={textareaRef}
              rows={1}
              value={input}
            />
            <div className="composer-bottom">
              <div className="composer-hint">
                <span className="hint-dot" />
                Thoughtful answers, one question at a time
              </div>
              <div className="composer-actions">
                <span className="keyboard-hint">↵ to send</span>
                <button
                  aria-label={
                    isLoading ? "Morrow is responding" : "Send message"
                  }
                  className="send-button"
                  disabled={!input.trim() || isLoading}
                  type="submit"
                >
                  {isLoading ? (
                    <span className="send-spinner" />
                  ) : (
                    <Icon name="send" size={16} />
                  )}
                </button>
              </div>
            </div>
          </form>
          <p className="disclaimer">
            Morrow can make mistakes. For important things, it&apos;s always
            worth a second look.
          </p>
        </div>
      </section>
    </main>
  );
}
