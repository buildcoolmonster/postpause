"use client";

import React, { useState } from "react";
import { FaYoutube, FaInstagram, FaFacebook, FaLinkedin } from "react-icons/fa";
import { FaXTwitter, FaThreads } from "react-icons/fa6";
import { SiTiktok } from "react-icons/si";
import { FiLayers } from "react-icons/fi";

const PLATFORM_FILTERS = [
  { key: "all", name: "All Networks", Icon: FiLayers, color: "text-[#3451e5]" },
  { key: "youtube", name: "YouTube", Icon: FaYoutube, color: "text-red-500" },
  { key: "tiktok", name: "TikTok", Icon: SiTiktok, color: "text-zinc-900 dark:text-zinc-100" },
  { key: "instagram", name: "Instagram", Icon: FaInstagram, color: "text-pink-500" },
  { key: "x_twitter", name: "X", Icon: FaXTwitter, color: "text-zinc-900 dark:text-zinc-100" },
  { key: "linkedin", name: "LinkedIn", Icon: FaLinkedin, color: "text-blue-600" },
  { key: "facebook", name: "Facebook", Icon: FaFacebook, color: "text-blue-600" },
  { key: "threads", name: "Threads", Icon: FaThreads, color: "text-zinc-800 dark:text-zinc-200" },
];

export default function GrowthChart({ series = [], loading = false }) {
  const [metricMode, setMetricMode] = useState("reach"); // "reach" | "engagement" | "interactions"
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const dataPoints = Array.isArray(series) ? series : [];

  const getPointValue = (item) => {
    if (!item) return 0;
    if (metricMode === "engagement") return Number(item.engagementRate || 0);
    if (metricMode === "interactions") return Number(item.interactions || 0);
    if (selectedPlatform === "all") return Number(item.impressions || 0);
    return Number(item[selectedPlatform] || 0);
  };

  const values = dataPoints.map(getPointValue);
  const allZero = values.length === 0 || values.every((v) => v === 0);
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 0;
  const paddingVal = allZero ? 10 : (maxVal - minVal) * 0.15 || maxVal * 0.1 || 1;
  const effectiveMin = 0;
  const effectiveMax = allZero
    ? metricMode === "engagement"
      ? 10
      : 100
    : Math.ceil(maxVal + paddingVal);
  const valRange = effectiveMax - effectiveMin || 1;

  const width = 800;
  const height = 250;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const coords = dataPoints.map((item, idx) => {
    const val = getPointValue(item);
    const divisor = Math.max(dataPoints.length - 1, 1);
    const x = padLeft + (idx / divisor) * plotWidth;
    const y = padTop + plotHeight - ((val - effectiveMin) / valRange) * plotHeight;
    return { x, y, val, item };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotHeight} L ${coords[0].x} ${padTop + plotHeight} Z`
      : "";

  const yLevels = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const val = effectiveMin + ratio * valRange;
    const y = padTop + plotHeight - ratio * plotHeight;
    const label =
      metricMode === "engagement"
        ? `${val.toFixed(1)}%`
        : val >= 1000
        ? `${(val / 1000).toFixed(1)}K`
        : Math.round(val);
    return { y, label };
  });

  const activePoint = hoveredIndex !== null ? coords[hoveredIndex] : null;

  return (
    <div className="liquid-glass-card space-y-4 rounded-2xl p-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-white">
            Audience Growth &amp; Performance
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Track how your audience expands across platforms.
          </p>
        </div>

        {/* Segmented Metric Toggle */}
        <div className="liquid-glass-pill flex max-w-full items-center self-start overflow-x-auto rounded-[10px] p-0.5 md:self-auto">
          {[
            { key: "reach", label: "Reach & Views" },
            { key: "engagement", label: "Engagement Rate" },
            { key: "interactions", label: "Interactions" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMetricMode(tab.key)}
              className={`h-8 shrink-0 cursor-pointer rounded-[7px] px-2.5 text-xs font-medium transition-all ${
                metricMode === tab.key
                  ? "bg-white text-zinc-900 shadow-2xs dark:bg-[#333333] dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {PLATFORM_FILTERS.map((plat) => {
          const Icon = plat.Icon;
          const isSelected = selectedPlatform === plat.key;
          return (
            <button
              key={plat.key}
              type="button"
              onClick={() => setSelectedPlatform(plat.key)}
              className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                isSelected
                  ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/20 dark:text-blue-300"
                  : "border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300"
              }`}
            >
              <Icon className={`size-3 ${isSelected ? "" : plat.color}`} />
              <span>{plat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Chart Canvas (Horizontally scrollable on narrow screens) */}
      <div className="relative overflow-x-auto select-none">
        <div className="relative min-w-[560px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full overflow-visible"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              <linearGradient id="cobaltAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3451e5" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#3451e5" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {yLevels.map((lvl, i) => (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={lvl.y}
                  x2={width - padRight}
                  y2={lvl.y}
                  stroke="currentColor"
                  className="text-[#eceef0] dark:text-zinc-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={lvl.y + 3.5}
                  textAnchor="end"
                  className="fill-zinc-400 font-mono text-[10px]"
                >
                  {lvl.label}
                </text>
              </g>
            ))}

            {areaPath && <path d={areaPath} fill="url(#cobaltAreaGradient)" />}

            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#3451e5"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {activePoint && (
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotHeight}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="3 3"
                className="pointer-events-none"
              />
            )}

            {coords.map((pt, idx) => {
              const isHovered = hoveredIndex === idx;
              const colW = plotWidth / Math.max(coords.length, 1);
              return (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 2.5}
                    className={
                      isHovered
                        ? "fill-white stroke-[#3451e5] stroke-[2.5]"
                        : "fill-[#3451e5]"
                    }
                  />
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    className={`text-[10px] font-medium ${
                      isHovered
                        ? "fill-[#3451e5] font-semibold"
                        : "fill-zinc-400"
                    }`}
                  >
                    {pt.item.date}
                  </text>
                  <rect
                    x={pt.x - colW / 2}
                    y={padTop}
                    width={colW}
                    height={plotHeight}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                  />
                </g>
              );
            })}
          </svg>

          {/* Floating Tooltip Card */}
          {activePoint && (
            <div
              className="liquid-glass-modal pointer-events-none absolute z-30 min-w-[160px] space-y-1.5 rounded-xl p-3 text-xs"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: "12%",
                transform:
                  activePoint.x > width * 0.65
                    ? "translateX(-106%)"
                    : "translateX(8%)",
              }}
            >
              <p className="border-b border-[#eceef0] pb-1 font-semibold text-zinc-900 dark:border-zinc-700 dark:text-white">
                {activePoint.item.fullDate || activePoint.item.date}
              </p>
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <span className="size-2 rounded-full bg-[#3451e5]" />
                    {metricMode === "engagement"
                      ? "Eng. Rate"
                      : metricMode === "interactions"
                      ? "Interactions"
                      : "Reach"}
                  </span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                    {metricMode === "engagement"
                      ? `${activePoint.val.toFixed(2)}%`
                      : activePoint.val.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500">Posts</span>
                  <span className="font-mono font-medium text-zinc-700 dark:text-zinc-300">
                    {activePoint.item.postsCount || 0}
                  </span>
                </div>
              </div>
            </div>
          )}

          {allZero && !loading && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-[#1a1919]/50">
              <div className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-3 text-center shadow-sm dark:border-[#333333] dark:bg-[#222222]">
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                  No activity recorded for this period
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Published posts will plot live reach and engagement here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
