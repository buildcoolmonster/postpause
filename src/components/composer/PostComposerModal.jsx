"use client";

import { useSession } from "@/lib/session-client";
import { APP_NAME } from "@/lib/brand";
import { useState, useRef, useEffect } from "react";
import {
  FaYoutube,
  FaInstagram,
  FaFacebook,
  FaLinkedin,
  FaPinterest,
  FaChevronDown,
  FaChevronUp,
  FaCheck,
  FaMagic,
  FaPlus
} from "react-icons/fa";
import { FaXTwitter, FaThreads } from "react-icons/fa6";
import { SiTiktok } from "react-icons/si";
import {
  FiX,
  FiCalendar,
  FiClock,
  FiUploadCloud,
  FiTrash2,
  FiSend,
  FiLink,
  FiCheckCircle,
  FiInfo,
  FiSmile,
  FiAtSign,
  FiHash,
  FiPlus,
  FiExternalLink,
  FiRefreshCw,
  FiTag
} from "react-icons/fi";
import { CALENDAR_ONLY, hasPostText, resolvePostContent } from "@/lib/post-content";
import toast from "react-hot-toast";
import LiveDevicePreview from "./LiveDevicePreview";
import AiPostWriter from "./AiPostWriter";
import CustomSelect from "@/components/ui/CustomSelect";

const TAG_COLOR_PALETTE = [
  "#3451e5", // PostPause Cobalt
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#06b6d4", // Cyan
  "#ec4899", // Pink
  "#4f6df9", // Periwinkle Blue
  "#ef4444", // Red
  "#0f1e47", // Midnight Cobalt
];

const PLATFORMS = [
  { key: "youtube", name: "YouTube", Icon: FaYoutube, color: "text-red-500", limit: 5000 },
  { key: "tiktok", name: "TikTok", Icon: SiTiktok, color: "text-cyan-400", limit: 2200 },
  { key: "instagram", name: "Instagram", Icon: FaInstagram, color: "text-pink-500", limit: 2200 },
  { key: "x_twitter", name: "X (Twitter)", Icon: FaXTwitter, color: "text-sky-400", limit: 280 },
  { key: "facebook", name: "Facebook", Icon: FaFacebook, color: "text-blue-600", limit: 63206 },
  { key: "linkedin", name: "LinkedIn", Icon: FaLinkedin, color: "text-blue-500", limit: 3000 },
  { key: "threads", name: "Threads", Icon: FaThreads, color: "text-purple-400", limit: 500 },
  { key: "pinterest", name: "Pinterest", Icon: FaPinterest, color: "text-rose-500", limit: 500 },
];

const getPlatformKey = (acc) => {
  if (!acc) return "";
  const pName = (acc.platform_name || "").toLowerCase();
  if (pName === "x" || pName === "twitter") return "x_twitter";
  if (pName === "youtube") return "youtube";
  if (pName === "tiktok") return "tiktok";
  if (pName === "instagram") return "instagram";
  if (pName === "facebook") return "facebook";
  if (pName === "linkedin") return "linkedin";
  if (pName === "threads") return "threads";
  if (pName === "pinterest") return "pinterest";
  if (acc.platform === 1) return "youtube";
  if (acc.platform === 2) return "tiktok";
  if (acc.platform === 3) return "instagram";
  if (acc.platform === 4) return "x_twitter";
  if (acc.platform === 5) return "facebook";
  if (acc.platform === 6) return "linkedin";
  if (acc.platform === 7) return "threads";
  if (acc.platform === 8) return "pinterest";
  return pName;
};

const YOUTUBE_CATEGORIES = [
  { label: "People & Blogs", value: "22" },
  { label: "Film & Animation", value: "1" },
  { label: "Autos & Vehicles", value: "2" },
  { label: "Music", value: "10" },
  { label: "Gaming", value: "20" },
  { label: "Comedy", value: "23" },
  { label: "Entertainment", value: "24" },
  { label: "Education", value: "27" },
  { label: "Science & Technology", value: "28" },
];

const YOUTUBE_PRIVACY_OPTIONS = [
  { value: "public", label: "Public" },
  { value: "unlisted", label: "Unlisted" },
  { value: "private", label: "Private" },
];

const INSTAGRAM_PLACEMENT_OPTIONS = [
  { value: "reels", label: "Reels" },
  { value: "feed", label: "Feed Post" },
];

const FACEBOOK_PLACEMENT_OPTIONS = [
  { value: "timeline", label: "Timeline Post" },
  { value: "reels", label: "Facebook Reels" },
];

const X_REPLY_OPTIONS = [
  { value: "everyone", label: "Everyone" },
  { value: "following", label: "Accounts you follow" },
  { value: "mentionedUsers", label: "Only accounts you mention" },
];

const POPULAR_HASHTAGS = ["#trending", "#ai", "#tech", "#innovation", "#growth", "#viral", "#creators"];

export default function PostComposerModal(props) {
  return props.isOpen ? <PostEditor {...props} /> : null;
}

function initialSchedule(initialDate, post) {
  const now = new Date();
  const target = new Date(post?.scheduledAt || initialDate || now);
  if (!post?.scheduledAt && !initialDate) {
    target.setDate(target.getDate() + 1);
    target.setHours(12, 0);
  } else if (!post?.scheduledAt && !target.getHours() && !target.getMinutes()) {
    target.setHours(14, 0);
  }
  if (target <= now) target.setTime(now.getTime() + 3600000);
  // Date and time inputs must both use the user's local time zone.
  return {
    date: [target.getFullYear(), String(target.getMonth() + 1).padStart(2, "0"), String(target.getDate()).padStart(2, "0")].join("-"),
    time: target.toTimeString().slice(0, 5),
  };
}

function PostEditor({ onClose, initialDate, initialPost, defaultScheduled = false, initialOpenAiWriter = false, onPostSaved }) {
  const { data: session } = useSession();
  const editing = Boolean(initialPost?.id);
  const initialChannels = (initialPost?.platforms || [initialPost?.platform])
    .filter(key => PLATFORMS.some(p => p.key === key));
  const [selectedPlatforms, setSelectedPlatforms] = useState(initialChannels);
  const [activePreviewPlatform, setActivePreviewPlatform] = useState(initialChannels[0] || CALENDAR_ONLY);
  const calendarOnly = selectedPlatforms.length === 0;
  const [tool, setTool] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [platformAccountMap, setPlatformAccountMap] = useState(
    editing ? { [initialPost.platform]: initialPost.accountId } : {}
  );
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [description, setDescription] = useState(initialPost?.description ?? "");
  const [tags, setTags] = useState(initialPost?.tags ?? "");
  const [customTag, setCustomTag] = useState(initialPost?.customTag ?? "");
  const [tagColor, setTagColor] = useState(initialPost?.tagColor ?? "");
  const [availableTags, setAvailableTags] = useState([]);
  const [isCreatingCustomTag, setIsCreatingCustomTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#612bd3");
  const [mediaUrl, setMediaUrl] = useState(initialPost?.mediaUrl ?? "");
  const [privacy, setPrivacy] = useState(initialPost?.privacy ?? "public");

  // Phase 2.2: Platform-Specific Caption & Media Overrides
  const [platformOverrides, setPlatformOverrides] = useState({});
  const [activeComposerTab, setActiveComposerTab] = useState("all");

  const hasPlatformOverride = (platKey) => {
    const ov = platformOverrides[platKey];
    if (!ov) return false;
    return (
      (ov.title !== undefined && ov.title !== null && ov.title.trim() !== "") ||
      (ov.description !== undefined && ov.description !== null && ov.description.trim() !== "") ||
      (ov.tags !== undefined && ov.tags !== null && ov.tags.trim() !== "") ||
      (ov.mediaUrl !== undefined && ov.mediaUrl !== null && ov.mediaUrl.trim() !== "")
    );
  };

  const getEffectiveContent = platform =>
    resolvePostContent({ title, description, tags, mediaUrl, platformOverrides }, platform);

  // Fetch available tags
  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setAvailableTags(data);
      })
      .catch(() => {});
  }, []);

  const handleCreateTag = async () => {
    const cleanName = newTagName.trim().replace(/^#+/, "");
    if (!cleanName) return;
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, color: newTagColor }),
      });
      if (res.ok) {
        const created = await res.json();
        setAvailableTags((prev) => {
          const exists = prev.find((t) => t.name.toLowerCase() === created.name.toLowerCase());
          if (exists) return prev.map((t) => (t.id === exists.id ? created : t));
          return [...prev, created];
        });
        setCustomTag(created.name);
        setTagColor(created.color);
        setNewTagName("");
        setIsCreatingCustomTag(false);
      }
    } catch (e) {
      console.error("Failed to create tag:", e);
    }
  };

  const handleDeleteTag = async (e, tagId) => {
    e.stopPropagation();
    try {
      await fetch(`/api/tags/${tagId}`, { method: "DELETE" });
      setAvailableTags((prev) => prev.filter((t) => t.id !== tagId));
      const deleted = availableTags.find((t) => t.id === tagId);
      if (deleted && customTag === deleted.name) {
        setCustomTag("");
        setTagColor("");
      }
    } catch (_) {}
  };

  // Add Channel Modal states
  const [addChannelModalOpen, setAddChannelModalOpen] = useState(false);
  const [connectingPlatform, setConnectingPlatform] = useState(null);
  const [accountNameInput, setAccountNameInput] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState("");

  const togglePlatform = (key) => {
    const next = selectedPlatforms.includes(key)
      ? selectedPlatforms.filter(item => item !== key)
      : editing ? [key] : [...selectedPlatforms, key];
    setSelectedPlatforms(next);
    setActivePreviewPlatform(next.includes(key) ? key : next[0] || CALENDAR_ONLY);
    setActiveComposerTab("all");
  };

  const selectAllPlatforms = () => {
    const keys = connectedPlatforms.map(p => p.key);
    setSelectedPlatforms(keys);
    if (!keys.includes(activePreviewPlatform)) setActivePreviewPlatform(keys[0]);
  };

  const selectSinglePlatform = key => {
    setSelectedPlatforms([key]);
    setActivePreviewPlatform(key);
    setActiveComposerTab("all");
  };

  // YouTube options
  const [categoryId, setCategoryId] = useState(initialPost?.categoryId ?? "22");
  const [madeForKids, setMadeForKids] = useState(initialPost?.madeForKids ?? false);

  // TikTok options
  const [disableComment, setDisableComment] = useState(initialPost?.disableComment ?? false);
  const [disableDuet, setDisableDuet] = useState(initialPost?.disableDuet ?? false);
  const [disableStitch, setDisableStitch] = useState(initialPost?.disableStitch ?? false);

  // Instagram / Facebook / Threads options
  const [placement, setPlacement] = useState("reels");
  const [shareToFeed, setShareToFeed] = useState(true);

  // Pinterest options
  const [destinationLink, setDestinationLink] = useState("");
  const [boardId, setBoardId] = useState("");

  // X (Twitter) options
  const [replySettings, setReplySettings] = useState("everyone");

  // Scheduling
  const [schedule] = useState(() => initialSchedule(initialDate, initialPost));
  const [isScheduled, setIsScheduled] = useState(Boolean(defaultScheduled || initialDate || initialPost?.status === "scheduled"));
  const [scheduledDate, setScheduledDate] = useState(schedule.date);
  const [scheduledTime, setScheduledTime] = useState(schedule.time);

  // UI state
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [aiWriterOpen, setAiWriterOpen] = useState(initialOpenAiWriter);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  const captionRef = useRef(null);
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // Fetch user's real connected accounts from backend
  const fetchAccounts = () => {
    fetch("/api/social/accounts")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setConnectedAccounts(data);
          const accMap = {};
          data.forEach((acc) => {
            const key = getPlatformKey(acc);
            if (!accMap[key]) {
              accMap[key] = acc.id;
            }
          });
          setPlatformAccountMap((prev) => ({ ...accMap, ...prev }));
        }
      })
      .catch((err) => console.error("Failed to fetch accounts in composer:", err));
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const activeAccounts = connectedAccounts.filter(a => getPlatformKey(a) === activePreviewPlatform);
  const account = activeAccounts.find(a => a.id === platformAccountMap[activePreviewPlatform]) || activeAccounts[0];
  const accountId = String(account?.id || initialPost?.accountId || 0);
  const accountName = account?.account_name || initialPost?.accountName || APP_NAME;

  // Connected vs Unconnected platforms
  const connectedPlatformKeys = new Set(connectedAccounts.map(getPlatformKey));
  const connectedPlatforms = PLATFORMS.filter((p) => connectedPlatformKeys.has(p.key));
  const unconnectedPlatforms = PLATFORMS.filter((p) => !connectedPlatformKeys.has(p.key));

  const handleInitiateConnect = (plat) => {
    setConnectingPlatform(plat);
    setAccountNameInput("");
    setConnectError("");
  };

  const handleConfirmConnect = async () => {
    if (!connectingPlatform) return;
    setIsConnecting(true);
    setConnectError("");

    const label = accountNameInput.trim();
    if (connectingPlatform.key === "youtube" && label) {
      localStorage.setItem(`pending_youtube_label:${session.user.id}`, label);
    }

    try {
      const res = await fetch("/api/social/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: connectingPlatform.key,
          accountName: label,
          redirectUrl: window.location.href,
        }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setConnectError(data.error || "Failed to initiate connection. Please try again.");
      }
    } catch (err) {
      setConnectError(err.message || "Failed to connect to platform.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleApplyAiContent = ({ title: newTitle, description: newDescription, tags: newTags }) => {
    setErrorMsg("");
    if (activeComposerTab === "all") {
      if (newTitle) setTitle(newTitle);
      if (newDescription) setDescription(newDescription);
      if (newTags) setTags(newTags);
    } else {
      setPlatformOverrides((prev) => ({
        ...prev,
        [activeComposerTab]: {
          ...prev[activeComposerTab],
          ...(newTitle ? { title: newTitle } : {}),
          ...(newDescription ? { description: newDescription } : {}),
          ...(newTags ? { tags: newTags } : {}),
        },
      }));
    }
    setAiWriterOpen(false);
  };

  const currentPlatformInfo = PLATFORMS.find((p) => p.key === activePreviewPlatform) || PLATFORMS[0];
  const currentActivePlatformInfo =
    PLATFORMS.find((p) => p.key === (activeComposerTab === "all" ? activePreviewPlatform : activeComposerTab)) || PLATFORMS[0];

  const currentTabTitle = activeComposerTab === "all"
    ? title
    : (platformOverrides[activeComposerTab]?.title !== undefined
        ? platformOverrides[activeComposerTab].title
        : title);

  const currentTabDescription = activeComposerTab === "all"
    ? description
    : (platformOverrides[activeComposerTab]?.description !== undefined
        ? platformOverrides[activeComposerTab].description
        : description);

  const currentTabMediaUrl = activeComposerTab === "all" ? mediaUrl : getEffectiveContent(activeComposerTab).mediaUrl;

  const isCurrentTabOverridden = activeComposerTab !== "all" && hasPlatformOverride(activeComposerTab);
  const currentTabHasMediaOverride = activeComposerTab !== "all" && !!platformOverrides[activeComposerTab]?.mediaUrl;

  const currentTabCharLimit = calendarOnly ? null : activeComposerTab === "all"
    ? Math.min(...selectedPlatforms.map((pk) => PLATFORMS.find((p) => p.key === pk)?.limit || 5000))
    : (PLATFORMS.find((p) => p.key === activeComposerTab)?.limit || 5000);

  const currentChars = (currentTabDescription || "").length;

  const limitingPlatform = activeComposerTab === "all"
    ? PLATFORMS.find((p) => selectedPlatforms.includes(p.key) && p.limit === currentTabCharLimit)
    : PLATFORMS.find((p) => p.key === activeComposerTab);

  const handleTitleChange = (val) => {
    setErrorMsg("");
    if (activeComposerTab === "all") {
      setTitle(val);
    } else {
      setPlatformOverrides((prev) => ({
        ...prev,
        [activeComposerTab]: {
          ...prev[activeComposerTab],
          title: val,
        },
      }));
    }
  };

  const handleDescriptionChange = (val) => {
    setErrorMsg("");
    if (activeComposerTab === "all") {
      setDescription(val);
    } else {
      setPlatformOverrides((prev) => ({
        ...prev,
        [activeComposerTab]: {
          ...prev[activeComposerTab],
          description: val,
        },
      }));
    }
  };

  const handleMediaUrlChange = (val) => {
    if (activeComposerTab === "all") {
      setMediaUrl(val);
    } else {
      setPlatformOverrides((prev) => ({
        ...prev,
        [activeComposerTab]: {
          ...prev[activeComposerTab],
          mediaUrl: val,
        },
      }));
    }
  };

  const resetCurrentTabOverride = () => {
    if (activeComposerTab === "all") return;
    setPlatformOverrides((prev) => {
      const copy = { ...prev };
      delete copy[activeComposerTab];
      return copy;
    });
  };

  const resetCurrentTabMediaOverride = () => {
    if (activeComposerTab === "all") return;
    setPlatformOverrides((prev) => {
      if (!prev[activeComposerTab]) return prev;
      const copy = { ...prev };
      const current = { ...copy[activeComposerTab] };
      delete current.mediaUrl;
      copy[activeComposerTab] = current;
      return copy;
    });
  };

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed. Please try again.");
      handleMediaUrlChange(data.url);
      setTool(null);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  };

  const insertText = text => {
    const input = captionRef.current;
    const start = input.selectionStart;
    handleDescriptionChange(currentTabDescription.slice(0, start) + text + currentTabDescription.slice(input.selectionEnd));
    setTool(null);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const addHashtag = (tag) => {
    if (activeComposerTab === "all") {
      if (!description.includes(tag)) {
        setDescription((prev) => (prev ? `${prev} ${tag}` : tag));
      }
    } else {
      const currentDesc = platformOverrides[activeComposerTab]?.description !== undefined
        ? platformOverrides[activeComposerTab].description
        : description;
      if (!currentDesc.includes(tag)) {
        setPlatformOverrides((prev) => ({
          ...prev,
          [activeComposerTab]: {
            ...prev[activeComposerTab],
            description: currentDesc ? `${currentDesc} ${tag}` : tag,
          },
        }));
      }
    }
  };

  const handleSubmit = async (statusOverride = null, forceImmediate = false) => {
    const targets = calendarOnly ? [CALENDAR_ONLY] : selectedPlatforms;
    if (submitting || uploading) return;
    if (targets.some(key => !hasPostText(getEffectiveContent(key)))) {
      setErrorMsg("Add a title or caption for each post. One word is enough.");
      setActiveComposerTab("all");
      setPreviewOpen(false);
      requestAnimationFrame(() => captionRef.current?.focus());
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const willSchedule = !forceImmediate && isScheduled && statusOverride !== "draft";
      const draft = statusOverride === "draft" || (calendarOnly && !willSchedule);
      const target = new Date(`${scheduledDate || schedule.date}T${scheduledTime || schedule.time}:00`);
      if (willSchedule && !(target > new Date())) throw new Error("Choose a future time to schedule this post.");

      const payload = {
        platforms: selectedPlatforms,
        status: draft ? "draft" : undefined,
        action: !draft && !willSchedule ? "publish_now" : undefined,
        accountId: Number(accountId),
        accountName,
        platformAccountMap: Object.fromEntries(selectedPlatforms.map(key => [
          key, platformAccountMap[key] || connectedAccounts.find(a => getPlatformKey(a) === key)?.id,
        ])),
        accountNames: Object.fromEntries(connectedAccounts.map(account => [account.id, account.account_name])),
        platformOverrides,
        title,
        description,
        tags,
        customTag: customTag || null,
        tagColor: tagColor || null,
        mediaUrl,
        privacy,
        scheduledAt: willSchedule ? target.toISOString() : null,
        disableComment,
        disableDuet,
        disableStitch,
        categoryId,
        madeForKids,
        placement,
        shareToFeed,
        destinationLink,
        boardId,
        replySettings,
      };

      const url = initialPost?.id ? `/api/posts/${initialPost.id}` : "/api/posts";
      const method = initialPost?.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to schedule post.");
      }

      const savedPost = await res.json();
      const posts = savedPost.posts || [savedPost];
      onPostSaved?.(savedPost);
      const failed = posts.find(post => post.error);
      if (failed) toast.error(failed.error);
      else toast.success(draft ? "Draft saved" : willSchedule ? "Post scheduled" : "Post submitted");
      onClose();
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog ref={dialogRef} aria-label={editing ? "Edit post" : "Create a post"}
      onCancel={event => {
        event.preventDefault();
        if (addChannelModalOpen) setAddChannelModalOpen(false);
        else if (tool) setTool(null);
        else if (previewOpen) setPreviewOpen(false);
        else if (!submitting) onClose();
      }}
      className="m-auto w-full max-w-[1072px] max-h-dvh bg-transparent p-2 sm:p-6 backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm">
      <div
        className="liquid-glass-modal glass-enter relative w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col h-[94dvh] sm:h-[90dvh] max-h-[790px] text-slate-900 dark:text-white transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-4 sm:px-6 border-b border-divider">
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex size-8 items-center justify-center gap-[2px] rounded-[9px] bg-gradient-to-br from-[#4f6df9] to-[#3451e5] shadow-xs">
              <span className="h-3.5 w-[3px] rounded-full bg-white" />
              <span className="h-3.5 w-[3px] rounded-full bg-white" />
            </div>
            <div>
              <h3 className="text-sm min-[365px]:text-[17px] font-semibold text-zinc-900 dark:text-white tracking-tight">
                {editing ? "Edit Post" : "Create a Post"}
              </h3>
              <p className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400">
                Add a title or caption. Media is optional.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setPreviewOpen(false); setAiWriterOpen(!aiWriterOpen); }}
              className={`px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                aiWriterOpen
                  ? "bg-gradient-to-b from-[#4f6df9] to-[#3451e5] text-white border-[#3451e5] shadow-xs"
                  : "bg-[#eef3ff] text-[#3451e5] border-[#dce4ff] hover:bg-[#dfe8ff] dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
              }`}
            >
              <FaMagic className="text-[10px]" />
              <span className="hidden sm:inline">Write with AI</span><span className="sm:hidden">AI</span>
            </button>
            <button type="button" className="text-xs font-medium text-primary dark:text-blue-300 lg:hidden" onClick={() => setPreviewOpen(!previewOpen)}>
              {previewOpen ? "Edit" : "Preview"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close composer"
            >
              <FiX className="text-sm" />
            </button>
          </div>
        </div>

        {/* Modal Main Content - 2 Column Split */}
        <div className="min-h-0 flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden bg-white/40 dark:bg-zinc-950/30">
          <div className={`${previewOpen ? "hidden lg:block" : ""} min-w-0 lg:col-span-7 p-4 sm:p-6 space-y-5 overflow-y-auto overflow-x-hidden`}>
            {/* AI Post Writer Assistant (Collapsible) */}
            {aiWriterOpen && (
              <AiPostWriter
                platform={activePreviewPlatform}
                onApply={handleApplyAiContent}
                onClose={() => setAiWriterOpen(false)}
              />
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Channels</h4>
                {!editing && connectedPlatforms.length > 1 && (
                  <div className="flex items-center gap-3 text-xs text-primary dark:text-blue-300">
                    <button type="button" onClick={selectAllPlatforms}>Select all</button>
                    {selectedPlatforms.length > 1 && (
                      <button type="button" onClick={() => selectSinglePlatform(activePreviewPlatform)}>Only current</button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {connectedPlatforms.map(({ key, Icon, name, color }) => {
                  const selected = selectedPlatforms.includes(key);
                  return (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={selected}
                      title={connectedAccounts.find(a => getPlatformKey(a) === key)?.account_name}
                      onClick={() => togglePlatform(key)}
                      className="composer-chip"
                    >
                      <Icon className={color} /> {name}
                      {selected && <FaCheck className="size-2.5" />}
                    </button>
                  );
                })}
                <button type="button" className="composer-chip border-dashed" onClick={() => setAddChannelModalOpen(true)}>
                  <FiPlus /> Add Channel
                </button>
              </div>
              {calendarOnly && <p className="text-xs text-secondary-text">Calendar only. Select a channel to publish externally.</p>}
            </section>

            {!calendarOnly && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary-text">
                <span className="truncate">{currentPlatformInfo.name} · <strong>{accountName}</strong></span>
                {activeAccounts.length > 1 && (
                  <CustomSelect
                    value={accountId}
                    onChange={value => {
                      const selected = activeAccounts.find(a => String(a.id) === String(value));
                      if (selected) setPlatformAccountMap(prev => ({ ...prev, [activePreviewPlatform]: selected.id }));
                    }}
                    options={activeAccounts.map(a => ({ value: String(a.id), label: a.account_name }))}
                    size="sm"
                  />
                )}
              </div>
            )}

            {/* Platform Caption & Media Overrides Tab Bar (Phase 2.2) */}
            {(selectedPlatforms.length > 1 || selectedPlatforms.some(hasPlatformOverride)) && <div className="bg-white dark:bg-zinc-900/60 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-2xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 shrink-0">
                    Target Content:
                  </span>
                  {activeComposerTab === "all" ? (
                    <span className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                      Editing base post for all channels
                    </span>
                  ) : isCurrentTabOverridden ? (
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                      <span>Custom override active for {currentActivePlatformInfo.name}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-500 truncate">
                      Syncing with All Channels (type below to customize for {currentActivePlatformInfo.name})
                    </span>
                  )}
                </div>

                {activeComposerTab !== "all" && isCurrentTabOverridden && (
                  <button
                    type="button"
                    onClick={resetCurrentTabOverride}
                    className="text-[10px] font-semibold text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                    title="Reset to All Channels content"
                  >
                    <FiRefreshCw className="text-[9px]" />
                    <span>Reset to Base</span>
                  </button>
                )}
              </div>

              {/* Tabs List */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => setActiveComposerTab("all")}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 select-none ${
                    activeComposerTab === "all"
                      ? "bg-[#3451e5] text-white shadow-2xs font-medium"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>🌐</span>
                  <span>All Channels</span>
                </button>

                {selectedPlatforms.map((platKey) => {
                  const plat = PLATFORMS.find((p) => p.key === platKey);
                  if (!plat) return null;
                  const Icon = plat.Icon;
                  const isCurrent = activeComposerTab === platKey;
                  const hasOverride = hasPlatformOverride(platKey);

                  return (
                    <button
                      key={platKey}
                      type="button"
                      onClick={() => {
                        setActiveComposerTab(platKey);
                        setActivePreviewPlatform(platKey);
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shrink-0 select-none relative ${
                        isCurrent
                          ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs font-bold"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-transparent"
                      }`}
                    >
                      <Icon className={`text-xs ${isCurrent ? (platKey === "x_twitter" ? "text-sky-400" : plat.color) : plat.color}`} />
                      <span>{plat.name}</span>
                      {hasOverride && (
                        <span
                          className="w-2 h-2 rounded-full bg-amber-400 dark:bg-amber-300 ring-2 ring-white dark:ring-zinc-900 shrink-0"
                          title="Customized override active"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Post content</h4>
                {activeComposerTab !== "all" && <span className="text-xs text-secondary-text">{currentActivePlatformInfo.name}</span>}
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/90 p-3.5 shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-primary/20 dark:border-white/10 dark:bg-slate-950/40">
                <input
                  type="text"
                  aria-label="Post title"
                  value={currentTabTitle}
                  onChange={e => handleTitleChange(e.target.value)}
                  placeholder="Add a title (optional)"
                  className="w-full bg-transparent pb-2 text-[15px] font-semibold outline-none placeholder:text-slate-400"
                />
                <textarea
                  ref={captionRef}
                  aria-label="Post caption"
                  value={currentTabDescription}
                  onChange={e => handleDescriptionChange(e.target.value)}
                  rows={5}
                  placeholder="What would you like to share?"
                  className="block w-full resize-y bg-transparent text-sm leading-relaxed outline-none placeholder:text-slate-400"
                />
                {currentTabMediaUrl && (
                  <div className="relative my-2 w-fit">
                    {/^data:video|\.(mov|mp4|webm)(\?|$)/i.test(currentTabMediaUrl)
                      ? <video src={currentTabMediaUrl} controls className="max-h-40 rounded-xl" />
                      : <img src={currentTabMediaUrl} alt="Media preview" className="max-h-40 rounded-xl" />}
                    <button type="button" aria-label={currentTabHasMediaOverride ? "Remove custom attachment" : "Remove shared attachment"} onClick={() => {
                      if (currentTabHasMediaOverride) resetCurrentTabMediaOverride();
                      else setMediaUrl("");
                    }}
                      className="absolute top-1 right-1 rounded-full bg-black/70 p-2 text-white"><FiTrash2 /></button>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="video/*,image/*" className="hidden" onChange={e => { handleMediaUpload(e); e.target.value = ""; }} />
                <div className="flex flex-wrap items-center gap-0.5 border-t border-divider pt-2 text-secondary-text">
                  {[
                    ["emoji", "Insert emoji", FiSmile],
                    ["mention", "Insert mention", FiAtSign],
                    ["tags", "Quick tags", FiHash],
                    ["upload", "Attach image or video", FiUploadCloud],
                    ["link", "Add media URL", FiLink],
                  ].map(([key, label, Icon]) => (
                    <button key={key} type="button" title={label} aria-label={label} aria-pressed={tool === key}
                      disabled={key === "upload" && uploading}
                      className="flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-primary/10 hover:text-primary aria-pressed:bg-primary/10 aria-pressed:text-primary dark:hover:text-blue-300 dark:aria-pressed:text-blue-300"
                      onClick={() => {
                        if (key === "mention") insertText("@");
                        else if (key === "upload") fileInputRef.current?.click();
                        else setTool(tool === key ? null : key);
                      }}><Icon /></button>
                  ))}
                  <span className={`ml-auto text-[11px] tabular-nums ${currentTabCharLimit && currentChars > currentTabCharLimit ? "text-red-500" : ""}`}
                    title={limitingPlatform?.name}>
                    {uploading ? "Uploading…" : currentChars}{currentTabCharLimit && " / " + currentTabCharLimit}
                  </span>
                </div>
                {tool === "emoji" && (
                  <div className="glass-enter flex flex-wrap gap-1 pt-2">
                    {["😀","😁","😂","😍","😊","😎","🤔","🥳","👍","👏","🙌","💙","🔥","✨","🎉","🚀","💡","✅"].map(emoji => (
                      <button key={emoji} type="button" className="size-8 rounded-lg hover:bg-primary/10" onClick={() => insertText(emoji)}>{emoji}</button>
                    ))}
                  </div>
                )}
                {tool === "tags" && <div className="glass-enter flex flex-wrap gap-1.5 pt-2">
                  {POPULAR_HASHTAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => addHashtag(tag)}
                    className="px-2 py-0.5 rounded bg-white dark:bg-zinc-900/80 hover:bg-[#eef3ff] dark:hover:bg-blue-500/15 border border-[#e5e7eb] dark:border-zinc-800 hover:border-[#c7d5ff] text-[11px] text-zinc-600 dark:text-zinc-400 hover:text-[#3451e5] dark:hover:text-blue-300 transition-all cursor-pointer font-mono shadow-2xs"
                  >
                    {tag}
                  </button>
                ))}

                </div>}
                {tool === "link" && (
                  <input type="url" aria-label="Media URL" value={currentTabMediaUrl}
                    onChange={e => handleMediaUrlChange(e.target.value)} placeholder="Paste an image or video URL"
                    className="glass-enter mt-2 w-full rounded-lg border border-divider p-2 text-xs" />
                )}
                {currentTabHasMediaOverride && <button type="button" onClick={resetCurrentTabMediaOverride} className="text-xs text-primary">Use shared media</button>}
              </div>
            </section>

            {/* 6. Scheduling Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <FiCalendar className="text-zinc-500 dark:text-zinc-400 text-xs" />
                  <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">
                    Timing
                  </span>
                </div>
                <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsScheduled(false)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      !isScheduled ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold" : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    {calendarOnly ? "Draft" : "Post Now"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsScheduled(true)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      isScheduled ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold" : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    Schedule
                  </button>
                </div>
              </div>

              {isScheduled && (
                <div className="glass-enter grid grid-cols-1 min-[370px]:grid-cols-2 gap-2.5 pt-1">
                  <div className="relative">
                    <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 text-xs" />
                    <input
                      type="date" aria-label="Schedule date"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-md pl-8 pr-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-[#3451e5] dark:focus:border-zinc-600 shadow-2xs"
                    />
                  </div>
                  <div className="relative">
                    <FiClock className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 text-xs" />
                    <input
                      type="time" aria-label="Schedule time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-md pl-8 pr-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-[#3451e5] dark:focus:border-zinc-600 shadow-2xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <details className="rounded-xl border border-divider bg-white/60 p-3 dark:bg-white/5">
              <summary className="cursor-pointer text-xs font-medium">
                <FiTag className="mx-1 inline text-primary" /> {customTag || "Add a tag"}
              </summary>
              <div className="mt-3 space-y-2.5">
              {/* Tag Selection Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Default platform color pill */}
                <button
                  type="button"
                  onClick={() => {
                    setCustomTag("");
                    setTagColor("");
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer border ${
                    !customTag
                      ? "bg-[#3451e5] text-white border-[#3451e5] shadow-2xs font-medium"
                      : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  Default (Platform Color)
                </button>

                {/* Available Tags */}
                {availableTags.map((t) => {
                  const isSelected = customTag?.toLowerCase() === t.name.toLowerCase();
                  return (
                    <div
                      key={t.id || t.name}
                      onClick={() => {
                        setCustomTag(t.name);
                        setTagColor(t.color);
                      }}
                      className={`group/tag px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer border flex items-center gap-1.5 ${
                        isSelected
                          ? "text-white font-bold ring-2 shadow-sm"
                          : "bg-zinc-100 dark:bg-zinc-900/70 text-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white"
                      }`}
                      style={{
                        backgroundColor: isSelected ? t.color : undefined,
                        borderColor: isSelected ? t.color : undefined,
                        boxShadow: isSelected ? `0 0 10px ${t.color}40` : undefined,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <span>#{t.name}</span>
                      {t.userId && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteTag(e, t.id)}
                          className="opacity-0 group-hover/tag:opacity-100 hover:text-red-300 text-zinc-400 transition-opacity ml-0.5"
                          title="Delete tag"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Add Custom Tag Button */}
                {!isCreatingCustomTag && (
                  <button
                    type="button"
                    onClick={() => setIsCreatingCustomTag(true)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#3451e5] dark:text-blue-300 hover:text-white bg-[#eef3ff] hover:bg-[#3451e5] border border-[#dce4ff] transition-all cursor-pointer flex items-center gap-1"
                  >
                    <FaPlus className="text-[9px]" />
                    <span>New Tag</span>
                  </button>
                )}
              </div>

              {/* Inline Tag Creator Form */}
              {isCreatingCustomTag && (
                <div className="mt-2.5 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Create Custom Tag</span>
                    <button
                      type="button"
                      onClick={() => setIsCreatingCustomTag(false)}
                      className="text-zinc-400 hover:text-zinc-800 dark:hover:text-white text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="Tag name (e.g. Launch, Promo, Meme)..."
                      className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#3451e5]"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateTag();
                        }
                      }}
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="color"
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                        title="Pick custom color"
                      />
                      <button
                        type="button"
                        onClick={handleCreateTag}
                        disabled={!newTagName.trim()}
                        className="px-3 py-1.5 rounded-md bg-[#3451e5] hover:bg-[#4f6df9] disabled:opacity-40 text-white text-xs font-medium cursor-pointer transition-colors shadow-2xs"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  {/* Preset Color Swatches */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-zinc-500 mr-1">Palette:</span>
                    {TAG_COLOR_PALETTE.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewTagColor(c)}
                        className={`w-5 h-5 rounded-full transition-transform cursor-pointer border ${
                          newTagColor === c ? "scale-110 border-white ring-2 ring-violet-500" : "border-transparent hover:scale-105"
                        }`}
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            </details>

            {/* Platform Specific Settings Accordion */}
            {!calendarOnly && <div className={`border border-zinc-200 dark:border-zinc-800 rounded-md bg-white dark:bg-zinc-900/20 shadow-2xs relative ${advancedOpen ? "z-30" : "overflow-hidden"}`}>
              <button
                type="button"
                onClick={() => setAdvancedOpen(!advancedOpen)}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer ${
                  advancedOpen ? "rounded-t-md" : "rounded-md"
                }`}
              >
                <span>Settings for {currentPlatformInfo.name}</span>
                {advancedOpen ? <FaChevronUp className="text-[10px]" /> : <FaChevronDown className="text-[10px]" />}
              </button>

              {advancedOpen && (
                <div className="p-3.5 pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                  {selectedPlatforms.length > 1 && (
                    <div className="flex items-center gap-1.5 pb-2 border-b border-zinc-200 dark:border-zinc-800/80 overflow-x-auto">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold mr-1 shrink-0">Configure:</span>
                      {selectedPlatforms.map((pKey) => {
                        const plat = PLATFORMS.find(p => p.key === pKey);
                        const isCurrent = activePreviewPlatform === pKey;
                        const Icon = plat?.Icon;
                        return (
                          <button
                            key={pKey}
                            type="button"
                            onClick={() => setActivePreviewPlatform(pKey)}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer ${
                              isCurrent
                                ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-bold border border-zinc-300 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-zinc-50 dark:bg-zinc-900/60"
                            }`}
                          >
                            {Icon && <Icon className={`text-[9px] ${plat.color}`} />}
                            <span>{plat?.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activePreviewPlatform === "youtube" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Category
                        </label>
                        <CustomSelect
                          value={categoryId}
                          onChange={(val) => setCategoryId(val)}
                          options={YOUTUBE_CATEGORIES}
                          size="sm"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Privacy
                        </label>
                        <CustomSelect
                          value={privacy}
                          onChange={(val) => setPrivacy(val)}
                          options={YOUTUBE_PRIVACY_OPTIONS}
                          size="sm"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id="kids"
                          checked={madeForKids}
                          onChange={(e) => setMadeForKids(e.target.checked)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#3451e5] focus:ring-0"
                        />
                        <label htmlFor="kids" className="text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
                          Made for Kids (COPPA compliant)
                        </label>
                      </div>
                    </div>
                  )}

                  {activePreviewPlatform === "tiktok" && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
                        <span>Disable Comments</span>
                        <input
                          type="checkbox"
                          checked={disableComment}
                          onChange={(e) => setDisableComment(e.target.checked)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#3451e5]"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
                        <span>Disable Duet</span>
                        <input
                          type="checkbox"
                          checked={disableDuet}
                          onChange={(e) => setDisableDuet(e.target.checked)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#3451e5]"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
                        <span>Disable Stitch</span>
                        <input
                          type="checkbox"
                          checked={disableStitch}
                          onChange={(e) => setDisableStitch(e.target.checked)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#3451e5]"
                        />
                      </div>
                    </div>
                  )}

                  {activePreviewPlatform === "instagram" && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Placement
                        </label>
                        <CustomSelect
                          value={placement}
                          onChange={(val) => setPlacement(val)}
                          options={INSTAGRAM_PLACEMENT_OPTIONS}
                          size="sm"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
                        <span>Share Reels to Main Feed</span>
                        <input
                          type="checkbox"
                          checked={shareToFeed}
                          onChange={(e) => setShareToFeed(e.target.checked)}
                          className="rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-pink-500"
                        />
                      </div>
                    </div>
                  )}

                  {activePreviewPlatform === "facebook" && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Placement
                        </label>
                        <CustomSelect
                          value={placement}
                          onChange={(val) => setPlacement(val)}
                          options={FACEBOOK_PLACEMENT_OPTIONS}
                          size="sm"
                        />
                      </div>
                    </div>
                  )}

                  {activePreviewPlatform === "x_twitter" && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Who can reply
                        </label>
                        <CustomSelect
                          value={replySettings}
                          onChange={(val) => setReplySettings(val)}
                          options={X_REPLY_OPTIONS}
                          size="sm"
                        />
                      </div>
                    </div>
                  )}

                  {activePreviewPlatform === "pinterest" && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Destination Link
                        </label>
                        <input
                          type="url"
                          value={destinationLink}
                          onChange={(e) => setDestinationLink(e.target.value)}
                          placeholder="https://yourwebsite.com/pin-link"
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-[#3451e5] dark:focus:border-zinc-700 shadow-2xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-400 block mb-1">
                          Board ID / Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={boardId}
                          onChange={(e) => setBoardId(e.target.value)}
                          placeholder="Default Board or ID"
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-[#3451e5] dark:focus:border-zinc-700 shadow-2xs"
                        />
                      </div>
                    </div>
                  )}

                  {(activePreviewPlatform === "linkedin" || activePreviewPlatform === "threads") && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Standard optimization and formatting will be automatically applied for {currentPlatformInfo.name}.
                    </p>
                  )}
                </div>
              )}
            </div>}

          </div>

          {/* RIGHT COLUMN: Real-Time Live Feed Mockup (5 cols) */}
          <div className={`${previewOpen ? "flex" : "hidden lg:flex"} min-w-0 lg:col-span-5 p-3 sm:p-5 border-l border-divider flex-col overflow-hidden`}>
            <LiveDevicePreview
              platform={activePreviewPlatform}
              selectedPlatforms={selectedPlatforms}
              onSelectPlatform={(plat) => {
                setActivePreviewPlatform(plat);
                if (activeComposerTab !== "all") {
                  setActiveComposerTab(plat);
                }
              }}
              title={getEffectiveContent(activePreviewPlatform).title}
              description={getEffectiveContent(activePreviewPlatform).description}
              tags={getEffectiveContent(activePreviewPlatform).tags}
              customTag={customTag}
              tagColor={tagColor}
              mediaUrl={getEffectiveContent(activePreviewPlatform).mediaUrl}
              accountName={accountName}
              overriddenPlatforms={Object.keys(platformOverrides).filter(hasPlatformOverride)}
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="px-4 py-2 text-xs text-red-700 dark:text-red-300 bg-red-500/10">{errorMsg}</p>
        )}
        <div className="flex flex-wrap justify-end items-center gap-2 p-3 sm:px-5 border-t border-divider text-xs font-medium">
          <button type="button" onClick={onClose} className="hidden sm:block mr-auto px-3 py-2">Cancel</button>
          {(!calendarOnly || isScheduled) && (
            <button type="button" disabled={submitting || uploading} onClick={() => handleSubmit("draft")} className="liquid-glass-pill rounded-full px-3 py-2.5">
              Save as Draft
            </button>
          )}
          {isScheduled && !calendarOnly && (
            <button type="button" disabled={submitting || uploading} onClick={() => handleSubmit(null, true)} className="hidden sm:flex items-center gap-2 px-3 py-2">
              <FiSend /> Publish Now Instead
            </button>
          )}
          <button type="button" disabled={submitting || uploading} onClick={() => handleSubmit()} className="liquid-glass-btn-primary flex items-center gap-2 px-4 py-2.5 rounded-full disabled:opacity-50">
            {isScheduled ? <FiCalendar /> : calendarOnly ? <FiCheckCircle /> : <FiSend />}
            {submitting ? "Saving…" : isScheduled ? "Schedule Post" : calendarOnly ? "Save as Draft" : "Publish Now"}
          </button>
        </div>
      </div>

      {/* Add Channel Modal (Reference App UX & Styling) */}
      {addChannelModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={(e) => {
            e.stopPropagation();
            setAddChannelModalOpen(false);
            setConnectingPlatform(null);
            setConnectError("");
          }}
        >
          <div
            className="relative w-full max-w-xl bg-white dark:bg-zinc-950 border border-[#e5e7eb] dark:border-zinc-800 rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.2)] overflow-hidden flex flex-col max-h-[85vh] text-zinc-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#eceef0] dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                  <span>Add Social Channel</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#eef3ff] text-[#3451e5] border border-[#dce4ff] dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
                    OAuth 2.0
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Connect and authorize platforms to schedule and publish posts
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddChannelModalOpen(false);
                  setConnectingPlatform(null);
                  setConnectError("");
                }}
                className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <FiX className="text-sm" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {connectError && (
                <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-xs text-red-400 flex items-center gap-2">
                  <FiInfo className="text-sm shrink-0" />
                  <span>{connectError}</span>
                </div>
              )}

              {connectingPlatform ? (
                /* Connecting Platform Dialog */
                <div className="p-4 rounded-lg bg-zinc-900/70 border border-zinc-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center shadow-inner">
                      {(() => {
                        const Icon = connectingPlatform.Icon;
                        return <Icon className={`text-xl ${connectingPlatform.color}`} />;
                      })()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        Connect {connectingPlatform.name}
                      </h4>
                      <p className="text-[11px] text-zinc-400">
                        You will be redirected to authorize access.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider block">
                      Account Label / Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={accountNameInput}
                      onChange={(e) => setAccountNameInput(e.target.value)}
                      placeholder={`e.g. My ${connectingPlatform.name} Account`}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
                    />
                    <p className="text-[10px] text-zinc-500">
                      Helps identify this account in your workspace dashboard.
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => setConnectingPlatform(null)}
                      disabled={isConnecting}
                      className="px-3.5 py-1.5 rounded-md border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmConnect}
                      disabled={isConnecting}
                      className="px-4 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50"
                    >
                      {isConnecting ? (
                        <>
                          <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Connecting...</span>
                        </>
                      ) : (
                        <>
                          <span>Authorize & Connect</span>
                          <FiExternalLink className="text-xs" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Unconnected Platforms Grid */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                        Available Channels to Connect
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {unconnectedPlatforms.length} available
                      </span>
                    </div>

                    {unconnectedPlatforms.length === 0 ? (
                      <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-800 text-center text-xs text-zinc-400">
                        All supported channels are currently connected!
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {unconnectedPlatforms.map((plat) => {
                          const Icon = plat.Icon;
                          return (
                            <div
                              key={plat.key}
                              onClick={() => handleInitiateConnect(plat)}
                              className="p-3.5 rounded-xl border border-[#eceef0] dark:border-zinc-800/90 bg-white dark:bg-zinc-900/50 hover:bg-[#f6f8ff] dark:hover:bg-zinc-900 hover:border-[#c7d5ff] dark:hover:border-zinc-700 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 group"
                            >
                              <div className="w-11 h-11 rounded-full bg-[#f5f6f7] dark:bg-zinc-800/80 flex items-center justify-center transition-colors">
                                <Icon className={`text-xl ${plat.color} group-hover:scale-110 transition-transform`} />
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                                  {plat.name}
                                </div>
                                <span className="text-[10px] text-[#3451e5] dark:text-blue-400 font-medium inline-flex items-center gap-0.5 mt-0.5">
                                  + Connect
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Already Connected Platforms */}
                  {connectedPlatforms.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t border-zinc-800/80">
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                        Already Connected Channels
                      </span>
                      <div className="space-y-2">
                        {connectedAccounts.map((acc) => {
                          const platKey = getPlatformKey(acc);
                          const platInfo = PLATFORMS.find((p) => p.key === platKey) || { name: acc.platform_name || platKey, Icon: FaCheck, color: "text-zinc-400" };
                          const Icon = platInfo.Icon;

                          return (
                            <div
                              key={acc.id}
                              className="p-2.5 rounded-lg bg-zinc-900/40 border border-zinc-800/80 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center shrink-0">
                                  <Icon className={`text-xs ${platInfo.color}`} />
                                </div>
                                <div className="min-w-0">
                                  <span className="font-semibold text-zinc-200 block truncate">
                                    {acc.account_name || `${platInfo.name} Account`}
                                  </span>
                                  <span className="text-[10px] text-zinc-500 block">
                                    {platInfo.name}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  Connected
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleInitiateConnect(platInfo)}
                                  className="text-[10px] text-zinc-400 hover:text-zinc-200 underline cursor-pointer"
                                >
                                  + Add another
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900/40 flex items-center justify-between text-xs text-zinc-500">
              <span>Need to manage existing accounts?</span>
              <a
                href="/integrations"
                className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
              >
                <span>Open Integrations Manager</span>
                <FiExternalLink className="text-[10px]" />
              </a>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
