"use client";

import React from "react";
import { FiArrowUpRight, FiArrowDownRight, FiMoreVertical } from "react-icons/fi";

function Sparkline({ points, color = "#3451e5" }) {
  if (!points || points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const width = 76;
  const height = 26;

  if (points.every((p) => p === 0)) {
    return (
      <div className="flex h-6 w-16 shrink-0 items-end pb-1 opacity-30">
        <div className="w-full border-b border-dashed border-zinc-400" />
      </div>
    );
  }

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  });

  return (
    <div className="h-6 w-16 shrink-0 overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="size-full overflow-visible">
        <path
          d={`M ${coords.join(" L ")}`}
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function MetricsSummaryCards({
  kpis,
  loading = false,
  onViewInsights,
}) {
  const cards = [
    {
      id: "reach",
      title: "Impressions",
      value: kpis?.totalReach?.formatted ?? "0",
      change: kpis?.totalReach?.change ?? "0%",
      isPositive: kpis?.totalReach?.isPositive ?? true,
      sparkColor: "#3451e5",
      sparkPoints: kpis?.totalReach?.sparkPoints || [],
    },
    {
      id: "engagement",
      title: "Engagement Rate",
      value: kpis?.avgEngagementRate?.formatted ?? "0%",
      change: kpis?.avgEngagementRate?.change ?? "0%",
      isPositive: kpis?.avgEngagementRate?.isPositive ?? true,
      sparkColor: "#10b981",
      sparkPoints: kpis?.avgEngagementRate?.sparkPoints || [],
    },
    {
      id: "audience",
      title: "Connected Audience",
      value: kpis?.totalFollowers?.formatted ?? "0 Channels",
      change: kpis?.totalFollowers?.change ?? "0%",
      isPositive: kpis?.totalFollowers?.isPositive ?? true,
      sparkColor: "#4f6df9",
      sparkPoints: kpis?.totalFollowers?.sparkPoints || [],
    },
    {
      id: "published",
      title: "Published Posts",
      value: kpis?.publishedPosts?.formatted ?? "0",
      change: kpis?.publishedPosts?.change ?? "0%",
      isPositive: kpis?.publishedPosts?.isPositive ?? true,
      sparkColor: "#3451e5",
      sparkPoints: kpis?.publishedPosts?.sparkPoints || [],
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.id}
          className="liquid-glass-card flex flex-col justify-between rounded-2xl p-4 transition-all hover:border-[#b7cbff]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
              {card.title}
            </span>
            <FiMoreVertical className="size-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
          </div>

          <div className="my-2.5 flex items-end justify-between gap-3">
            {loading ? (
              <div className="h-8 w-24 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800" />
            ) : (
              <span className="text-[26px] leading-none font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                {card.value}
              </span>
            )}
            <Sparkline points={card.sparkPoints} color={card.sparkColor} />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span
              className={`inline-flex items-center gap-0.5 text-[11.5px] font-medium ${
                card.isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {card.isPositive ? (
                <FiArrowUpRight className="size-3.5" />
              ) : (
                <FiArrowDownRight className="size-3.5" />
              )}
              <span>{card.change}</span>
            </span>

            {onViewInsights && (
              <button
                type="button"
                onClick={onViewInsights}
                className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:border-[#c7d5ff] hover:bg-[#eef3ff] hover:text-[#3451e5] dark:border-[#333333] dark:bg-[#222222] dark:text-zinc-300 dark:hover:border-blue-500/40 dark:hover:text-blue-300"
              >
                View Insights
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
