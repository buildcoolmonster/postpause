"use client";

import { APP_NAME } from "@/lib/brand";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSession, signIn } from "@/lib/session-client";
import Link from "next/link";
import {
  FaYoutube,
  FaInstagram,
  FaFacebook,
  FaLinkedin,
  FaPinterest,
  FaRobot,
  FaPaperPlane,
  FaShareAlt,
  FaBolt,
} from "react-icons/fa";
import { FaXTwitter, FaThreads } from "react-icons/fa6";
import { SiTiktok } from "react-icons/si";
import {
  FiPlus,
  FiMessageSquare,
  FiTrash2,
  FiCalendar,
  FiInfo,
  FiCopy,
  FiCheck,
  FiSquare,
  FiArrowDown,
  FiSearch,
  FiX,
  FiRefreshCw,
} from "react-icons/fi";
import PostComposerModal from "@/components/composer/PostComposerModal";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const PLATFORM_ICONS = {
  youtube: { name: "YouTube", Icon: FaYoutube, color: "text-red-500" },
  tiktok: { name: "TikTok", Icon: SiTiktok, color: "text-zinc-900 dark:text-zinc-100" },
  instagram: { name: "Instagram", Icon: FaInstagram, color: "text-pink-500" },
  x_twitter: { name: "X", Icon: FaXTwitter, color: "text-zinc-900 dark:text-zinc-100" },
  facebook: { name: "Facebook", Icon: FaFacebook, color: "text-blue-600" },
  linkedin: { name: "LinkedIn", Icon: FaLinkedin, color: "text-blue-600" },
  threads: { name: "Threads", Icon: FaThreads, color: "text-zinc-800 dark:text-zinc-200" },
  pinterest: { name: "Pinterest", Icon: FaPinterest, color: "text-rose-500" },
};

const PROMPT_SUGGESTIONS = [
  "Draft a viral product launch announcement across YouTube and X.",
  "Write 3 engaging post hooks about AI productivity tips.",
  "Create a week-long content calendar theme for my channels.",
  "Write an insightful LinkedIn post on creator workflows.",
];

const DEFAULT_WELCOME = `Hello! I'm your **${APP_NAME} AI Agent** with context memory.

### What I can help with:
- **Viral Copy**: High-converting hooks, captions, and platform-specific hashtags.
- **1-Click Scheduling**: Structured post proposals ready to open straight in your Composer.
- **Context Memory**: I remember your brand voice and instructions throughout each thread.

Pick your target channels and tell me what you'd like to plan!`;

let fallbackIdCounter = 0;
function makeId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  fallbackIdCounter += 1;
  return `${prefix}_${fallbackIdCounter}`;
}

function sanitizeText(str) {
  if (!str) return "";
  return str
    .replace(/powered by \*\*gpt-5-mini\*\* with context memory\.?/gi, "with persistent context memory.")
    .replace(/\*\*gpt-5-mini\*\*/gi, "AI Assistant")
    .replace(/gpt-5-mini/gi, "AI Assistant")
    .replace(/```(?:json)?\s*\[\s*\{\s*"action":\s*"schedule_post"[\s\S]*?```/gi, "")
    .replace(/```(?:json)?\s*\{\s*"action":\s*"schedule_post"[\s\S]*?```/gi, "");
}

function formatRelativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatMessageTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function CodeBlock({ language, children }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children).replace(/\n$/, "");

  const handleCopy = () => {
    navigator.clipboard?.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-[#dce4f5] bg-[#f4f7ff]/90 dark:border-white/10 dark:bg-[#0e121e]">
      <div className="flex items-center justify-between border-b border-[#dce4f5] bg-white/70 px-3 py-1.5 text-[10px] font-medium text-zinc-500 uppercase dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
        <span className="font-mono">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 transition-colors hover:bg-[#eef3ff] hover:text-[#3451e5] dark:text-zinc-300 dark:hover:bg-white/10"
        >
          {copied ? <FiCheck className="size-3 text-emerald-500" /> : <FiCopy className="size-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="scrollbar-subtle overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed text-zinc-800 dark:text-zinc-200">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

function FormattedMessage({ content, isStreaming = false }) {
  if (!content && !isStreaming) return null;
  const cleaned = sanitizeText(content);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed break-words text-zinc-800 dark:text-zinc-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-3 mb-1.5 text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-white">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-2.5 mb-1 text-[13.5px] font-semibold text-zinc-900 dark:text-white">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-2 mb-1 text-[12px] font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-300">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="my-1 text-[13px] leading-relaxed text-zinc-800 dark:text-zinc-200">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-zinc-900 dark:text-white">{children}</strong>
          ),
          ul: ({ children }) => <ul className="my-1.5 list-none space-y-1 pl-0.5">{children}</ul>,
          ol: ({ children }) => (
            <ol className="my-1.5 list-decimal space-y-1 pl-5 text-[13px] text-zinc-800 dark:text-zinc-200">
              {children}
            </ol>
          ),
          li: ({ children, node }) => {
            if (node?.parent?.tagName === "ol") {
              return <li className="my-0.5 leading-relaxed">{children}</li>;
            }
            return (
              <li className="my-0.5 flex items-start gap-2 leading-relaxed">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#3451e5] dark:bg-blue-400" />
                <span className="flex-1">{children}</span>
              </li>
            );
          },
          code({ inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");
            if (!inline && (match || String(children).includes("\n"))) {
              return <CodeBlock language={match?.[1]}>{children}</CodeBlock>;
            }
            return (
              <code
                className="rounded-md border border-[#dce4ff] bg-[#eef3ff] px-1.5 py-0.5 font-mono text-[11.5px] text-[#3451e5] dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="my-2 rounded-r-lg border-l-2 border-[#3451e5] bg-[#eef3ff]/70 py-1.5 pl-3 text-[12.5px] italic text-zinc-700 dark:bg-blue-500/10 dark:text-zinc-300">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-2.5 overflow-x-auto rounded-xl border border-[#dce4f5] dark:border-white/10">
              <table className="min-w-full divide-y divide-[#eceef0] text-xs dark:divide-white/10">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-[#f4f7ff] px-3 py-2 text-left text-[11px] font-semibold text-zinc-900 dark:bg-white/[0.04] dark:text-white">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-t border-[#eceef0] px-3 py-2 text-zinc-700 dark:border-white/10 dark:text-zinc-300">
              {children}
            </td>
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              className="font-medium text-[#3451e5] hover:underline dark:text-blue-400"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {cleaned}
      </ReactMarkdown>
      {isStreaming && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse rounded-full bg-[#3451e5] align-middle dark:bg-blue-400"
        />
      )}
    </div>
  );
}

function PostProposalCard({ proposal, index, total, onOpenComposer }) {
  const [showJson, setShowJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(JSON.stringify(proposal, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="liquid-glass-card space-y-2.5 rounded-2xl p-3.5">
      <div className="flex items-center justify-between border-b border-[#e5eaf5] pb-2 dark:border-white/10">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span className="text-[11px] font-semibold tracking-wider text-[#3451e5] uppercase dark:text-blue-400">
            {total > 1 ? `Post Proposal #${index + 1}` : "Proposed Post"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {proposal.platforms?.map((pKey) => {
            const pInfo = PLATFORM_ICONS[pKey] || {
              name: pKey,
              Icon: FaShareAlt,
              color: "text-zinc-500",
            };
            const PIcon = pInfo.Icon;
            return (
              <span
                key={pKey}
                className="flex size-6 items-center justify-center rounded-md border border-[#e5eaf5] bg-white/80 dark:border-white/10 dark:bg-white/[0.06]"
                title={pInfo.name}
              >
                <PIcon className={`size-3 ${pInfo.color}`} />
              </span>
            );
          })}
        </div>
      </div>

      {proposal.title && (
        <div>
          <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Title
          </span>
          <p className="mt-0.5 text-[13px] font-semibold text-zinc-900 dark:text-white">
            {proposal.title}
          </p>
        </div>
      )}

      {proposal.description && (
        <div>
          <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Caption
          </span>
          <p className="mt-0.5 line-clamp-5 text-xs leading-relaxed whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
            {proposal.description}
          </p>
        </div>
      )}

      {proposal.tags && (
        <div>
          <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Tags
          </span>
          <p className="mt-0.5 font-mono text-[11px] text-[#3451e5] dark:text-blue-400">
            {proposal.tags}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-[#e5eaf5] pt-2.5 dark:border-white/10">
        <button
          type="button"
          onClick={() => setShowJson(!showJson)}
          className="cursor-pointer rounded-lg border border-[#e5eaf5] bg-white/80 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300"
        >
          {showJson ? "Hide JSON" : "View JSON"}
        </button>

        <button
          type="button"
          onClick={() => onOpenComposer(proposal)}
          className="liquid-glass-btn-primary flex cursor-pointer items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-xs font-medium"
        >
          <FiCalendar className="size-3.5" />
          <span>Open in Composer</span>
        </button>
      </div>

      {showJson && (
        <div className="rounded-xl border border-[#dce4f5] bg-[#f4f7ff] p-2.5 dark:border-white/10 dark:bg-[#0e121e]">
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-zinc-500">
            <span>Payload</span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="cursor-pointer font-semibold text-[#3451e5] hover:underline dark:text-blue-400"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed whitespace-pre text-zinc-800 dark:text-zinc-300">
            <code>{JSON.stringify(proposal, null, 2)}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

function PanelToggleCloseIcon({ side = "left" }) {
  return side === "left" ? (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <path d="M7.5 3.5v13" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <path d="M12.5 3.5v13" />
    </svg>
  );
}

export default function AgentWorkspace() {
  const { data: session, status } = useSession();

  const [accounts, setAccounts] = useState([]);
  const [selectedChannels, setSelectedChannels] = useState([]);

  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  // Responsive side panel states (both sides have close/open controls!)
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [composerInitialPost, setComposerInitialPost] = useState(null);

  const scrollAreaRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);
  const userScrolledUpRef = useRef(false);
  const rafRef = useRef(null);

  // Reset the side panels only when crossing a layout breakpoint.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const wide = window.matchMedia("(min-width: 80rem)");
    const syncLayout = () => {
      if (!desktop.matches) {
        setHistoryOpen(false);
        setChannelsOpen(false);
      } else if (wide.matches) {
        setHistoryOpen(true);
        setChannelsOpen(true);
      } else {
        setHistoryOpen(true);
        setChannelsOpen(false);
      }
    };
    queueMicrotask(syncLayout);
    desktop.addEventListener("change", syncLayout);
    wide.addEventListener("change", syncLayout);
    return () => {
      desktop.removeEventListener("change", syncLayout);
      wide.removeEventListener("change", syncLayout);
    };
  }, []);

  // Fetch connected accounts
  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    fetch("/api/social/accounts")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active) return;
        const accList = Array.isArray(data) ? data : [];
        setAccounts(accList);
        const keys = Array.from(
          new Set(
            accList.map((a) => {
              const p = (a.platform_name || "").toLowerCase();
              return p === "x" || p === "twitter" ? "x_twitter" : p;
            })
          )
        );
        setSelectedChannels(keys);
      })
      .catch((err) => console.warn("Failed to fetch accounts:", err));
    return () => {
      active = false;
    };
  }, [status]);

  const threadKey = `social_agent_threads:${session?.user?.id}`;
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(threadKey);
        if (saved) {
          let parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed = parsed.map((thread) => ({
              ...thread,
              messages: (thread.messages || []).map((m) => ({
                ...m,
                content: sanitizeText(m.content),
              })),
            }));
            localStorage.setItem(threadKey, JSON.stringify(parsed));
            setThreads(parsed);
            setActiveThreadId(parsed[0].id);
            setMessages(parsed[0].messages || []);
            return;
          }
        }
      } catch (e) {
        console.warn("Failed to load threads:", e);
      }

      const initialThread = {
        id: "thread_" + Date.now(),
        title: "New Strategy Chat",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: "welcome",
            role: "assistant",
            content: DEFAULT_WELCOME,
            createdAt: new Date().toISOString(),
          },
        ],
      };
      setThreads([initialThread]);
      setActiveThreadId(initialThread.id);
      setMessages(initialThread.messages);
      localStorage.setItem(threadKey, JSON.stringify([initialThread]));
    });
  }, [threadKey]);

  // Abort active stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputText]);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
    userScrolledUpRef.current = false;
    setShowScrollBottom(false);
  }, []);

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    userScrolledUpRef.current = scrolledUp;
    setShowScrollBottom(scrolledUp);
  };

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
    }
  }, [messages, statusLabel, isStreaming]);

  const persistThreads = useCallback((nextThreads) => {
    try {
      localStorage.setItem(threadKey, JSON.stringify(nextThreads));
    } catch {
      // Storage quota full
    }
  }, [threadKey]);

  const updateThreadMessages = useCallback((threadId, newMessages, customTitle = null) => {
    setThreads((prev) => {
      const updated = prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              title: customTitle || t.title,
              messages: newMessages,
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      persistThreads(updated);
      return updated;
    });
  }, [persistThreads]);

  const toggleChannel = (key) => {
    setSelectedChannels((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectThread = (threadId) => {
    const found = threads.find((t) => t.id === threadId);
    if (!found) return;
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStatusLabel("");
    setActiveThreadId(found.id);
    setMessages(found.messages || []);
    setErrorMsg("");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setHistoryOpen(false);
    }
  };

  const createFreshThread = () => {
    const targetNames =
      selectedChannels.map((k) => PLATFORM_ICONS[k]?.name || k).join(", ") ||
      "all connected channels";
    return {
      id: makeId("thread"),
      title: "New Strategy Chat",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: makeId("welcome"),
          role: "assistant",
          content: `New conversation started! Target channels: **${targetNames}**.\n\nWhat social campaign or post would you like to create?`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
  };

  const handleNewThread = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStatusLabel("");
    const newThread = createFreshThread();
    setThreads((prev) => {
      const updated = [newThread, ...prev];
      persistThreads(updated);
      return updated;
    });
    setActiveThreadId(newThread.id);
    setMessages(newThread.messages);
    setErrorMsg("");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setHistoryOpen(false);
    }
  };

  const handleDeleteThread = (e, threadId) => {
    e.stopPropagation();
    if (!confirm("Delete this conversation?")) return;

    const remaining = threads.filter((t) => t.id !== threadId);
    if (remaining.length === 0) {
      const fresh = createFreshThread();
      setThreads([fresh]);
      setActiveThreadId(fresh.id);
      setMessages(fresh.messages);
      persistThreads([fresh]);
      return;
    }

    setThreads(remaining);
    persistThreads(remaining);
    if (activeThreadId === threadId) {
      setActiveThreadId(remaining[0].id);
      setMessages(remaining[0].messages || []);
    }
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStatusLabel("");
  };

  const handleCopyMessage = (msg) => {
    navigator.clipboard?.writeText(sanitizeText(msg.content));
    setCopiedMsgId(msg.id);
    setTimeout(() => setCopiedMsgId(null), 1800);
  };

  const handleSendMessage = async (customText = null, overrideHistoryMessages = null) => {
    const textToSend = (customText ?? inputText).trim();
    if (!textToSend || isStreaming) return;

    setInputText("");
    setErrorMsg("");
    userScrolledUpRef.current = false;

    const baseMessages = overrideHistoryMessages ?? messages;
    const userMsg = {
      id: makeId("user"),
      role: "user",
      content: textToSend,
      createdAt: new Date().toISOString(),
    };
    const assistantMsgId = makeId("assistant");
    const placeholderMsg = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      postProposal: null,
      postProposals: [],
      createdAt: new Date().toISOString(),
    };

    const messagesWithUser = [...baseMessages, userMsg];
    const messagesWithPlaceholder = [...messagesWithUser, placeholderMsg];
    setMessages(messagesWithPlaceholder);

    const userMsgCount = messagesWithUser.filter((m) => m.role === "user").length;
    const threadTitle =
      userMsgCount === 1
        ? textToSend.slice(0, 36) + (textToSend.length > 36 ? "…" : "")
        : null;

    updateThreadMessages(activeThreadId, messagesWithUser, threadTitle);
    setIsStreaming(true);
    setStatusLabel("Connecting…");

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedText = "";
    let proposals = [];
    let flushScheduled = false;

    const flushUpdate = () => {
      flushScheduled = false;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: accumulatedText,
                postProposals: proposals,
                postProposal: proposals[0] || null,
              }
            : m
        )
      );
    };

    const scheduleFlush = () => {
      if (flushScheduled) return;
      flushScheduled = true;
      rafRef.current = requestAnimationFrame(flushUpdate);
    };

    try {
      const historyToSend = messagesWithUser.slice(-10).map((m) => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content || "",
      }));

      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: textToSend,
          messages: historyToSend,
          history: historyToSend.slice(0, -1),
          selectedChannels,
          targetChannels: selectedChannels,
          threadId: activeThreadId,
          stream: true,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with ${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split("\n\n");
          buffer = events.pop() || "";

          for (const rawEvent of events) {
            const line = rawEvent.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;
            let payload;
            try {
              payload = JSON.parse(line.slice(6));
            } catch {
              continue;
            }

            if (payload.type === "status") {
              setStatusLabel(payload.text);
            } else if (payload.type === "delta") {
              setStatusLabel("");
              accumulatedText += payload.text;
              scheduleFlush();
            } else if (payload.type === "proposals") {
              proposals = payload.postProposals || (payload.postProposal ? [payload.postProposal] : []);
              scheduleFlush();
            } else if (payload.type === "error") {
              throw new Error(payload.error || "Streaming error occurred.");
            }
          }
        }
      } else {
        const data = await res.json();
        accumulatedText = data.reply || "I've analyzed your request.";
        proposals = data.postProposals || (data.postProposal ? [data.postProposal] : []);
      }

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const finalAssistantMsg = {
        ...placeholderMsg,
        content: accumulatedText || "Response cancelled.",
        postProposals: proposals,
        postProposal: proposals[0] || null,
      };
      const finalList = [...messagesWithUser, finalAssistantMsg];
      setMessages(finalList);
      updateThreadMessages(activeThreadId, finalList);
    } catch (err) {
      if (err.name === "AbortError") {
        const partialList = accumulatedText
          ? [
              ...messagesWithUser,
              {
                ...placeholderMsg,
                content: accumulatedText,
                postProposals: proposals,
                postProposal: proposals[0] || null,
              },
            ]
          : messagesWithUser;
        setMessages(partialList);
        updateThreadMessages(activeThreadId, partialList);
      } else {
        console.error("Agent chat error:", err);
        setErrorMsg(err.message || "Failed to get response from agent.");
        setMessages(messagesWithUser);
      }
    } finally {
      setIsStreaming(false);
      setStatusLabel("");
      abortControllerRef.current = null;
    }
  };

  const handleRegenerateLast = () => {
    if (isStreaming || messages.length < 2) return;
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === "user");
    if (lastUserIdx === -1) return;
    const realIdx = messages.length - 1 - lastUserIdx;
    const promptText = messages[realIdx].content;
    const priorMessages = messages.slice(0, realIdx);
    handleSendMessage(promptText, priorMessages);
  };

  const handleOpenProposalInComposer = (proposal) => {
    setComposerInitialPost({
      platform: proposal.platforms?.[0] || "youtube",
      title: proposal.title || "",
      description: proposal.description || "",
      tags: proposal.tags || "",
      platforms: proposal.platforms || selectedChannels,
    });
    setComposerOpen(true);
  };

  const filteredThreads = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        (t.title || "").toLowerCase().includes(q) ||
        (t.messages || []).some((m) => (m.content || "").toLowerCase().includes(q))
    );
  }, [threads, historySearch]);

  const userInitial = (session?.user?.name || session?.user?.email || "U")
    .charAt(0)
    .toUpperCase();

  if (status === "unauthenticated") {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6">
        <div className="liquid-glass-card max-w-sm space-y-4 rounded-2xl p-6 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f6df9] to-[#3451e5] text-white shadow-sm">
            <FaRobot className="size-5" />
          </div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            Sign In to Use the Agent
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Authenticate to access your connected channels and streaming AI assistant.
          </p>
          <button
            type="button"
            onClick={() => signIn()}
            className="liquid-glass-btn-primary cursor-pointer rounded-xl px-4 py-2 text-xs font-medium"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-transparent text-zinc-900 dark:text-zinc-100">
      {/* Mobile Drawer Backdrop */}
      {(channelsOpen || historyOpen) && (
        <div
          className="fixed inset-0 z-30 bg-black/25 backdrop-blur-[1px] lg:hidden"
          onClick={() => {
            setChannelsOpen(false);
            setHistoryOpen(false);
          }}
        />
      )}

      {/* ========================================================= */}
      {/* LEFT PANEL: Target Channels (Collapsible on both desktop/mobile) */}
      {/* ========================================================= */}
      {channelsOpen && (
        <aside className="liquid-glass-card fixed inset-y-0 left-0 z-40 flex h-full w-[248px] shrink-0 flex-col rounded-none border-y-0 border-l-0 lg:static lg:z-auto">
          <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-[#e5eaf5] px-4 dark:border-white/10">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase dark:text-white">
                Channels
              </h2>
              <span className="rounded-md bg-[#eef3ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-300">
                {selectedChannels.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setChannelsOpen(false)}
              className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              title="Close channels panel"
              aria-label="Close channels panel"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="scrollbar-subtle flex-1 space-y-1.5 overflow-y-auto p-3">
            {accounts.length === 0 ? (
              <div className="space-y-2.5 rounded-xl border border-dashed border-[#d6dff5] bg-white/50 p-4 text-center dark:border-white/15 dark:bg-white/[0.03]">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No channels connected yet.
                </p>
                <Link
                  href="/integrations"
                  className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  <FiPlus className="size-3.5" />
                  <span>Connect</span>
                </Link>
              </div>
            ) : (
              accounts.map((acc) => {
                const rawPlat = (acc.platform_name || "").toLowerCase();
                const platKey = rawPlat === "x" || rawPlat === "twitter" ? "x_twitter" : rawPlat;
                const config = PLATFORM_ICONS[platKey] || {
                  name: acc.platform_name || platKey,
                  Icon: FaShareAlt,
                  color: "text-zinc-500",
                };
                const Icon = config.Icon;
                const isSelected = selectedChannels.includes(platKey);

                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => toggleChannel(platKey)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                      isSelected
                        ? "border-[#c7d5ff] bg-[#eef3ff]/90 text-zinc-900 shadow-2xs dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-white"
                        : "border-transparent bg-transparent text-zinc-600 hover:bg-white/60 dark:text-zinc-400 dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon className={`size-4 shrink-0 ${config.color}`} />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{config.name}</div>
                        <div className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                          {acc.account_name || "Connected"}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="size-2 shrink-0 rounded-full bg-[#3451e5] dark:bg-blue-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-[#e5eaf5] p-3 dark:border-white/10">
            <Link
              href="/integrations"
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#dce4f5] bg-white/75 text-xs font-medium text-zinc-700 transition-colors hover:border-[#3451e5] hover:text-[#3451e5] dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
            >
              <FiPlus className="size-3.5" />
              <span>Add Channel</span>
            </Link>
          </div>
        </aside>
      )}

      {/* ========================================================= */}
      {/* CENTER PANEL: Streaming AI Chat Workspace                 */}
      {/* ========================================================= */}
      <section className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Chat Sub-Header with Both Panel Toggle Controls */}
        <div className="liquid-glass-header flex h-[54px] shrink-0 items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {/* Toggle Left Channels Panel */}
            <button
              type="button"
              onClick={() => setChannelsOpen((prev) => !prev)}
              className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                channelsOpen
                  ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
                  : "border-[#e2e8f5] bg-white/75 text-zinc-700 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
              }`}
              title={channelsOpen ? "Hide channels" : "Show channels"}
            >
              <PanelToggleCloseIcon side="left" />
              <span className="hidden sm:inline">Channels</span>
              {selectedChannels.length > 0 && (
                <span className="rounded bg-[#3451e5]/10 px-1 font-mono text-[10px] font-semibold text-[#3451e5] dark:bg-blue-400/20 dark:text-blue-300">
                  {selectedChannels.length}
                </span>
              )}
            </button>

            <div className="hidden h-4 w-px bg-[#dce4f5] sm:block dark:bg-white/10" />

            <div className="flex min-w-0 items-center gap-2">
              <div className="hidden size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#4f6df9] to-[#3451e5] text-white shadow-xs sm:flex">
                <FaRobot className="size-3.5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-[13px] font-semibold text-zinc-900 dark:text-white">
                  {threads.find((t) => t.id === activeThreadId)?.title || "AI Marketing Agent"}
                </h2>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewThread}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2e8f5] bg-white/75 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-white hover:text-[#3451e5] dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
              title="Start a new chat"
            >
              <FiPlus className="size-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            {/* Toggle Right History Panel */}
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                historyOpen
                  ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
                  : "border-[#e2e8f5] bg-white/75 text-zinc-700 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
              }`}
              title={historyOpen ? "Hide chat history" : "Show chat history"}
            >
              <span className="hidden sm:inline">History</span>
              <span className="rounded bg-[#3451e5]/10 px-1 font-mono text-[10px] font-semibold text-[#3451e5] dark:bg-blue-400/20 dark:text-blue-300">
                {threads.length}
              </span>
              <PanelToggleCloseIcon side="right" />
            </button>
          </div>
        </div>

        {/* Scrollable Message Stream */}
        <div
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="scrollbar-subtle min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6"
        >
          <div className="mx-auto max-w-3xl space-y-5">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastAssistant = !isUser && idx === messages.length - 1;
              const isMsgStreaming = isStreaming && isLastAssistant;
              const proposals =
                Array.isArray(msg.postProposals) && msg.postProposals.length > 0
                  ? msg.postProposals
                  : msg.postProposal
                  ? [msg.postProposal]
                  : [];

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                >
                  {/* Avatar */}
                  <div className="mt-0.5 shrink-0">
                    {isUser ? (
                      <div className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4f6df9] to-[#3451e5] text-[11px] font-semibold text-white shadow-xs">
                        {userInitial}
                      </div>
                    ) : (
                      <div className="liquid-glass-card flex size-7 items-center justify-center rounded-full text-[#3451e5] dark:text-blue-400">
                        <FaRobot className="size-3.5" />
                      </div>
                    )}
                  </div>

                  {/* Message Column */}
                  <div
                    className={`group flex min-w-0 max-w-[88%] flex-col gap-2 sm:max-w-[82%] ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={
                        isUser
                          ? "liquid-glass-btn-primary rounded-2xl rounded-tr-md px-4 py-2.5 text-[13px] leading-relaxed"
                          : "liquid-glass-card w-full rounded-2xl rounded-tl-md px-4 py-3"
                      }
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{sanitizeText(msg.content)}</p>
                      ) : !msg.content && isMsgStreaming ? (
                        <div className="flex items-center gap-2.5 py-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="flex gap-1">
                            <span className="size-1.5 animate-bounce rounded-full bg-[#3451e5] [animation-delay:-0.3s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-[#3451e5] [animation-delay:-0.15s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-[#3451e5]" />
                          </span>
                          <span className="font-medium text-zinc-600 dark:text-zinc-300">
                            {statusLabel || "Thinking…"}
                          </span>
                        </div>
                      ) : (
                        <FormattedMessage content={msg.content} isStreaming={isMsgStreaming} />
                      )}
                    </div>

                    {/* Structured Post Proposals */}
                    {proposals.length > 0 && (
                      <div className="w-full space-y-2.5">
                        {proposals.map((proposal, pIdx) => (
                          <PostProposalCard
                            key={pIdx}
                            proposal={proposal}
                            index={pIdx}
                            total={proposals.length}
                            onOpenComposer={handleOpenProposalInComposer}
                          />
                        ))}
                      </div>
                    )}

                    {/* Message Meta & Quick Actions */}
                    <div
                      className={`flex items-center gap-2 px-1 text-[10.5px] text-zinc-400 ${
                        isUser ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      {msg.createdAt && <span>{formatMessageTime(msg.createdAt)}</span>}

                      {!isUser && msg.content && !isMsgStreaming && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/70 hover:text-[#3451e5] dark:hover:bg-white/10"
                            title="Copy response"
                          >
                            {copiedMsgId === msg.id ? (
                              <FiCheck className="size-3 text-emerald-500" />
                            ) : (
                              <FiCopy className="size-3" />
                            )}
                            <span>{copiedMsgId === msg.id ? "Copied" : "Copy"}</span>
                          </button>

                          {isLastAssistant && messages.some((m) => m.role === "user") && (
                            <button
                              type="button"
                              onClick={handleRegenerateLast}
                              className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/70 hover:text-[#3451e5] dark:hover:bg-white/10"
                              title="Regenerate response"
                            >
                              <FiRefreshCw className="size-3" />
                              <span>Retry</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {errorMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <FiInfo className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Starter Prompt Suggestions */}
            {messages.length <= 2 && !isStreaming && (
              <div className="pt-2">
                <p className="mb-2 text-[10.5px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Try asking
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(suggestion)}
                      className="liquid-glass-card flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-left text-xs text-zinc-700 transition-all hover:border-[#b7cbff] hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                    >
                      <FaBolt className="mt-0.5 size-3 shrink-0 text-[#3451e5] dark:text-blue-400" />
                      <span className="leading-snug">{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} className="h-2" />
          </div>
        </div>

        {/* Floating Scroll-to-Bottom Pill */}
        {showScrollBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom("smooth")}
            aria-label="Scroll to latest message"
            className="liquid-glass-modal absolute right-1/2 bottom-[106px] z-20 flex size-8 translate-x-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-700 transition hover:scale-105 hover:text-[#3451e5] dark:text-zinc-200"
          >
            <FiArrowDown className="size-4" />
          </button>
        )}

        {/* Composer Input Bar */}
        <div className="shrink-0 px-3 pt-2 pb-3 sm:px-6 sm:pb-4">
          <div className="mx-auto max-w-3xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="liquid-glass-modal flex items-end gap-2 rounded-2xl p-2 pl-4 focus-within:ring-2 focus-within:ring-[#3451e5]/25"
            >
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask your agent to write, brainstorm, or schedule posts…"
                rows={1}
                className="scrollbar-subtle max-h-40 min-h-[36px] w-full resize-none bg-transparent py-2 text-[13px] leading-relaxed text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-red-600 text-white shadow-sm transition hover:bg-red-500 active:scale-95"
                  title="Stop generating"
                  aria-label="Stop generating"
                >
                  <FiSquare className="size-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="liquid-glass-btn-primary flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
                  title="Send message"
                  aria-label="Send message"
                >
                  <FaPaperPlane className="size-3.5" />
                </button>
              )}
            </form>

            <div className="mt-1.5 flex items-center justify-between px-2 text-[10.5px] text-zinc-400">
              <span>Enter to send • Shift+Enter for new line</span>
              <span className="truncate">
                {selectedChannels.length} {selectedChannels.length === 1 ? "channel" : "channels"} targeted
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* RIGHT PANEL: Chat History (Collapsible with close button) */}
      {/* ========================================================= */}
      {historyOpen && (
        <aside className="liquid-glass-card fixed inset-y-0 right-0 z-40 flex h-full w-[264px] shrink-0 flex-col rounded-none border-y-0 border-r-0 lg:static lg:z-auto">
          <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-[#e5eaf5] px-4 dark:border-white/10">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase dark:text-white">
                History
              </h2>
              <span className="rounded-md bg-[#eef3ff] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-300">
                {threads.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              title="Close chat history"
              aria-label="Close chat history"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="space-y-2.5 p-3 pb-2">
            <button
              type="button"
              onClick={handleNewThread}
              className="liquid-glass-btn-primary flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium"
            >
              <FiPlus className="size-3.5" />
              <span>New Chat</span>
            </button>

            <div className="relative">
              <FiSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search chats…"
                className="h-8 w-full rounded-lg border border-[#e2e8f5] bg-white/75 pr-3 pl-8 text-xs text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-[#3451e5] focus:ring-2 focus:ring-[#3451e5]/15 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="scrollbar-subtle flex-1 space-y-1 overflow-y-auto px-3 pb-3">
            {filteredThreads.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-400">No matching chats</p>
            ) : (
              filteredThreads.map((thread) => {
                const isActive = thread.id === activeThreadId;
                return (
                  <div
                    key={thread.id}
                    onClick={() => handleSelectThread(thread.id)}
                    className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-all ${
                      isActive
                        ? "border-[#c7d5ff] bg-[#eef3ff]/90 text-zinc-900 shadow-2xs dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-white"
                        : "border-transparent text-zinc-600 hover:bg-white/60 dark:text-zinc-400 dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <FiMessageSquare
                        className={`mt-0.5 size-3.5 shrink-0 ${
                          isActive ? "text-[#3451e5] dark:text-blue-400" : "text-zinc-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{thread.title}</p>
                        <p className="mt-0.5 text-[10px] text-zinc-400">
                          {formatRelativeTime(thread.updatedAt || thread.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteThread(e, thread.id)}
                      className="shrink-0 cursor-pointer rounded-md p-1 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
                      title="Delete chat"
                      aria-label="Delete chat"
                    >
                      <FiTrash2 className="size-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Post Composer Modal */}
      {composerOpen && (
        <PostComposerModal
          isOpen={composerOpen}
          onClose={() => {
            setComposerOpen(false);
            setComposerInitialPost(null);
          }}
          initialPost={composerInitialPost}
          onPostSaved={() => {
            setComposerOpen(false);
            setComposerInitialPost(null);
          }}
        />
      )}
    </div>
  );
}
