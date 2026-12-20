"use client";

import { APP_NAME } from "@/lib/brand";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useSession, signIn, signOut } from "@/lib/session-client";
import {
  FiCalendar,
  FiBarChart2,
  FiCpu,
  FiShare2,
  FiImage,
  FiCreditCard,
  FiSearch,
  FiPlus,
  FiLogOut,
  FiMenu,
  FiChevronRight,
  FiX,
  FiDollarSign,
} from "react-icons/fi";
import ThemeToggle from "@/components/ThemeToggle";

// Crisp white rounded mark with cobalt-blue PostPause pause bars
export const StudioBrandLogo = ({ className = "size-8" }) => (
  <span
    aria-hidden="true"
    className={`inline-flex shrink-0 items-center justify-center gap-[3px] rounded-[10px] bg-white shadow-sm shadow-black/15 ${className}`}
  >
    <span className="h-[46%] w-[13%] rounded-full bg-[#3451e5]" />
    <span className="h-[46%] w-[13%] rounded-full bg-[#3451e5]" />
  </span>
);

// Circular cobalt-blue Liquid Glass brand emblem for the desktop top navbar
const TopBrandOrb = ({ className = "size-10" }) => (
  <span
    aria-hidden="true"
    className={`relative inline-flex shrink-0 items-center justify-center gap-[3.5px] rounded-full border border-white/40 bg-gradient-to-br from-[#5a78ff] via-[#3451e5] to-[#1d33a8] shadow-[0_6px_18px_-6px_rgba(52,81,229,0.65),inset_0_1.5px_0_rgba(255,255,255,0.52)] ${className}`}
  >
    <span className="h-[40%] w-[11%] rounded-full bg-white shadow-xs" />
    <span className="h-[40%] w-[11%] rounded-full bg-white shadow-xs" />
  </span>
);

function MenuDialog({ label, className, onDismiss, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onCancel={onDismiss}
      onClick={event => {
        if (event.target === ref.current) onDismiss();
      }}
    >
      {children}
    </dialog>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const reduceMotion = useReducedMotion();
  const [mobileMenuPath, setMobileMenuPath] = useState(null);
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const mobileMenuOpen = mobileMenuPath === pathname;
  const closeMobileMenu = () => setMobileMenuPath(null);

  // Fetch connected channels for top bar badge & mobile drawer counter
  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    fetch("/api/social/accounts")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setConnectedAccounts(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [status, pathname]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  const getPageTitle = () => {
    if (pathname === "/") return "Calendar";
    if (pathname.startsWith("/analytics")) return "Analytics";
    if (pathname.startsWith("/agents")) return "AI Agent";
    if (pathname.startsWith("/integrations")) return "Channels";
    if (pathname.startsWith("/media")) return "Media Library";
    if (pathname.startsWith("/gallery")) return "Published Gallery";
    if (pathname.startsWith("/pricing")) return "Pricing";
    if (pathname.startsWith("/login")) return "Sign In";
    if (pathname.startsWith("/signup")) return "Sign Up";
    return `${APP_NAME} Studio`;
  };

  const handleCreatePost = () => {
    closeMobileMenu();
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("open-composer", { detail: { withAi: false } }));
    } else {
      router.push("/?compose=true");
    }
  };

  const handleSearchClick = () => {
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("toggle-calendar-search"));
    } else {
      router.push("/?search=true");
    }
  };

  const credits = session?.user?.credits ?? 0;
  const workspaceName = session?.user?.name || `${APP_NAME} Studio`;
  const workspaceInitial = workspaceName.charAt(0).toUpperCase() || "P";

  // Strictly the 6 existing routes
  const navItems = [
    { href: "/", label: "Calendar", Icon: FiCalendar, active: pathname === "/" },
    {
      href: "/analytics",
      label: "Analytics",
      Icon: FiBarChart2,
      active: pathname.startsWith("/analytics"),
    },
    {
      href: "/agents",
      label: "AI Agent",
      Icon: FiCpu,
      active: pathname.startsWith("/agents"),
    },
    {
      href: "/integrations",
      label: "Channels",
      Icon: FiShare2,
      active: pathname.startsWith("/integrations"),
      badge: connectedAccounts.length > 0 ? connectedAccounts.length : null,
    },
    {
      href: "/media",
      label: "Media",
      Icon: FiImage,
      active: pathname.startsWith("/media"),
    },
    {
      href: "/pricing",
      label: "Pricing",
      Icon: FiCreditCard,
      active: pathname.startsWith("/pricing"),
      badge: credits,
    },
  ];

  return (
    <div className="liquid-canvas fixed inset-0 flex h-full w-full flex-col overflow-hidden font-sans text-zinc-900 transition-colors duration-200 dark:text-white">
      {mobileMenuOpen && (
        <MenuDialog label="Mobile navigation" onDismiss={closeMobileMenu} className="menu-dialog m-0 h-full max-h-none w-[min(88vw,320px)] bg-transparent p-2">
          <div className="liquid-glass-sidebar flex h-full flex-col overflow-y-auto rounded-3xl p-3 text-white">
            <div className="flex items-center justify-between gap-3 px-2 py-3">
              <Link href="/" onClick={closeMobileMenu} className="flex items-center gap-2.5 font-bold tracking-tight">
                <StudioBrandLogo /> {APP_NAME}
              </Link>
              <button type="button" onClick={closeMobileMenu} aria-label="Close navigation" className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20"><FiX /></button>
            </div>
            <nav className="mt-3 flex flex-1 flex-col gap-1" aria-label="Workspace">
              {navItems.map(({ href, label, Icon, active, badge }) => (
                <Link key={href} href={href} onClick={closeMobileMenu} aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm font-medium transition-colors ${active ? "liquid-glass-nav-active" : "text-blue-100 hover:bg-white/10"}`}>
                  <Icon className="size-[17px]" />{label}
                  {badge != null && <span className="ml-auto rounded-full bg-white/10 px-2 py-1 text-[11px] tabular-nums">{badge}{href === "/pricing" ? " credits" : ""}</span>}
                </Link>
              ))}
            </nav>
            <button type="button" onClick={() => { closeMobileMenu(); setProfileDropdownOpen(true); }}
              aria-label="Open account menu" aria-haspopup="dialog"
              className="mt-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 text-left hover:bg-white/15">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-semibold">{workspaceInitial}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{workspaceName}</span>
                <span className="block truncate text-xs text-blue-200">{session?.user?.email}</span>
              </span>
              <FiChevronRight aria-hidden="true" />
            </button>
          </div>
        </MenuDialog>
      )}

      {/* Main Frame */}
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-transparent transition-colors duration-200">
        {/* Desktop & Large Tablet Floating Top Navbar (md and up) */}
        <header className="liquid-glass-topbar hidden h-[64px] shrink-0 items-center justify-between gap-3 px-4 transition-colors duration-200 md:flex lg:gap-4 lg:px-5">
          {/* Left: Circular Brand Orb + Wordmark + Floating Pill Nav Capsule */}
          <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
            <Link
              href="/"
              title={APP_NAME}
              aria-label={`${APP_NAME} home`}
              className="flex shrink-0 items-center gap-2 transition-opacity duration-150 hover:opacity-90"
            >
              <TopBrandOrb className="size-9 lg:size-10" />
              <span className="hidden text-[14px] font-bold tracking-tight text-[#0f1e47] xl:inline dark:text-white">
                {APP_NAME}
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="liquid-glass-nav-capsule relative flex h-10 min-w-0 items-stretch gap-0.5 rounded-full p-1 lg:h-11"
            >
              {navItems.map(({ href, label, Icon, active, badge }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  title={
                    badge !== null && badge !== undefined
                      ? `${label} (${badge})`
                      : label
                  }
                  className={`relative flex h-full shrink-0 items-center justify-center rounded-full px-2 text-[12.5px] leading-none whitespace-nowrap transition-colors duration-150 min-[880px]:px-3 lg:px-3.5 lg:text-[13px] ${
                    active
                      ? "font-semibold text-white"
                      : "font-medium text-[#475878] hover:text-[#3451e5] dark:text-[#a8bae0] dark:hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="postpause-topnav-active-pill"
                      aria-hidden="true"
                      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36, mass: 0.8 }}
                      className="liquid-glass-nav-active absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className="hidden size-[14px] shrink-0 xl:block" />
                    <span>{label}</span>
                  </span>
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Inline Search + Utility Pill Cluster + Primary CTA */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Wide Inline Search Trigger (xl+) */}
            <button
              type="button"
              onClick={handleSearchClick}
              className="liquid-glass-nav-capsule hidden h-10 w-[188px] cursor-pointer items-center gap-2 rounded-full px-4 text-left text-[12.5px] text-[#55678a] transition-colors hover:text-[#0f1e47] lg:h-11 xl:flex 2xl:w-[224px] dark:text-[#a6b8dd] dark:hover:text-white"
              title="Search posts"
              aria-label="Search posts"
            >
              <FiSearch className="size-3.5 shrink-0 opacity-80" />
              <span className="truncate">Search posts…</span>
            </button>

            {/* Compact Search Icon Button (md to xl) */}
            <button
              type="button"
              onClick={handleSearchClick}
              className="liquid-glass-nav-capsule flex size-10 cursor-pointer items-center justify-center rounded-full text-[#475878] transition-colors hover:text-[#3451e5] lg:size-11 xl:hidden dark:text-[#b4c3e2] dark:hover:text-white"
              title="Search posts"
              aria-label="Search posts"
            >
              <FiSearch className="size-4" />
            </button>

            {/* Create Post Primary Pill */}
            <button
              type="button"
              onClick={handleCreatePost}
              title="New Item"
              aria-label="New Item"
              className="liquid-glass-btn-primary flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium lg:h-11 lg:px-4"
            >
              <FiPlus className="size-3.5 shrink-0" />
              <span className="hidden whitespace-nowrap lg:inline">New Item</span>
            </button>

            {/* Right Utility Pill Cluster (Channels + Theme + Account Avatar) */}
            <div className="liquid-glass-nav-capsule flex h-10 items-center gap-0.5 rounded-full p-1 lg:h-11">
              <Link
                href="/integrations"
                className="relative flex size-8 items-center justify-center rounded-full text-[#475878] transition-colors hover:bg-[#3451e5]/10 hover:text-[#3451e5] lg:size-9 dark:text-[#b4c3e2] dark:hover:bg-white/10 dark:hover:text-white"
                title={`Connected channels (${connectedAccounts.length})`}
                aria-label="Connected channels"
              >
                <FiShare2 className="size-[15px]" />
                {connectedAccounts.length > 0 && (
                  <span className="absolute top-1 right-1 size-1.5 rounded-full bg-emerald-500 ring-2 ring-white/90 dark:ring-[#161c2c]" />
                )}
              </Link>

              <ThemeToggle variant="circle" />

              <button
                type="button"
                onClick={() =>
                  status === "authenticated"
                    ? setProfileDropdownOpen((prev) => !prev)
                    : signIn()
                }
                aria-label={status === "authenticated" ? "Open account menu" : "Sign In"}
                aria-expanded={profileDropdownOpen}
                aria-haspopup="dialog"
                title={session?.user?.email || workspaceName}
                className="ml-0.5 flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#4f6df9] to-[#3451e5] text-[12px] font-bold text-white shadow-sm ring-2 ring-white/85 transition-transform hover:scale-[1.04] active:scale-[0.97] lg:size-9 dark:ring-white/20"
              >
                {session?.user?.image ? (
                  <img
                    src={session.user.image}
                    alt="User avatar"
                    className="size-full object-cover"
                  />
                ) : (
                  workspaceInitial
                )}
              </button>
            </div>
          </div>
        </header>

        <header className="flex h-[60px] shrink-0 items-center gap-2 px-2 min-[360px]:gap-3 min-[360px]:px-3 md:hidden">
          <button type="button" onClick={() => setMobileMenuPath(pathname)}
            className="liquid-glass-nav-capsule grid size-10 shrink-0 place-items-center rounded-full"
            aria-label="Open navigation" aria-expanded={mobileMenuOpen} aria-haspopup="dialog">
            <FiMenu />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">{getPageTitle()}</h1>
          <div className="liquid-glass-nav-capsule flex shrink-0 items-center gap-1 rounded-full px-1">
            <button type="button" onClick={handleSearchClick} className="grid size-10 place-items-center rounded-full" aria-label="Search posts">
              <FiSearch />
            </button>
            <ThemeToggle variant="circle" className="mr-1" />
          </div>
          <button type="button" aria-label="New Item" onClick={handleCreatePost}
            className="liquid-glass-btn-primary grid size-10 shrink-0 place-items-center rounded-full">
            <FiPlus className="size-5" />
          </button>
        </header>

        {/* Main Workspace Body */}
        <main className="scrollbar-subtle min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-transparent transition-colors duration-200">
          {children}
        </main>
      </div>

      {/* Floating Account / Profile Popover */}
      {status === "authenticated" && profileDropdownOpen && (
        <MenuDialog label="Account" className="menu-dialog m-auto mb-3 w-[calc(100%-1.5rem)] max-w-sm bg-transparent md:mt-[68px] md:mr-4 md:mb-auto md:w-80" onDismiss={() => setProfileDropdownOpen(false)}>
          <div className="liquid-glass-modal glass-enter flex max-h-[calc(100dvh-90px)] flex-col gap-3.5 overflow-y-auto rounded-3xl p-4 text-zinc-900 dark:text-white">
            {/* User Header */}
            <div className="flex items-center gap-3 border-b border-[#eceef0] pb-3 dark:border-[#282727]">
              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#4f6df9] to-[#3451e5] text-sm font-bold text-white shadow-sm shadow-[#3451e5]/25">
                {session?.user?.image ? (
                  <img
                    src={session.user.image}
                    alt="User avatar"
                    className="size-full object-cover"
                  />
                ) : (
                  workspaceInitial
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                  {session?.user?.name || "Creator"}
                </p>
                <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                  {session?.user?.email}
                </p>
              </div>
              <button type="button" aria-label="Close account menu" onClick={() => setProfileDropdownOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-primary/10"><FiX /></button>
            </div>

            {/* Credits Card */}
            <div className="flex items-center justify-between liquid-glass-pill rounded-2xl p-3">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-lg bg-[#eef3ff] text-xs text-[#3451e5] dark:bg-blue-500/15 dark:text-blue-400">
                  <FiDollarSign />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] leading-none font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                    Credits
                  </span>
                  <span className="font-mono text-sm leading-tight font-bold text-zinc-900 dark:text-white">
                    {credits} Available
                  </span>
                </div>
              </div>
              <Link
                href="/pricing"
                onClick={() => setProfileDropdownOpen(false)}
                className="liquid-glass-btn-primary rounded-full px-3 py-2 text-xs font-medium"
              >
                Top Up
              </Link>
            </div>

            {/* Theme Row */}
            <div className="flex items-center justify-between px-3">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Appearance
              </span>
              <ThemeToggle />
            </div>

            {/* Quick Links */}
            <div className="flex flex-col gap-0.5">
              <Link
                href="/integrations"
                onClick={() => setProfileDropdownOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-[#252424] dark:hover:text-white"
              >
                <FiShare2 className="text-[#3451e5] dark:text-blue-400" />
                <span>Connected Channels</span>
              </Link>
              <Link
                href="/media"
                onClick={() => setProfileDropdownOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-[#252424] dark:hover:text-white"
              >
                <FiImage className="text-[#3451e5] dark:text-blue-400" />
                <span>Media Library</span>
              </Link>
              <Link
                href="/pricing"
                onClick={() => setProfileDropdownOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-[#252424] dark:hover:text-white"
              >
                <FiCreditCard className="text-[#3451e5] dark:text-blue-400" />
                <span>Pricing Plans</span>
              </Link>
            </div>

            {/* Sign Out */}
            <div className="border-t border-[#eceef0] pt-2 dark:border-[#282727]">
              <button
                type="button"
                onClick={() => {
                  setProfileDropdownOpen(false);
                  signOut();
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <FiLogOut className="size-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </MenuDialog>
      )}
    </div>
  );
}
