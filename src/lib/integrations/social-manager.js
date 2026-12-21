/**
 * Social Media Integrations Manager
 * Central registry and dispatcher for all supported social platforms.
 */

export const PLATFORMS_CONFIG = {
  youtube: {
    key: "youtube",
    platformId: 1,
    name: "YouTube",
    category: "Video",
    charLimit: 5000,
    mediaTypes: ["video"],
    defaultPrivacy: "public",
    privacyOptions: ["public", "unlisted", "private"],
    hasTags: true,
    hasCategories: true,
    color: "text-red-500",
    bgColor: "bg-red-500/10 border-red-500/30 text-red-400",
    description: "Publish videos directly to your YouTube channel with custom tags and thumbnails."
  },
  tiktok: {
    key: "tiktok",
    platformId: 2,
    name: "TikTok",
    category: "Short Video",
    charLimit: 2200,
    mediaTypes: ["video"],
    defaultPrivacy: "PUBLIC_TO_EVERYONE",
    privacyOptions: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"],
    hasTags: true,
    hasDuetStitch: true,
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10 border-cyan-400/30 text-cyan-400",
    description: "Upload vertical short videos to TikTok with caption and stitch controls."
  },
  instagram: {
    key: "instagram",
    platformId: 3,
    name: "Instagram",
    category: "Visual",
    charLimit: 2200,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public"],
    hasTags: true,
    color: "text-pink-500",
    bgColor: "bg-pink-500/10 border-pink-500/30 text-pink-400",
    description: "Publish Reels, Carousels, and photos to Instagram Business or Creator accounts."
  },
  x_twitter: {
    key: "x_twitter",
    platformId: 4,
    name: "X (Twitter)",
    category: "Microblogging",
    charLimit: 280,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public"],
    hasTags: true,
    color: "text-sky-400",
    bgColor: "bg-sky-500/10 border-sky-400/30 text-sky-400",
    description: "Post tweets, threads, photos, and videos to X with real-time engagement."
  },
  facebook: {
    key: "facebook",
    platformId: 5,
    name: "Facebook",
    category: "Social Network",
    charLimit: 63206,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public", "friends", "only_me"],
    hasTags: true,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10 border-blue-500/30 text-blue-400",
    description: "Publish posts, photos, and Reels to Facebook Pages and Groups."
  },
  linkedin: {
    key: "linkedin",
    platformId: 6,
    name: "LinkedIn",
    category: "Professional",
    charLimit: 3000,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public", "connections"],
    hasTags: true,
    color: "text-blue-400",
    bgColor: "bg-blue-400/10 border-blue-400/30 text-blue-300",
    description: "Share professional updates, media, and articles to LinkedIn personal profiles or company pages."
  },
  threads: {
    key: "threads",
    platformId: 7,
    name: "Threads",
    category: "Microblogging",
    charLimit: 500,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public"],
    hasTags: true,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10 border-purple-400/30 text-purple-300",
    description: "Share ideas, discussions, photos, and video updates to Meta Threads."
  },
  pinterest: {
    key: "pinterest",
    platformId: 8,
    name: "Pinterest",
    category: "Inspiration",
    charLimit: 500,
    mediaTypes: ["image", "video"],
    defaultPrivacy: "public",
    privacyOptions: ["public"],
    hasTags: true,
    hasDestinationLink: true,
    color: "text-rose-500",
    bgColor: "bg-rose-500/10 border-rose-500/30 text-rose-400",
    description: "Publish visual Pins with titles, descriptions, and destination URLs to Pinterest boards."
  }
};

export const EXTERNAL_ACCOUNTS = "https://api.muapi.ai/api/v1/social/ext/accounts";
export const OWNER_ACCOUNTS = "https://muapi.ai/api/social/accounts";

function platformKey(name) {
  const key = name?.toLowerCase();
  return key === "x" || key === "twitter" ? "x_twitter" : key;
}

// Never trust a client-supplied account ID or expose provider credentials.
export async function listAccounts(email, apiKey, includeOwner = false) {
  if (!email || !apiKey) return [];
  const accounts = new Map();
  const sources = [EXTERNAL_ACCOUNTS + "?external_user_id=" + encodeURIComponent(email)];
  if (includeOwner) sources.push(OWNER_ACCOUNTS);
  const results = await Promise.allSettled(sources.map(async url => {
    const res = await fetch(url, {
      headers: { "x-api-key": apiKey }, cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error("Account lookup failed");
    return res.json();
  }));

  for (const [index, result] of results.entries()) {
    if (result.status !== "fulfilled" || !Array.isArray(result.value)) continue;
    for (const account of result.value) {
      if (account.external_user_id && account.external_user_id !== email) continue;
      if (account.connected === false) continue;
      const id = Number(account.id);
      const platform = platformKey(account.platform_name);
      const info = PLATFORMS_CONFIG[platform];
      if (!info?.platformId || !Number.isSafeInteger(id) || id <= 0 || accounts.has(id)) continue;
      accounts.set(id, {
        id, platform: info.platformId, platform_name: platform,
        account_name: account.account_name || info.name + " Account",
        platform_user_id: account.platform_user_id, connected_at: account.connected_at,
        ownerManaged: index === 1,
      });
    }
  }
  if (results.every(r => r.status === "rejected")) throw new Error("Account lookup failed");
  return [...accounts.values()];
}

export function publishingAccount(accounts, post) {
  return accounts.find(account => account.id === post.accountId &&
    account.platform_name === platformKey(post.platform));
}
