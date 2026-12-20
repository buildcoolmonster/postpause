"use client";

import React, { useState, useEffect, useCallback } from "react";
import MetricsSummaryCards from "@/components/analytics/MetricsSummaryCards";
import GrowthChart from "@/components/analytics/GrowthChart";
import TopPostsTable from "@/components/analytics/TopPostsTable";
import CustomSelect from "@/components/ui/CustomSelect";
import PostComposerModal from "@/components/composer/PostComposerModal";
import { FiDownload, FiPlus, FiRefreshCw, FiCalendar } from "react-icons/fi";
import { toast } from "react-hot-toast";

const DATE_RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "365d", label: "Past 12 Months" },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState("30d");
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "posts"
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerInitialPost, setComposerInitialPost] = useState(null);
  const [composerWithAi, setComposerWithAi] = useState(false);

  const loadAnalytics = useCallback(async (selectedRange) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?range=${selectedRange}`);
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      } else {
        toast.error("Failed to load analytics data");
      }
    } catch (err) {
      console.error("Error fetching analytics:", err);
      toast.error("Error connecting to analytics service");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/analytics?range=${range}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load analytics data");
        return res.json();
      })
      .then((data) => {
        if (active) setAnalyticsData(data);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Error connecting to analytics service");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const handleRangeChange = (nextRange) => {
    if (range === nextRange) return;
    setLoading(true);
    setRange(nextRange);
  };

  const handleExport = () => {
    if (!analyticsData) return;
    const blob = new Blob([JSON.stringify(analyticsData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-report-${range}-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Analytics report exported!");
  };

  const handleRepurposePost = (post) => {
    setComposerInitialPost({
      title: post.title,
      description: post.description,
      platform: post.platform,
      mediaUrl: post.mediaUrl,
    });
    setComposerWithAi(true);
    setComposerOpen(true);
  };

  const activeRangeLabel =
    DATE_RANGE_OPTIONS.find((opt) => opt.value === range)?.label || "Last 30 Days";

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-5 sm:p-6">
      {/* Header & Postly-style Segmented Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[#eceef0] pb-4 md:flex-row md:items-center md:justify-between dark:border-[#252525]">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight text-zinc-900 dark:text-white">
            {activeTab === "overview" ? "Profile Performance" : "Post Performance"}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Activity overview for {activeRangeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Overview / Posts Switcher */}
          <div className="liquid-glass-pill flex items-center rounded-[10px] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`h-7 cursor-pointer rounded-[7px] px-3 text-xs font-medium transition-all ${
                activeTab === "overview"
                  ? "bg-white text-zinc-900 shadow-2xs dark:bg-[#333333] dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("posts")}
              className={`h-7 cursor-pointer rounded-[7px] px-3 text-xs font-medium transition-all ${
                activeTab === "posts"
                  ? "bg-white text-zinc-900 shadow-2xs dark:bg-[#333333] dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              Posts
            </button>
          </div>

          {/* Date Range Select */}
          <div className="w-40 shrink-0">
            <CustomSelect
              value={range}
              onChange={handleRangeChange}
              options={DATE_RANGE_OPTIONS}
              icon={FiCalendar}
              size="sm"
              buttonClassName="h-9 rounded-[9px]"
            />
          </div>

          {/* Refresh */}
          <button
            type="button"
            onClick={() => loadAnalytics(range)}
            disabled={loading}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-[#e7e9ec] bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300 dark:hover:bg-[#2a2a2a]"
            title="Refresh Analytics"
            aria-label="Refresh analytics"
          >
            <FiRefreshCw className={`size-3.5 ${loading ? "animate-spin text-[#3451e5]" : ""}`} />
          </button>

          {/* Export */}
          <button
            type="button"
            onClick={handleExport}
            className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[9px] border border-[#e7e9ec] bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200 dark:hover:bg-[#2a2a2a]"
          >
            <FiDownload className="size-3.5" />
            <span>Export</span>
          </button>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => {
              setComposerInitialPost(null);
              setComposerWithAi(false);
              setComposerOpen(true);
            }}
            className="liquid-glass-btn-primary flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 text-xs font-medium"
          >
            <FiPlus className="size-3.5" />
            <span>Schedule Post</span>
          </button>
        </div>
      </div>

      {/* Overview KPI Cards */}
      {analyticsData?.missingMetrics && (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Some posts lack performance data. Totals include only metrics returned at publication.
          A zero may mean the platform did not report that metric.
        </p>
      )}
      <MetricsSummaryCards
        kpis={analyticsData?.kpis}
        loading={loading}
        onViewInsights={() => setActiveTab("posts")}
      />

      {/* Interactive Growth Chart (shown in Overview) */}
      {activeTab === "overview" && (
        <GrowthChart series={analyticsData?.growthSeries} loading={loading} />
      )}

      {/* Published Post Performance Leaderboard */}
      <TopPostsTable
        posts={analyticsData?.topPosts}
        onRepurpose={handleRepurposePost}
        loading={loading}
      />

      {/* Composer Modal for Repurposing / Scheduling */}
      <PostComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        initialPost={composerInitialPost}
        defaultScheduled
        initialOpenAiWriter={composerWithAi}
        onPostSaved={() => {
          loadAnalytics(range);
        }}
      />
    </div>
  );
}
