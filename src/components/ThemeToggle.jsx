"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { FiSun, FiMoon } from "react-icons/fi";

const emptySubscribe = () => () => {};

export default function ThemeToggle({ className = "", variant = "rounded", size = "md" }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const shapeClass = variant === "circle" ? "rounded-full" : "rounded-lg";
  const sizeClass = size === "sm" ? "w-[26px] h-[26px] lg:w-7 lg:h-7" : "w-8 h-8";

  if (!mounted) {
    return (
      <div className={`${sizeClass} ${shapeClass} bg-zinc-200/50 dark:bg-[#252525] animate-pulse ${className}`} />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`relative ${sizeClass} ${shapeClass} flex items-center justify-center transition-colors cursor-pointer ${
        variant === "circle"
          ? isDark
            ? "hover:bg-white/10 text-amber-300"
            : "hover:bg-[#3451e5]/10 text-[#475878] hover:text-[#3451e5]"
          : isDark
            ? "border bg-[#201f1f] hover:bg-[#262525] border-[#2e2d2d] text-amber-300"
            : "border bg-white hover:bg-zinc-100 border-zinc-200 text-amber-500 shadow-xs"
      } ${className}`}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <FiSun className="w-4 h-4 transition-transform hover:rotate-45" />
      ) : (
        <FiMoon className="w-4 h-4 transition-transform hover:-rotate-12 text-slate-700" />
      )}
    </button>
  );
}
