// Calendar-only entries never go to the publishing provider.
export const CALENDAR_ONLY = "calendar";

export function hasPostText({ title, description }) {
  return [title, description].some(value => typeof value === "string" && value.trim().length > 0);
}

// Use the same fallback rules for validation, preview and persistence.
export function resolvePostContent(base, platform) {
  const overrides = base.platformOverrides;
  const override = overrides?.[platform] ?? (platform === "x_twitter" ? overrides?.x : null);
  const field = key => {
    const value = override?.[key];
    if (typeof value === "string" && value.trim()) return value;
    return typeof base[key] === "string" ? base[key] : "";
  };
  return {
    title: field("title"),
    description: field("description"),
    tags: field("tags"),
    mediaUrl: field("mediaUrl").trim(),
  };
}
