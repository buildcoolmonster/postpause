// Build the provider payload independently of credentials and network access.
export function buildPublishRequest(platform, payload) {
  const plat = (platform || "").toLowerCase().replace("x_twitter", "x").replace("twitter", "x");

  const endpointMap = {
    youtube: "https://api.muapi.ai/api/v1/youtube-publish",
    tiktok: "https://api.muapi.ai/api/v1/tiktok-publish",
    instagram: "https://api.muapi.ai/api/v1/instagram-publish",
    x: "https://api.muapi.ai/api/v1/x-publish",
    facebook: "https://api.muapi.ai/api/v1/facebook-publish",
    linkedin: "https://api.muapi.ai/api/v1/linkedin-publish",
    threads: "https://api.muapi.ai/api/v1/threads-publish",
    pinterest: "https://api.muapi.ai/api/v1/pinterest-publish",
  };

  const endpoint = endpointMap[plat];
  if (typeof endpoint !== "string") throw new Error("Unsupported publishing channel.");

  const captionText = [
    payload.title,
    payload.description,
    payload.tags ? payload.tags.split(",").map(t => t.trim().startsWith("#") ? t.trim() : `#${t.trim()}`).join(" ") : ""
  ].filter(Boolean).join("\n\n");

  const bodyData = {
    account_id: parseInt(payload.accountId),
    ...(payload.mediaUrl && { media_url: payload.mediaUrl })
  };

  if (plat === "youtube") {
    bodyData.title = payload.title || "Untitled Video";
    bodyData.description = payload.description || "";
    bodyData.tags = payload.tags ? payload.tags.split(",").map(t => t.trim()) : [];
    bodyData.privacy = payload.privacy || "public";
    if (payload.categoryId) bodyData.category_id = payload.categoryId;
    bodyData.made_for_kids = payload.madeForKids || false;
  } else if (plat === "tiktok") {
    bodyData.title = payload.title || captionText;
    bodyData.privacy_level = payload.privacy || "PUBLIC_TO_EVERYONE";
    bodyData.disable_comment = payload.disableComment || false;
    bodyData.disable_duet = payload.disableDuet || false;
    bodyData.disable_stitch = payload.disableStitch || false;
  } else if (plat === "instagram") {
    bodyData.caption = captionText;
    bodyData.placement = "reels";
    bodyData.share_to_feed = true;
  } else if (plat === "x") {
    bodyData.caption = captionText.substring(0, 280);
    bodyData.reply_settings = "everyone";
  } else if (plat === "facebook") {
    bodyData.caption = captionText;
    bodyData.placement = "timeline";
  } else if (plat === "linkedin") {
    bodyData.caption = captionText;
  } else if (plat === "threads") {
    bodyData.caption = captionText.substring(0, 500);
    bodyData.placement = "timeline";
  } else if (plat === "pinterest") {
    bodyData.title = payload.title || "Untitled Pin";
    bodyData.caption = payload.description || captionText;
  }

  return { endpoint, body: bodyData };
}
