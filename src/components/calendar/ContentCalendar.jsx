"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
  FaYoutube,
  FaInstagram,
  FaFacebook,
  FaLinkedin,
  FaPinterest,
  FaMagic,
} from "react-icons/fa";
import { FaXTwitter, FaThreads } from "react-icons/fa6";
import { SiTiktok } from "react-icons/si";
import {
  FiCalendar,
  FiList,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiClock,
  FiCopy,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiFilter,
  FiPlus,
  FiSearch,
  FiX,
  FiCheck,
} from "react-icons/fi";

const PLATFORM_CONFIG = {
  calendar: { name: "Calendar only", Icon: FiCalendar, color: "text-primary dark:text-blue-400" },
  youtube: { name: "YouTube", Icon: FaYoutube, color: "text-red-500" },
  tiktok: { name: "TikTok", Icon: SiTiktok, color: "text-zinc-900 dark:text-zinc-100" },
  instagram: { name: "Instagram", Icon: FaInstagram, color: "text-pink-500" },
  x_twitter: { name: "X", Icon: FaXTwitter, color: "text-zinc-900 dark:text-zinc-100" },
  facebook: { name: "Facebook", Icon: FaFacebook, color: "text-blue-600" },
  linkedin: { name: "LinkedIn", Icon: FaLinkedin, color: "text-blue-600" },
  threads: { name: "Threads", Icon: FaThreads, color: "text-zinc-800 dark:text-zinc-200" },
  pinterest: { name: "Pinterest", Icon: FaPinterest, color: "text-rose-500" },
};

const WEEKDAY_HEADERS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const HOURS_LIST = Array.from({ length: 24 }, (_, i) => i);

const isSameDay = (d1, d2) => {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

const formatTime = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
};

const formatHourLabel = (h) => {
  const ampm = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:00 ${ampm}`;
};

const formatDateCellLabel = (date, cellIndex) => {
  const dayNum = String(date.getDate()).padStart(2, "0");
  if (cellIndex === 0 || date.getDate() === 1) {
    return `${MONTHS_SHORT[date.getMonth()]} ${dayNum}`;
  }
  return dayNum;
};

function getStatusPillStyle(post) {
  if (post.error) {
    return {
      label: "Failed",
      className:
        "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
    };
  }
  if (post.status === "completed") {
    return {
      label: "Published",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    };
  }
  if (post.status === "processing") {
    return { label: "Publishing", className: "bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20" };
  }
  if (post.status === "draft") {
    return {
      label: "Draft Post",
      className:
        "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    };
  }
  return {
    label: "Scheduled",
    className:
      "bg-[#eef3ff] text-[#3451e5] border-[#dce4ff] dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
  };
}

function StatusDot({ post }) {
  if (post.error) {
    return (
      <span
        title={post.error}
        className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white"
      >
        !
      </span>
    );
  }
  if (post.status === "completed") {
    return (
      <span
        title="Published"
        className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
      >
        <FiCheck className="size-2.5" strokeWidth={3} />
      </span>
    );
  }
  if (post.status === "draft") {
    return (
      <span
        title="Draft"
        className="size-3.5 shrink-0 rounded-full border-[1.5px] border-amber-400 bg-amber-50 dark:bg-amber-500/15"
      />
    );
  }
  return (
    <span
      title="Scheduled"
      className="size-3.5 shrink-0 rounded-full border-[1.5px] border-zinc-300 bg-white dark:border-zinc-600 dark:bg-transparent"
    />
  );
}

export default function ContentCalendar({
  posts = [],
  onDateClick,
  onPostClick,
  onNewPostClick,
  onWriteWithAi,
  onDuplicatePost,
  onDeletePost,
  onReschedulePost,
}) {
  const [step, setStep] = useState(0);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState("month"); // "week" | "month" | "year" | "list"
  const [platformFilter, setPlatformFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showTags, setShowTags] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  const [now, setNow] = useState(() => new Date());
  const [draggedPostId, setDraggedPostId] = useState(null);
  const [dragOverKey, setDragOverKey] = useState(null);
  const [expandedDay, setExpandedDay] = useState(null); // { date, posts }

  const weekTimelineRef = useRef(null);
  const searchInputRef = useRef(null);
  const filterPopoverRef = useRef(null);

  // Fetch custom tags
  useEffect(() => {
    let active = true;
    fetch("/api/tags")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) setAvailableTags(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Listen for global search toggle event from AppShell header
  useEffect(() => {
    const handleToggleSearch = () => {
      setFilterMenuOpen(false);
      setSearchOpen(prev => !prev);
      setSearchQuery("");
    };
    window.addEventListener("toggle-calendar-search", handleToggleSearch);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("search") === "true") {
        queueMicrotask(() => {
          setSearchOpen(true);
          params.delete("search");
          window.history.replaceState(null, "", params.size ? "/?" + params : "/");
        });
      }
    }

    return () => window.removeEventListener("toggle-calendar-search", handleToggleSearch);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  // Close filter popover on outside click
  useEffect(() => {
    if (!filterMenuOpen) return;
    const handleClickOutside = (e) => {
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        setFilterMenuOpen(false);
      }
    };
    const onKey = event => {
      if (event.key === "Escape") {
        setFilterMenuOpen(false);
        filterPopoverRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterMenuOpen]);

  // 1-minute ticker for Now indicator
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const currentHour = now.getHours();
  // Auto-scroll timeline on week view
  useEffect(() => {
    if (viewMode === "week" && weekTimelineRef.current) {
      weekTimelineRef.current.scrollTop = Math.max(0, (currentHour - 1) * 58);
    }
  }, [viewMode, currentHour]);

  // Global drag cleanup
  useEffect(() => {
    const handleDragCleanup = () => {
      setDraggedPostId(null);
      setDragOverKey(null);
    };
    window.addEventListener("dragend", handleDragCleanup);
    window.addEventListener("drop", handleDragCleanup);
    return () => {
      window.removeEventListener("dragend", handleDragCleanup);
      window.removeEventListener("drop", handleDragCleanup);
    };
  }, []);

  const allTagOptions = useMemo(() => {
    const map = new Map();
    availableTags.forEach((t) => {
      if (t.name) map.set(t.name.toLowerCase(), t);
    });
    posts.forEach((p) => {
      if (p.customTag && !map.has(p.customTag.toLowerCase())) {
        map.set(p.customTag.toLowerCase(), {
          name: p.customTag,
          color: p.tagColor || "#3451e5",
        });
      }
    });
    return Array.from(map.values());
  }, [availableTags, posts]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const yearOptions = useMemo(() => {
    const base = new Date().getFullYear();
    const list = [];
    for (let y = base - 3; y <= base + 3; y++) {
      list.push(y);
    }
    if (!list.includes(year)) list.push(year);
    return list.sort((a, b) => a - b);
  }, [year]);

  const hasActiveFilter = platformFilter !== "all" || tagFilter !== "all";

  // Drag-and-drop rescheduling handlers
  const handleDropOnMonthDay = async (postId, targetDate) => {
    setDraggedPostId(null);
    setDragOverKey(null);

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const currentScheduled = post.scheduledAt ? new Date(post.scheduledAt) : new Date();
    const newDate = new Date(targetDate);
    newDate.setHours(currentScheduled.getHours(), currentScheduled.getMinutes(), 0, 0);

    if (isSameDay(currentScheduled, targetDate)) return;

    try {
      await onReschedulePost?.(postId, newDate);
      toast.success(
        `Rescheduled to ${newDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })} at ${formatTime(newDate)}`
      );
    } catch {
      toast.error("Failed to reschedule post.");
    }
  };

  const handleDropOnWeekSlot = async (postId, targetDate, targetHour) => {
    setDraggedPostId(null);
    setDragOverKey(null);

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const currentScheduled = post.scheduledAt ? new Date(post.scheduledAt) : new Date();
    const newDate = new Date(targetDate);
    newDate.setHours(targetHour, currentScheduled.getMinutes() || 0, 0, 0);

    try {
      await onReschedulePost?.(postId, newDate);
      toast.success(
        `Rescheduled to ${newDate.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        })} at ${formatHourLabel(targetHour)}`
      );
    } catch {
      toast.error("Failed to reschedule post.");
    }
  };

  // Period navigation
  const prevPeriod = () => {
    setStep(-1);
    if (viewMode === "year") {
      setCurrentDate(new Date(year - 1, month, 1));
    } else if (viewMode === "week") {
      const d = new Date(currentDate);
      d.setDate(d.getDate() - 7);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
  };

  const nextPeriod = () => {
    setStep(1);
    if (viewMode === "year") {
      setCurrentDate(new Date(year + 1, month, 1));
    } else if (viewMode === "week") {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + 7);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
  };

  const jumpToToday = () => setCurrentDate(new Date());

  // Filtered posts
  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (platformFilter !== "all" && post.platform !== platformFilter) return false;
      if (tagFilter !== "all" && (post.customTag || "").toLowerCase() !== tagFilter.toLowerCase()) {
        return false;
      }
      if (viewMode === "list" && statusFilter !== "all") {
        if (statusFilter === "scheduled" && post.status !== "scheduled") return false;
        if (statusFilter === "draft" && post.status !== "draft") return false;
        if (statusFilter === "published" && post.status !== "completed") return false;
      }
      if (query) {
        const haystack = [post.title, post.description, post.tags, post.customTag, post.platform]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [posts, platformFilter, tagFilter, viewMode, statusFilter, searchQuery]);

  // Month grid (Sunday–Saturday, 5 or 6 crisp rows)
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startDay = firstDayOfMonth.getDay(); // 0 = Sunday
    const daysInMonth = lastDayOfMonth.getDate();
    const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;

    const days = [];
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false,
      });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    const remaining = totalCells - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    return days;
  }, [year, month]);

  // Week days (Sunday–Saturday)
  const weekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const sunday = new Date(curr);
    sunday.setDate(curr.getDate() - curr.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const getPostsForDay = (date) =>
    filteredPosts.filter((post) => post.scheduledAt && isSameDay(new Date(post.scheduledAt), date));

  const getPostsForHour = (date, hour) =>
    filteredPosts.filter((post) => {
      if (!post.scheduledAt) return false;
      const d = new Date(post.scheduledAt);
      return isSameDay(d, date) && d.getHours() === hour;
    });

  // List view grouped chronologically
  const groupedListPosts = useMemo(() => {
    const groups = {};
    const sorted = [...filteredPosts].sort(
      (a, b) => new Date(a.scheduledAt || 0).getTime() - new Date(b.scheduledAt || 0).getTime()
    );
    sorted.forEach((post) => {
      if (!post.scheduledAt) return;
      const d = new Date(post.scheduledAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      if (!groups[key]) groups[key] = { date: d, items: [] };
      groups[key].items.push(post);
    });
    return Object.values(groups);
  }, [filteredPosts]);

  // Year View lookup map (YYYY-MM-DD -> count)
  const postCountByDateKey = useMemo(() => {
    const counts = new Map();
    filteredPosts.forEach((post) => {
      if (!post.scheduledAt) return;
      const d = new Date(post.scheduledAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [filteredPosts]);

  const weekTodayIndex = weekDays.findIndex((d) => isSameDay(d, now));
  const minuteProgress = (now.getMinutes() / 60) * 100;

  return (
    <div style={{ "--step": step * 12 + "px" }} className={viewMode === "week" ? "relative flex h-full flex-col" : "relative flex min-h-full flex-col"}>
      {/* ============================================================== */}
      {/* SECONDARY CALENDAR TOOLBAR                                     */}
      {/* ============================================================== */}
      <div className="liquid-glass-header relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 px-2 py-2.5 min-[360px]:px-3 sm:px-6">
        {/* Left Group: List/Calendar Toggle + Week/Month/Year Segmented Control */}
        <div className="flex items-center gap-2">
          <div className="liquid-glass-pill flex items-center rounded-[10px] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex size-7 cursor-pointer items-center justify-center rounded-[7px] transition-all ${
                viewMode === "list"
                  ? "bg-white text-[#3451e5] shadow-2xs dark:bg-[#333333] dark:text-blue-400"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
              }`}
              title="List View"
              aria-label="List view"
            >
              <FiList className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === "list" ? "month" : v))}
              className={`flex size-7 cursor-pointer items-center justify-center rounded-[7px] transition-all ${
                viewMode !== "list"
                  ? "bg-white text-[#3451e5] shadow-2xs dark:bg-[#333333] dark:text-blue-400"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
              }`}
              title="Calendar View"
              aria-label="Calendar view"
            >
              <FiCalendar className="size-3.5" />
            </button>
          </div>

          <div className="liquid-glass-pill flex items-center rounded-[10px] p-0.5">
            {[
              { key: "week", label: "Week" },
              { key: "month", label: "Month" },
              { key: "year", label: "Year" },
            ].map((tab) => {
              const active = viewMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setViewMode(tab.key)}
                  aria-pressed={active}
                  className={`h-7 cursor-pointer rounded-[7px] px-2 min-[360px]:px-2.5 max-[359px]:px-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-zinc-900 shadow-2xs dark:bg-[#333333] dark:text-white"
                      : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Group: < Month v  Year v > + Today */}
        {viewMode !== "list" && <div className="order-last flex w-full items-center justify-between gap-2 min-[860px]:order-none min-[860px]:w-auto">
          <div className="liquid-glass-pill flex h-9 items-center rounded-[10px] px-1">
            <button
              type="button"
              onClick={prevPeriod}
              className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#2a2a2a] dark:hover:text-white"
              title="Previous period"
              aria-label="Previous period"
            >
              <FiChevronLeft className="size-4" />
            </button>

            {viewMode !== "year" && (
              <div className="relative flex items-center">
                <select
                  aria-label="Select month"
                  value={month}
                  onChange={(e) => setCurrentDate(new Date(year, Number(e.target.value), 1))}
                  className="cursor-pointer appearance-none bg-transparent py-1 pr-5 pl-2 text-xs font-medium text-zinc-800 outline-none dark:text-zinc-100"
                >
                  {MONTHS_FULL.map((m, idx) => (
                    <option key={m} value={idx} className="bg-white text-zinc-900 dark:bg-[#1a1919] dark:text-white">
                      {m}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="pointer-events-none absolute right-1 size-3 text-zinc-400" />
              </div>
            )}

            <div className="relative flex items-center">
              <select
                aria-label="Select year"
                value={year}
                onChange={(e) => setCurrentDate(new Date(Number(e.target.value), month, 1))}
                className="cursor-pointer appearance-none bg-transparent py-1 pr-5 pl-2 text-xs font-medium text-zinc-800 outline-none dark:text-zinc-100"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y} className="bg-white text-zinc-900 dark:bg-[#1a1919] dark:text-white">
                    {y}
                  </option>
                ))}
              </select>
              <FiChevronDown className="pointer-events-none absolute right-1 size-3 text-zinc-400" />
            </div>

            <button
              type="button"
              onClick={nextPeriod}
              className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#2a2a2a] dark:hover:text-white"
              title="Next period"
              aria-label="Next period"
            >
              <FiChevronRight className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={jumpToToday}
            className="flex h-9 cursor-pointer items-center rounded-[9px] border border-[#e7e9ec] bg-white px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 sm:flex dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300 dark:hover:bg-[#2a2a2a]"
          >
            Today
          </button>
        </div>}

        {/* Right Group: Collapsible Search, Filter Popover & Show Tags Toggle */}
        <div className="ml-auto flex items-center gap-1.5 min-[860px]:ml-0">
          {searchOpen && (
            <div className="glass-enter absolute inset-x-3 top-full z-50 flex items-center shadow-md min-[1100px]:relative min-[1100px]:inset-auto min-[1100px]:shadow-none">
              <FiSearch className="pointer-events-none absolute left-2.5 size-3.5 text-zinc-400" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search posts"
                onKeyDown={e => { if (e.key === "Escape") { setSearchQuery(""); setSearchOpen(false); } }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts..."
                className="h-10 w-full rounded-[9px] border border-[#d6dffb] bg-white pr-7 pl-8 text-xs text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-[#3451e5] focus:ring-2 focus:ring-[#3451e5]/15 min-[1100px]:w-48 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                }}
                className="absolute right-2 cursor-pointer text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                aria-label="Close search"
              >
                <FiX className="size-3.5" />
              </button>
            </div>
          )}

          {/* Filter Popover */}
          <div className="relative" ref={filterPopoverRef}>
            <button
              type="button"
              onClick={() => setFilterMenuOpen((prev) => !prev)}
              className={`relative flex h-9 cursor-pointer items-center gap-1.5 rounded-[9px] border px-2 sm:px-2.5 text-xs font-medium transition-colors ${
                hasActiveFilter
                  ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
                  : "border-[#e7e9ec] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200 dark:hover:bg-[#2a2a2a]"
              }`}
              aria-expanded={filterMenuOpen}
              aria-label="Filter"
              title="Filter by platform or tag"
            >
              <FiFilter className="size-3.5" />
              <span className="hidden sm:inline">Filter</span>
              {hasActiveFilter && (
                <span className="size-1.5 rounded-full bg-[#3451e5] dark:bg-blue-400" />
              )}
            </button>

            {filterMenuOpen && (
              <div className="liquid-glass-modal glass-enter absolute -right-10 sm:right-0 z-40 mt-2 max-h-[60dvh] overflow-y-auto w-64 space-y-3 rounded-xl p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Filters
                  </span>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlatformFilter("all");
                        setTagFilter("all");
                      }}
                      className="cursor-pointer text-[11px] font-medium text-[#3451e5] hover:underline dark:text-blue-400"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                    Platform
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPlatformFilter("all")}
                      className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        platformFilter === "all"
                          ? "border-[#3451e5] bg-[#3451e5] text-white"
                          : "border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      All
                    </button>
                    {Object.entries(PLATFORM_CONFIG).map(([key, cfg]) => {
                      const Icon = cfg.Icon;
                      const active = platformFilter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPlatformFilter(key)}
                          className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-[#3451e5] bg-[#eef3ff] text-[#3451e5] dark:bg-blue-500/20 dark:text-blue-300"
                              : "border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                          }`}
                        >
                          <Icon className={`size-3 ${active ? "" : cfg.color}`} />
                          <span>{cfg.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {allTagOptions.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                      Tag
                    </p>
                    <select
                      value={tagFilter}
                      onChange={(e) => setTagFilter(e.target.value)}
                      className="h-8 w-full cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-2 text-xs text-zinc-800 outline-none focus:border-[#3451e5] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      <option value="all">All Tags</option>
                      {allTagOptions.map((t) => (
                        <option key={t.name} value={t.name}>
                          #{t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Show Tags Toggle Pill */}
          <button
            type="button"
            aria-pressed={showTags}
            aria-label="Show Tags"
            onClick={() => setShowTags((prev) => !prev)}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-[9px] border px-3 text-xs font-medium transition-colors ${
              showTags
                ? "border-[#e7e9ec] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200 dark:hover:bg-[#2a2a2a]"
                : "border-[#e7e9ec] bg-[#f5f6f7] text-zinc-500 hover:bg-zinc-100 dark:border-[#2e2e2e] dark:bg-[#1a1919] dark:text-zinc-400"
            }`}
          >
            {showTags ? <FiEye className="size-3.5" /> : <FiEyeOff className="size-3.5" />}
            <span className="hidden sm:inline">Show Tags</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* VIEW A: MONTH VIEW (Sunday–Saturday Full-Bleed Grid)           */}
      {/* ============================================================== */}
      {viewMode === "month" && (
        <div key={year + "-" + month} className="period-enter flex flex-1 flex-col">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-white/60 bg-white/45 backdrop-blur-md select-none dark:border-white/10 dark:bg-white/[0.03]">
            {WEEKDAY_HEADERS.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[11px] font-medium tracking-[0.04em] text-zinc-500 uppercase dark:text-zinc-400"
              >
                <span className="hidden min-[860px]:inline">{day}</span>
                <span className="min-[860px]:hidden">{day.slice(0, 3)}</span>
              </div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="grid flex-1 auto-rows-fr grid-cols-7 border-l border-[#e2e8f5]/80 bg-white/40 dark:border-white/10 dark:bg-transparent">
            {calendarDays.map((item, idx) => {
              const dayPosts = getPostsForDay(item.date);
              const dayIsToday = isSameDay(item.date, now);
              const cellKey = `month-day-${idx}`;
              const isDragOver = dragOverKey === cellKey;
              const dateLabel = formatDateCellLabel(item.date, idx);
              const hasSinglePost = dayPosts.length === 1;
              const visibleCompactPosts = dayPosts.slice(0, 2);
              const hiddenCount = dayPosts.length - 2;

              return (
                <div
                  key={cellKey}
                  onClick={() => onDateClick?.(item.date)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverKey !== cellKey) setDragOverKey(cellKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverKey === cellKey) setDragOverKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverKey(null);
                    setDraggedPostId(null);
                    const postId = e.dataTransfer.getData("text/plain");
                    if (postId) handleDropOnMonthDay(postId, item.date);
                  }}
                  className={`group relative flex min-h-[78px] min-w-0 cursor-pointer flex-col border-r border-b border-[#e2e8f5]/80 p-1 transition-colors sm:p-2 md:min-h-[108px] xl:min-h-[124px] dark:border-white/10 ${
                    isDragOver
                      ? "z-10 bg-[#eef3ff]/80 ring-2 ring-[#3451e5] ring-inset dark:bg-blue-950/40"
                      : dayIsToday
                      ? "bg-[#e7efff]/65 backdrop-blur-xs dark:bg-blue-950/30"
                      : item.isCurrentMonth
                      ? "bg-white/55 hover:bg-white/80 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
                      : "bg-white/30 hover:bg-white/55 dark:bg-transparent dark:hover:bg-white/[0.03]"
                  }`}
                >
                  {/* Centered Date Label */}
                  <div className="mb-2 flex items-center justify-center">
                    <span
                      className={`inline-flex items-center justify-center text-[12px] leading-none font-medium ${
                        dayIsToday
                          ? "rounded-[6px] bg-[#3451e5] px-1.5 sm:px-2.5 py-1 font-semibold text-white shadow-xs"
                          : item.isCurrentMonth
                          ? "py-0.5 text-zinc-800 dark:text-zinc-200"
                          : "py-0.5 text-zinc-400 dark:text-zinc-600"
                      }`}
                    >
                      <span className="hidden sm:block">{dateLabel}</span>
                      <span className="sm:hidden">{item.date.getDate()}</span>
                    </span>
                  </div>

                  {/* Posts */}
                  {dayPosts.length > 0 && (
                    <button type="button"
                      className="grid min-h-8 w-full place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary md:hidden dark:text-blue-300"
                      aria-label={dayPosts.length + " posts on " + item.date.toDateString()}
                      onClick={e => {
                        e.stopPropagation();
                        if (hasSinglePost) onPostClick?.(dayPosts[0]);
                        else setExpandedDay({ date: item.date, posts: dayPosts });
                      }}
                    >{dayPosts.length}</button>
                  )}
                  <div className="hidden flex-1 flex-col gap-1.5 md:flex">
                    {hasSinglePost ? (
                      <DetailedPostCard
                        post={dayPosts[0]}
                        showTags={showTags}
                        isDragging={draggedPostId === dayPosts[0].id}
                        onPostClick={onPostClick}
                        onDragStart={setDraggedPostId}
                        onDragEnd={() => setDraggedPostId(null)}
                      />
                    ) : (
                      <>
                        {visibleCompactPosts.map((post) => (
                          <CompactPostRow
                            key={post.id}
                            post={post}
                            isDragging={draggedPostId === post.id}
                            onPostClick={onPostClick}
                            onDragStart={setDraggedPostId}
                            onDragEnd={() => setDraggedPostId(null)}
                          />
                        ))}
                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedDay({ date: item.date, posts: dayPosts });
                            }}
                            className="mt-0.5 w-full cursor-pointer rounded-[6px] border border-[#e6e8eb] bg-white py-1 text-center text-[11px] font-medium text-zinc-700 transition-colors hover:border-[#c2cef5] hover:bg-[#f6f8ff] hover:text-[#3451e5] dark:border-[#2c2c2c] dark:bg-[#1e1e1e] dark:text-zinc-300 dark:hover:border-blue-500/40"
                          >
                            See All (+{hiddenCount})
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Bottom + Create Post Prompt (visible on Today or hover on empty cells) */}
                  {isDragOver ? (
                    <div className="mt-auto pt-1.5 text-center text-[10px] font-semibold tracking-wider text-[#3451e5] uppercase dark:text-blue-400">
                      Drop here
                    </div>
                  ) : dayPosts.length === 0 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDateClick?.(item.date);
                      }}
                      aria-label={"Create post on " + item.date.toDateString()}
                      className={`mt-auto flex min-h-7 cursor-pointer items-center justify-center gap-1 pt-1.5 text-[11px] font-medium text-[#3451e5] transition-opacity dark:text-blue-400 ${
                        dayIsToday
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      }`}
                    >
                      <FiPlus className="size-3" />
                      <span className="hidden md:inline">Create Post</span>
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW B: WEEK VIEW                                              */}
      {/* ============================================================== */}
      {viewMode === "week" && (
        <div ref={weekTimelineRef} className="min-h-0 flex-1 overflow-auto">
          <div className="sticky top-0 z-20 grid min-w-[916px] grid-cols-[76px_repeat(7,_minmax(120px,_1fr))] border-b border-[#eceef0] bg-white dark:border-[#252525] dark:bg-[#1a1919]">
            <div className="flex items-center justify-center border-r border-[#eceef0] p-2.5 text-[10px] font-medium tracking-wider text-zinc-400 uppercase dark:border-[#252525]">
              TIME
            </div>
            {weekDays.map((d, i) => {
              const dayIsToday = isSameDay(d, now);
              return (
                <div
                  key={i}
                  className={`border-r border-[#eceef0] p-2.5 text-center last:border-r-0 dark:border-[#252525] ${
                    dayIsToday ? "bg-[#eef3ff]/70 dark:bg-blue-950/25" : ""
                  }`}
                >
                  <span
                    className={`block text-[10px] font-medium tracking-wider uppercase ${
                      dayIsToday ? "text-[#3451e5] dark:text-blue-400" : "text-zinc-500"
                    }`}
                  >
                    {d.toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                  <span
                    className={`mt-1 inline-flex items-center justify-center rounded-[6px] px-2 py-0.5 text-xs font-semibold ${
                      dayIsToday
                        ? "bg-[#3451e5] text-white"
                        : "text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {String(d.getDate()).padStart(2, "0")}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            key={weekDays[0].getTime()}
            className="period-enter relative grid min-w-[916px] grid-cols-[76px_repeat(7,_minmax(120px,_1fr))] divide-x divide-[#eceef0] bg-white dark:divide-[#252525] dark:bg-[#141414]"
          >
            {HOURS_LIST.map((hour) => {
              const isCurrentHour = weekTodayIndex !== -1 && currentHour === hour;
              return (
                <div key={hour} className="contents">
                  <div className="relative flex min-h-[58px] items-center justify-center border-b border-[#eceef0] bg-[#fafbfc] p-2 font-mono text-[10px] text-zinc-400 dark:border-[#252525] dark:bg-[#161616]">
                    {formatHourLabel(hour)}
                    {isCurrentHour && (
                      <div
                        className="absolute right-1 z-30 -translate-y-1/2 rounded bg-[#3451e5] px-1.5 py-0.5 text-[9px] font-semibold whitespace-nowrap text-white shadow-xs"
                        style={{ top: `${minuteProgress}%` }}
                      >
                        {formatTime(now)}
                      </div>
                    )}
                  </div>

                  {weekDays.map((d, dayIdx) => {
                    const hourPosts = getPostsForHour(d, hour);
                    const isTodaySlot = dayIdx === weekTodayIndex;
                    const slotKey = `week-slot-${dayIdx}-${hour}`;
                    const isDragOver = dragOverKey === slotKey;

                    return (
                      <div
                        key={dayIdx}
                        onClick={() => {
                          const target = new Date(d);
                          target.setHours(hour, 0, 0, 0);
                          onDateClick?.(target);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverKey !== slotKey) setDragOverKey(slotKey);
                        }}
                        onDragLeave={() => {
                          if (dragOverKey === slotKey) setDragOverKey(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverKey(null);
                          setDraggedPostId(null);
                          const postId = e.dataTransfer.getData("text/plain");
                          if (postId) handleDropOnWeekSlot(postId, d, hour);
                        }}
                        className={`group relative flex min-h-[58px] cursor-pointer flex-col gap-1 border-b border-[#eceef0] p-1.5 transition-colors dark:border-[#252525] ${
                          isDragOver
                            ? "z-20 bg-[#eef3ff] ring-2 ring-[#3451e5] ring-inset dark:bg-blue-950/40"
                            : isTodaySlot
                            ? "bg-[#eef3ff]/35 hover:bg-[#eef3ff]/60 dark:bg-blue-950/15"
                            : "hover:bg-[#fafbfc] dark:hover:bg-[#191919]"
                        }`}
                      >
                        {isCurrentHour && (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-20 flex h-0 items-center"
                            style={{ top: `${minuteProgress}%` }}
                          >
                            {isTodaySlot ? (
                              <>
                                <span className="size-2 rounded-full bg-[#3451e5]" />
                                <span className="h-[2px] flex-1 bg-[#3451e5]" />
                              </>
                            ) : (
                              <span className="h-[1px] flex-1 bg-[#3451e5]/25" />
                            )}
                          </div>
                        )}

                        {hourPosts.map((post) => (
                          <CompactPostRow
                            key={post.id}
                            post={post}
                            isDragging={draggedPostId === post.id}
                            onPostClick={onPostClick}
                            onDragStart={setDraggedPostId}
                            onDragEnd={() => setDraggedPostId(null)}
                          />
                        ))}

                        {hourPosts.length === 0 && (
                          <div className="flex flex-1 items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                            <span className="flex size-5 items-center justify-center rounded-md bg-[#eef3ff] text-[#3451e5] dark:bg-blue-500/20 dark:text-blue-400">
                              <FiPlus className="size-3" />
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW C: YEAR VIEW (12-Month Overview Grid)                     */}
      {/* ============================================================== */}
      {viewMode === "year" && (
        <div key={year} className="period-enter grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
          {MONTHS_FULL.map((monthName, monthIdx) => {
            const firstDay = new Date(year, monthIdx, 1).getDay();
            const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
            const cells = [];
            for (let i = 0; i < firstDay; i++) cells.push(null);
            for (let d = 1; d <= daysInMonth; d++) cells.push(d);

            return (
              <div
                key={monthName}
                onClick={() => {
                  setCurrentDate(new Date(year, monthIdx, 1));
                  setViewMode("month");
                }}
                className="liquid-glass-card cursor-pointer rounded-xl p-3.5 transition-all hover:border-[#b7cbff]"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                    {monthName}
                  </h3>
                  <span className="text-[10px] font-medium text-[#3451e5] dark:text-blue-400">
                    Open →
                  </span>
                </div>

                <div className="mb-1 grid grid-cols-7 text-center text-[9px] font-medium text-zinc-400">
                  {["S", "M", "T", "W", "T", "F", "S"].map((lbl, i) => (
                    <span key={i}>{lbl}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {cells.map((dayNum, i) => {
                    if (!dayNum) return <span key={i} />;
                    const isTodayCell =
                      now.getFullYear() === year &&
                      now.getMonth() === monthIdx &&
                      now.getDate() === dayNum;
                    const count = postCountByDateKey.get(`${year}-${monthIdx}-${dayNum}`) || 0;
                    return (
                      <div key={i} className="flex flex-col items-center justify-center py-0.5">
                        <span
                          className={`flex size-5 items-center justify-center rounded-md text-[10px] font-medium ${
                            isTodayCell
                              ? "bg-[#3451e5] font-semibold text-white"
                              : "text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          {dayNum}
                        </span>
                        <span
                          className={`mt-0.5 size-1 rounded-full ${
                            count > 0 ? "bg-[#3451e5] dark:bg-blue-400" : "bg-transparent"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW D: LIST VIEW                                              */}
      {/* ============================================================== */}
      {viewMode === "list" && (
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#eceef0] pb-3 dark:border-[#252525]">
            {[
              { key: "all", label: "All Posts" },
              { key: "scheduled", label: "Scheduled" },
              { key: "draft", label: "Drafts" },
              { key: "published", label: "Published" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? "bg-[#3451e5] text-white shadow-2xs"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-[#222222]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {groupedListPosts.length > 0 ? (
            <div className="space-y-5 pb-16">
              {groupedListPosts.map((group) => {
                const dateStr = group.date.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                });
                return (
                  <div key={dateStr} className="space-y-2">
                    <h3 className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                      {dateStr}
                    </h3>
                    <div className="space-y-2">
                      {group.items.map((post) => {
                        const plat = PLATFORM_CONFIG[post.platform] || PLATFORM_CONFIG.youtube;
                        const Icon = plat.Icon;
                        const pill = getStatusPillStyle(post);

                        return (
                          <div
                            key={post.id}
                            onClick={() => onPostClick?.(post)}
                            className="group flex flex-wrap cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#eceef0] bg-white p-3.5 transition-all hover:border-[#c2cef5] dark:border-[#252525] dark:bg-[#1a1919] dark:hover:border-blue-500/40"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <StatusDot post={post} />
                              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#eceef0] bg-[#f8f9fb] dark:border-[#2c2c2c] dark:bg-[#222222]">
                                <Icon className={`size-4 ${plat.color}`} />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                                  {post.title || post.description || "Untitled Post"}
                                </p>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                                  <span className="flex items-center gap-1 font-mono">
                                    <FiClock className="size-3" />
                                    {formatTime(post.scheduledAt)}
                                  </span>
                                  <span>•</span>
                                  <span>{plat.name}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex max-w-full flex-wrap items-center gap-2">
                              {showTags && post.customTag && (
                                <span
                                  className="max-w-32 truncate rounded-md px-2 py-0.5 text-[10px] font-medium text-white"
                                  style={{ backgroundColor: post.tagColor || "#3451e5" }}
                                >
                                  #{post.customTag}
                                </span>
                              )}
                              {showTags && (
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${pill.className}`}
                                >
                                  {pill.label}
                                </span>
                              )}
                              <div className="hidden items-center gap-1 group-hover:flex">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDuplicatePost?.(post);
                                  }}
                                  className="cursor-pointer rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
                                  title="Duplicate post"
                                >
                                  <FiCopy className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeletePost?.(post.id);
                                  }}
                                  className="cursor-pointer rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
                                  title="Delete post"
                                >
                                  <FiTrash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#e5e7eb] py-16 text-center dark:border-[#2c2c2c]">
              <FiCalendar className="mb-2.5 size-7 text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No posts match your filters
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Create a post or adjust your active filters.
              </p>
              <button
                type="button"
                onClick={() => onNewPostClick?.()}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#4f6df9] to-[#3451e5] px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:from-[#5c78fb] hover:to-[#3c5bf0]"
              >
                <FiPlus className="size-3.5" />
                <span>Create Post</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* "SEE ALL" DAY MODAL                                            */}
      {/* ============================================================== */}
      {expandedDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
          onClick={() => setExpandedDay(null)}
        >
          <div
            className="liquid-glass-modal w-full max-w-md rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#eceef0] pb-3 dark:border-[#252525]">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {expandedDay.date.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  {expandedDay.posts.length} posts scheduled
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpandedDay(null)}
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                aria-label="Close day view"
              >
                <FiX className="size-4" />
              </button>
            </div>

            <div className="scrollbar-subtle max-h-[340px] space-y-2 overflow-y-auto pr-0.5">
              {expandedDay.posts.map((post) => (
                <DetailedPostCard
                  key={post.id}
                  post={post}
                  showTags={showTags}
                  isDragging={false}
                  onPostClick={(p) => {
                    setExpandedDay(null);
                    onPostClick?.(p);
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const target = expandedDay.date;
                setExpandedDay(null);
                onDateClick?.(target);
              }}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#4f6df9] to-[#3451e5] py-2 text-xs font-medium text-white shadow-xs transition hover:from-[#5c78fb] hover:to-[#3c5bf0]"
            >
              <FiPlus className="size-3.5" />
              <span>Create Post on This Day</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* FLOATING COBALT-BLUE AI ACTION BUTTON (Bottom-Right)           */}
      {/* ============================================================== */}
      {onWriteWithAi && (
        <button
          type="button"
          onClick={onWriteWithAi}
          title="AI Generate Post"
          aria-label="AI Generate Post"
          className="liquid-glass-fab fixed right-2 bottom-2 md:right-5 md:bottom-5 z-20 flex size-10 sm:size-12 cursor-pointer items-center justify-center rounded-[14px] text-white transition hover:scale-105 active:scale-95"
        >
          <FaMagic className="size-4" />
        </button>
      )}
    </div>
  );
}

// =========================================================================
// COMPACT POSTLY ROW (2+ posts on a day / week slots)
// =========================================================================
function CompactPostRow({ post, isDragging, onPostClick, onDragStart, onDragEnd }) {
  const plat = PLATFORM_CONFIG[post.platform] || PLATFORM_CONFIG.youtube;
  const Icon = plat.Icon;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", post.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart?.(post.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      onClick={(e) => {
        e.stopPropagation();
        onPostClick?.(post);
      }}
      className={`liquid-glass-card flex cursor-grab items-center gap-1.5 rounded-[8px] px-2 py-1.5 text-[11px] transition-all select-none hover:border-[#b7cbff] active:cursor-grabbing ${
        isDragging ? "scale-[0.98] opacity-50 ring-2 ring-[#3451e5]" : ""
      }`}
    >
      <StatusDot post={post} />
      <span className="min-w-0 flex-1 truncate font-medium text-zinc-800 dark:text-zinc-200">
        {post.title || post.description || "Untitled Post"}
      </span>
      <Icon className={`size-3 shrink-0 ${plat.color}`} />
    </div>
  );
}

// =========================================================================
// DETAILED POSTLY CARD (1 post on a day / expanded modal)
// =========================================================================
function DetailedPostCard({ post, showTags, isDragging, onPostClick, onDragStart, onDragEnd }) {
  const plat = PLATFORM_CONFIG[post.platform] || PLATFORM_CONFIG.youtube;
  const Icon = plat.Icon;
  const pill = getStatusPillStyle(post);

  return (
    <div
      draggable={Boolean(onDragStart)}
      onDragStart={(e) => {
        if (!onDragStart) return;
        e.dataTransfer.setData("text/plain", post.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(post.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      onClick={(e) => {
        e.stopPropagation();
        onPostClick?.(post);
      }}
      className={`liquid-glass-card flex cursor-pointer flex-col gap-1.5 rounded-[9px] p-2 transition-all select-none hover:border-[#b7cbff] ${
        isDragging ? "scale-[0.98] opacity-50 ring-2 ring-[#3451e5]" : ""
      }`}
    >
      <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-400">
        <FiClock className="size-2.5 shrink-0" />
        <span className="font-mono">{formatTime(post.scheduledAt)}</span>
      </div>

      <p className="truncate text-[11.5px] leading-snug font-semibold text-zinc-900 dark:text-zinc-100">
        {post.title || post.description || "Untitled Post"}
      </p>

      {showTags && (
        <div className="flex flex-wrap items-center gap-1">
          <span
            className={`inline-flex items-center rounded-[5px] border px-1.5 py-0.5 text-[9.5px] leading-none font-medium ${pill.className}`}
          >
            {pill.label}
          </span>
          {post.customTag && (
            <span
              className="inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[9.5px] leading-none font-medium text-white"
              style={{ backgroundColor: post.tagColor || "#3451e5" }}
            >
              {post.customTag}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1.5 pt-0.5">
        <Icon className={`size-3 ${plat.color}`} title={plat.name} />
        <span className="truncate text-[10px] text-zinc-400">{plat.name}</span>
      </div>
    </div>
  );
}
