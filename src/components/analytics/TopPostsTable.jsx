"use client";

import React, { useState } from "react";
import { FaYoutube, FaInstagram, FaFacebook, FaLinkedin } from "react-icons/fa";
import { FaXTwitter, FaThreads } from "react-icons/fa6";
import { SiTiktok } from "react-icons/si";
import {
  FiSearch,
  FiArrowUp,
  FiArrowDown,
  FiExternalLink,
  FiRepeat,
  FiThumbsUp,
  FiMessageCircle,
} from "react-icons/fi";

const PLATFORM_ICONS = {
  youtube: { Icon: FaYoutube, color: "text-red-500", label: "YouTube" },
  tiktok: { Icon: SiTiktok, color: "text-zinc-900 dark:text-zinc-100", label: "TikTok" },
  instagram: { Icon: FaInstagram, color: "text-pink-500", label: "Instagram" },
  x_twitter: { Icon: FaXTwitter, color: "text-zinc-900 dark:text-zinc-100", label: "X" },
  facebook: { Icon: FaFacebook, color: "text-blue-600", label: "Facebook" },
  linkedin: { Icon: FaLinkedin, color: "text-blue-600", label: "LinkedIn" },
  threads: { Icon: FaThreads, color: "text-zinc-800 dark:text-zinc-200", label: "Threads" },
};

export default function TopPostsTable({ posts = [], onRepurpose = null }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState("impressions");
  const [sortAsc, setSortAsc] = useState(false);

  const filteredPosts = posts.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      (p.title || "").toLowerCase().includes(term) ||
      (p.description || "").toLowerCase().includes(term) ||
      (p.platform || "").toLowerCase().includes(term)
    );
  });

  const sortedPosts = [...filteredPosts].sort((a, b) => {
    let aVal = a[sortField] ?? 0;
    let bVal = b[sortField] ?? 0;
    if (typeof aVal === "string") aVal = aVal.toLowerCase();
    if (typeof bVal === "string") bVal = bVal.toLowerCase();
    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });

  const handleSortToggle = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="liquid-glass-card space-y-4 rounded-2xl p-5">
      {/* Table Header & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-white">
            Published Posts
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            A breakdown of your latest post impressions and engagement.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <FiSearch className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search posts..."
            className="h-9 w-full rounded-[9px] border border-[#e7e9ec] bg-white pr-3 pl-8 text-xs text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-[#3451e5] focus:ring-2 focus:ring-[#3451e5]/10 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-y border-[#eceef0] text-[11px] font-medium text-zinc-500 select-none dark:border-[#282828] dark:text-zinc-400">
              <th className="px-3 py-2.5">Post</th>
              <th className="px-3 py-2.5">Channel</th>
              <th
                className="cursor-pointer px-3 py-2.5 hover:text-zinc-900 dark:hover:text-white"
                onClick={() => handleSortToggle("impressions")}
              >
                <span className="inline-flex items-center gap-1">
                  Impressions
                  {sortField === "impressions" &&
                    (sortAsc ? <FiArrowUp className="size-3" /> : <FiArrowDown className="size-3" />)}
                </span>
              </th>
              <th
                className="cursor-pointer px-3 py-2.5 hover:text-zinc-900 dark:hover:text-white"
                onClick={() => handleSortToggle("engagementRate")}
              >
                <span className="inline-flex items-center gap-1">
                  Engagement
                  {sortField === "engagementRate" &&
                    (sortAsc ? <FiArrowUp className="size-3" /> : <FiArrowDown className="size-3" />)}
                </span>
              </th>
              <th
                className="cursor-pointer px-3 py-2.5 hover:text-zinc-900 dark:hover:text-white"
                onClick={() => handleSortToggle("likes")}
              >
                <span className="inline-flex items-center gap-1">
                  Interactions
                  {sortField === "likes" &&
                    (sortAsc ? <FiArrowUp className="size-3" /> : <FiArrowDown className="size-3" />)}
                </span>
              </th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#eceef0] dark:divide-[#262626]">
            {sortedPosts.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center space-y-1.5">
                    <div className="flex size-9 items-center justify-center rounded-full bg-[#f5f6f7] text-zinc-400 dark:bg-zinc-800">
                      <FiSearch className="size-4" />
                    </div>
                    <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      No posts found for this period
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Scheduled and published posts will appear here with impressions and engagement.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              sortedPosts.map((post, idx) => {
                const platKey = (post.platform || "youtube").toLowerCase();
                const platInfo = PLATFORM_ICONS[platKey] || PLATFORM_ICONS.youtube;
                const Icon = platInfo.Icon;

                return (
                  <tr
                    key={post.id || idx}
                    className="transition-colors hover:bg-[#fafbfc] dark:hover:bg-[#202020]"
                  >
                    <td className="min-w-[260px] max-w-sm px-3 py-3">
                      <div className="rounded-lg border border-[#e3eaff] bg-[#f4f7ff] px-3 py-2 dark:border-blue-500/20 dark:bg-blue-950/20">
                        <p className="truncate font-semibold text-zinc-900 dark:text-white">
                          {post.title || post.description || "Untitled Post"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {post.title && post.description}
                        </p>
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        <Icon className={`size-3.5 ${platInfo.color}`} />
                        <span>{platInfo.label}</span>
                      </span>
                    </td>

                    <td className="px-3 py-3 font-mono font-medium whitespace-nowrap text-zinc-900 tabular-nums dark:text-white">
                      {(post.impressions || 0).toLocaleString()}
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {post.engagementRate || 0}%
                      </span>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1" title="Likes">
                          <FiThumbsUp className="size-3 text-zinc-400" />
                          {(post.likes || 0).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1" title="Comments">
                          <FiMessageCircle className="size-3 text-zinc-400" />
                          {(post.comments || 0).toLocaleString()}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (onRepurpose) {
                              onRepurpose(post);
                            } else {
                              window.location.href = `/?repurpose=${encodeURIComponent(
                                post.id || ""
                              )}&title=${encodeURIComponent(post.title || "")}&desc=${encodeURIComponent(
                                post.description || ""
                              )}`;
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#c7d5ff] bg-[#eef3ff] px-2.5 py-1 text-[11px] font-medium text-[#3451e5] transition-colors hover:bg-[#3451e5] hover:text-white dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300"
                          title="Repurpose this post with AI"
                        >
                          <FiRepeat className="size-3" />
                          <span>Repurpose</span>
                        </button>

                        <a
                          href={
                            post.publishedUrl ||
                            `https://${platKey === "x_twitter" ? "x" : platKey}.com`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex size-7 items-center justify-center rounded-lg border border-[#e7e9ec] bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-[#333333] dark:bg-[#222222] dark:text-zinc-400 dark:hover:text-white"
                          title="View on platform"
                          aria-label="View on platform"
                        >
                          <FiExternalLink className="size-3" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
