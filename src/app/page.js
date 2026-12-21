"use client";

import toast from "react-hot-toast";
import { APP_NAME } from "@/lib/brand";
import { useSession, signIn } from "@/lib/session-client";
import { useEffect, useState } from "react";
import {
  FaClock,
  FaExclamationTriangle,
  FaCalendarAlt,
  FaShareAlt,
  FaRocket,
  FaUserCircle,
  FaBolt,
} from "react-icons/fa";
import { FiTrash2, FiEdit2, FiExternalLink, FiX } from "react-icons/fi";
import ContentCalendar from "@/components/calendar/ContentCalendar";
import PostComposerModal from "@/components/composer/PostComposerModal";

const PLATFORM_PILL_STYLES = {
  youtube: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30",
  instagram: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-500/15 dark:text-pink-400 dark:border-pink-500/30",
  tiktok: "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-500/30",
  linkedin: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
  facebook: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
  threads: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/30",
  pinterest: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30",
  x_twitter: "bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-500/15 dark:text-zinc-200 dark:border-zinc-500/30",
};

async function fetchPosts(signal) {
  const res = await fetch("/api/posts", { signal });
  if (!res.ok) throw new Error("Posts unavailable");
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("Invalid posts response");
  return data;
}

function reportLoadError() {
  toast.error("Unable to load posts. Please reload the calendar.", { id: "load-posts" });
}

export default function WorkspaceDashboard() {
  const { status } = useSession();
  const [posts, setPosts] = useState([]);
  const [connectedAccounts, setConnectedAccounts] = useState([]);

  // Composer Modal State
  const [composerOpen, setComposerOpen] = useState(false);
  const [openWithAi, setOpenWithAi] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [editingPost, setEditingPost] = useState(null);

  // Post Detail Modal State
  const [viewingPost, setViewingPost] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    const controller = new AbortController();
    fetchPosts(controller.signal)
      .then(data => { if (active) setPosts(data); })
      .catch(() => { if (active) reportLoadError(); });
    fetch("/api/social/accounts")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setConnectedAccounts(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.warn("Error fetching accounts:", err));
    return () => {
      controller.abort();
      active = false;
    };
  }, [status]);

  // Global listener for Header actions & query params
  useEffect(() => {
    const handleOpenComposer = (e) => {
      setSelectedDate(null);
      setEditingPost(null);
      setOpenWithAi(!!e.detail?.withAi);
      setComposerOpen(true);
    };
    window.addEventListener("open-composer", handleOpenComposer);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("compose") === "true" || params.get("ai") === "true") {
        const remaining = new URLSearchParams(params);
        remaining.delete("compose");
        remaining.delete("ai");
        window.history.replaceState(null, "", remaining.size ? "/?" + remaining : "/");
      }
      if (params.get("compose") === "true") {
        queueMicrotask(() => setComposerOpen(true));
      } else if (params.get("ai") === "true") {
        queueMicrotask(() => {
          setOpenWithAi(true);
          setComposerOpen(true);
        });
      }
    }

    return () => window.removeEventListener("open-composer", handleOpenComposer);
  }, []);

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setEditingPost(null);
    setOpenWithAi(false);
    setComposerOpen(true);
  };

  const handlePostClick = (post) => {
    setViewingPost(post);
  };

  const handleNewPost = () => {
    setSelectedDate(null);
    setEditingPost(null);
    setOpenWithAi(false);
    setComposerOpen(true);
  };

  const handleWriteWithAi = () => {
    setSelectedDate(null);
    setEditingPost(null);
    setOpenWithAi(true);
    setComposerOpen(true);
  };

  const handleEditPost = (post) => {
    setViewingPost(null);
    setEditingPost(post);
    setOpenWithAi(false);
    setComposerOpen(true);
  };

  const handleDeletePost = async (postId) => {
    if (!confirm("Are you sure you want to delete this scheduled post?")) return;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setViewingPost(null);
      }
    } catch (err) {
      console.error("Failed to delete post:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublishNow = async (postId) => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish_now" }),
      });
      if (res.ok) {
        const updated = await res.json();
        setViewingPost(updated);
        fetchPosts().then(setPosts).catch(reportLoadError);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to publish post.");
      }
    } catch (err) {
      console.error(err);
      alert("Error publishing post");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReschedulePost = async (postId, newScheduledAt) => {
    const prevPosts = [...posts];
    const postToUpdate = posts.find((p) => p.id === postId);
    if (!postToUpdate) return;

    const newIsoDate =
      newScheduledAt instanceof Date
        ? newScheduledAt.toISOString()
        : newScheduledAt;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, scheduledAt: newIsoDate, status: "scheduled", error: null }
          : p
      )
    );

    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: newIsoDate }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Server failed to reschedule post");
      }
    } catch (err) {
      console.error("Reschedule failed:", err);
      setPosts(prevPosts);
      throw err;
    }
  };

  const handlePostSaved = (savedPost) => {
    const saved = savedPost.posts || [savedPost];
    setPosts(prev => [...saved, ...prev.filter(post => !saved.some(item => item.id === post.id))]);
  };

  // Unauthenticated Welcome View
  if (status === "unauthenticated") {
    return (
      <div className="flex min-h-[85vh] flex-col items-center justify-center bg-white px-4 py-16 text-zinc-900 transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-100">
        <div className="max-w-2xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#dce4ff] bg-[#eef3ff] px-3 py-1 text-xs font-medium text-[#3451e5] dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400">
            <FaRocket className="text-[11px]" />
            <span>{APP_NAME} Social Scheduling Studio</span>
          </div>

          <h1 className="text-3xl leading-tight font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-100">
            Schedule, preview &amp; publish across all your channels
          </h1>

          <p className="mx-auto max-w-lg text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-400">
            Manage YouTube, TikTok, Instagram, X (Twitter), and LinkedIn from a clean interactive content calendar with real-time feed previews.
          </p>

          <div className="flex items-center justify-center pt-2">
            <button
              type="button"
              onClick={() => signIn()}
              className="flex cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#4f6df9] to-[#3451e5] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#3451e5]/25 transition hover:from-[#5c78fb] hover:to-[#3c5bf0]"
            >
              <FaUserCircle className="text-xs" />
              <span>Continue</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-10 text-left sm:grid-cols-3">
            <div className="space-y-1.5 rounded-xl border border-[#eceef0] bg-white p-4 shadow-2xs dark:border-zinc-800/80 dark:bg-zinc-900/40">
              <div className="flex size-8 items-center justify-center rounded-lg bg-[#eef3ff] text-xs text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-400">
                <FaCalendarAlt />
              </div>
              <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                Content Calendar
              </h4>
              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Week, month, year &amp; list views with drag-and-drop scheduling.
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-[#eceef0] bg-white p-4 shadow-2xs dark:border-zinc-800/80 dark:bg-zinc-900/40">
              <div className="flex size-8 items-center justify-center rounded-lg bg-[#eef3ff] text-xs text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-400">
                <FaShareAlt />
              </div>
              <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                Live Feed Mockups
              </h4>
              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Real-time previews for YouTube, TikTok, Instagram, X, and LinkedIn.
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-[#eceef0] bg-white p-4 shadow-2xs dark:border-zinc-800/80 dark:bg-zinc-900/40">
              <div className="flex size-8 items-center justify-center rounded-lg bg-[#eef3ff] text-xs text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-400">
                <FaRocket />
              </div>
              <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                Automated Publishing
              </h4>
              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Scheduled queues publish seamlessly to your connected accounts.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const platformBadgeClass =
    PLATFORM_PILL_STYLES[viewingPost?.platform] ||
    "bg-[#eef3ff] text-[#3451e5] border-[#dce4ff] dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30";

  return (
    <div className="flex h-full flex-col">
      {/* Full-Bleed Content Calendar */}
      <ContentCalendar
        posts={posts}
        connectedAccounts={connectedAccounts}
        onDateClick={handleDateClick}
        onPostClick={handlePostClick}
        onNewPostClick={handleNewPost}
        onWriteWithAi={handleWriteWithAi}
        onDuplicatePost={post => handleEditPost({ ...post, id: undefined, status: "draft" })}
        onDeletePost={handleDeletePost}
        onPublishNow={handlePublishNow}
        onReschedulePost={handleReschedulePost}
      />

      {/* Post Details / Quick Actions Modal */}
      {viewingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
          onClick={() => setViewingPost(null)}
        >
          <div
            className="liquid-glass-modal glass-enter max-h-[90dvh] overflow-y-auto wrap-anywhere w-full max-w-md space-y-4 rounded-2xl p-5 text-zinc-900 transition-colors dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#eceef0] pb-3 dark:border-[#252525]">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-[11px] font-medium capitalize ${platformBadgeClass}`}
                >
                  {viewingPost.platform === "x_twitter" ? "X (Twitter)" : viewingPost.platform}
                </span>
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                    viewingPost.status === "completed"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : viewingPost.status === "draft"
                      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400"
                      : "border-[#dce4ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400"
                  }`}
                >
                  {viewingPost.status === "completed" ? "Published" : viewingPost.status}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingPost(null)}
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                aria-label="Close post details"
              >
                <FiX className="size-4" />
              </button>
            </div>

            {/* Media & Title */}
            {viewingPost.mediaUrl && (
              <div className="aspect-video overflow-hidden rounded-xl border border-[#e5e7eb] bg-zinc-100 dark:border-zinc-800 dark:bg-black">
                <img
                  src={viewingPost.mediaUrl}
                  alt="Post thumbnail"
                  className="size-full object-cover"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <h3 className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {viewingPost.title}
              </h3>
              <p className="text-xs leading-relaxed whitespace-pre-line text-zinc-600 dark:text-zinc-400">
                {viewingPost.description}
              </p>
              {viewingPost.tags && (
                <p className="font-mono text-xs text-[#3451e5] dark:text-blue-400">
                  {viewingPost.tags
                    .split(",")
                    .map((t) => `#${t.trim().replace(/^#/, "")}`)
                    .join(" ")}
                </p>
              )}
            </div>

            {/* Scheduled Date Info */}
            <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-[#f8f9fb] px-3 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
              <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <FaClock className="text-xs text-zinc-400" />
                {viewingPost.status === "draft" ? "Draft date" : viewingPost.platform === "calendar" ? "Calendar only" : "Scheduled for"}
              </span>
              <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                {viewingPost.scheduledAt
                  ? new Date(viewingPost.scheduledAt).toLocaleString()
                  : "Immediate"}
              </span>
            </div>

            {/* Error Banner if any */}
            {viewingPost.error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
                <FaExclamationTriangle className="mt-0.5 shrink-0 text-xs text-red-500" />
                <span className="leading-normal">{viewingPost.error}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 items-center justify-between border-t border-[#eceef0] pt-3 dark:border-[#252525]">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleDeletePost(viewingPost.id)}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
              >
                <FiTrash2 className="size-3.5" />
                <span>Delete</span>
              </button>

              <div className="flex items-center gap-2">
                {viewingPost.publishedUrl && (
                  <a
                    href={viewingPost.publishedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <FiExternalLink className="size-3.5" />
                    <span>View Live</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleEditPost(viewingPost)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <FiEdit2 className="size-3.5" />
                  <span>Edit</span>
                </button>
                {viewingPost.platform !== "calendar" && viewingPost.status !== "completed" && viewingPost.status !== "processing" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handlePublishNow(viewingPost.id)}
                    className="liquid-glass-btn-primary flex cursor-pointer items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-xs font-medium disabled:opacity-50"
                  >
                    <FaBolt className="text-[10px]" />
                    <span>{actionLoading ? "Publishing..." : "Publish Now"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post Composer & Multi-Channel Modal */}
      <PostComposerModal
        isOpen={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setSelectedDate(null);
          setEditingPost(null);
          setOpenWithAi(false);
        }}
        initialDate={selectedDate}
        initialPost={editingPost}
        onPostSaved={handlePostSaved}
        initialOpenAiWriter={openWithAi}
      />
    </div>
  );
}
