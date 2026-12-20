"use client";

import { useEffect, useRef, useState } from "react";
import { FaMagic, FaCheck, FaSync } from "react-icons/fa";
import { FiX, FiAlertCircle } from "react-icons/fi";

const TONES = [
  "Engaging",
  "Professional",
  "Casual",
  "Excited",
  "Educational",
  "Viral",
  "Storytelling",
];

export default function AiPostWriter({
  platform = "youtube",
  onApply,
  onClose,
}) {
  const promptRef = useRef(null);
  useEffect(() => {
    promptRef.current?.focus();
  }, []);
  const [prompt, setPrompt] = useState("");
  const [selectedTone, setSelectedTone] = useState("Engaging");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedResult, setGeneratedResult] = useState(null);

  const handleGenerate = async () => {
    if (loading) return;
    if (!prompt.trim()) {
      setError("Please enter a topic or instruction for your post.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          platform,
          tone: selectedTone,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate post with AI.");
      }

      setGeneratedResult(data.data);
    } catch (err) {
      setError(err.message || "Failed to connect to AI generation service.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrefill = () => {
    if (!generatedResult) return;
    onApply(generatedResult);
  };

  return (
    <div className="liquid-glass-card glass-enter space-y-4 rounded-xl p-4 text-xs text-zinc-900 transition-colors dark:text-zinc-100">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#eceef0] pb-3 dark:border-[#262626]">
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-b from-[#4f6df9] to-[#3451e5] text-white shadow-xs">
            <FaMagic className="size-3" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-zinc-900 dark:text-white">
                Generate Post with AI
              </span>
              <span className="rounded-md border border-[#dce4ff] bg-[#eef3ff] px-2 py-0.5 text-[10px] font-medium text-[#3451e5] capitalize dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
                {platform === "calendar" ? "All channels" : platform.replace("_", " ")}
              </span>
            </div>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            title="Close AI Assistant"
            aria-label="Close AI Assistant"
          >
            <FiX className="size-4" />
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <FiAlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Source / Prompt */}
      <div className="space-y-1.5">
        <label className="block text-[12px] font-semibold text-zinc-800 dark:text-zinc-200">
          Input Source
        </label>
        <textarea ref={promptRef}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Write something here... (e.g. Announce our new scheduling workflow or share 3 creator growth tips)"
          className="w-full resize-none rounded-xl border border-[#e5e7eb] bg-white p-3 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 transition-all outline-none focus:border-[#3451e5] focus:ring-3 focus:ring-[#3451e5]/10 dark:border-[#2e2e2e] dark:bg-[#141414] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              handleGenerate();
            }
          }}
        />
      </div>

      {/* Tone Selector */}
      <div className="space-y-1.5">
        <label className="block text-[12px] font-semibold text-zinc-800 dark:text-zinc-200">
          Tone of Voice
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {TONES.map((tone) => {
            const active = selectedTone === tone;
            return (
              <button
                key={tone}
                type="button"
                onClick={() => setSelectedTone(tone)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? "border-[#c7d5ff] bg-[#eef3ff] font-semibold text-[#3451e5] shadow-2xs dark:border-blue-500/40 dark:bg-blue-500/20 dark:text-blue-300"
                    : "border-[#e5e7eb] bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300 dark:hover:bg-[#262525]"
                }`}
              >
                {tone}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right-aligned Generate CTA */}
      <div className="flex items-center justify-between pt-1">
        <span className="hidden sm:inline text-[10.5px] text-zinc-500">
          Press{" "}
          <kbd className="rounded border border-[#e5e7eb] bg-[#f5f6f7] px-1.5 py-0.5 font-mono text-[9.5px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Ctrl+Enter
          </kbd>{" "}
          to generate
        </span>

        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="liquid-glass-btn-primary ml-auto flex cursor-pointer items-center gap-1.5 rounded-[9px] px-4 py-2 text-xs font-medium disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <FaMagic className="size-3" />
              <span>Generate</span>
            </>
          )}
        </button>
      </div>

      {/* Generated Draft Output Preview */}
      {generatedResult && (
        <div className="space-y-3 rounded-xl border border-[#e5e7eb] bg-[#f8f9fb] p-3.5 dark:border-[#2c2c2c] dark:bg-[#141414]">
          <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-2 dark:border-[#262626]">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3451e5] dark:text-blue-400">
              <FaMagic className="size-3" />
              Generated Draft
            </span>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              title="Regenerate"
            >
              <FaSync className={`size-2.5 ${loading ? "animate-spin text-[#3451e5]" : ""}`} />
              <span>Retry</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {generatedResult.title && (
              <div>
                <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Title
                </span>
                <p className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-white">
                  {generatedResult.title}
                </p>
              </div>
            )}

            <div>
              <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                Caption
              </span>
              <p className="mt-0.5 max-h-36 overflow-y-auto pr-1 text-xs leading-relaxed whitespace-pre-line text-zinc-700 dark:text-zinc-200">
                {generatedResult.description}
              </p>
            </div>

            {generatedResult.tags && (
              <div>
                <span className="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Tags
                </span>
                <p className="mt-0.5 font-mono text-[11px] text-[#3451e5] dark:text-blue-400">
                  {generatedResult.tags}
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handlePrefill}
              className="liquid-glass-btn-primary flex cursor-pointer items-center gap-1.5 rounded-[9px] px-4 py-1.5 text-xs font-medium"
            >
              <FaCheck className="size-2.5" />
              <span>Use in Composer</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
