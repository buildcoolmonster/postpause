const platforms = {
  youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook",
  x: "X", linkedin: "LinkedIn", threads: "Threads", pinterest: "Pinterest",
};

function failed(name, status) {
  if (status === 401 || status === 403) {
    return { status: 502, error: "MuAPI denied access. Ask the administrator to check the API key and permissions." };
  }
  if ([404, 405, 501].includes(status)) {
    return { status: 502, error: "MuAPI could not find a connection endpoint for " + name + ". Try another platform." };
  }
  if (status === 429) return { status, error: "Too many connection attempts. Please wait and retry." };
  if (status === 400 || status === 422) {
    return { status: 502, error: "MuAPI rejected the " + name + " request. Check the configured app URL and redirect settings." };
  }
  return { status: 502, error: "Could not get a sign-in link for " + name + " from MuAPI. Please retry." };
}

async function requestLink(endpoint, options) {
  const response = await fetch(endpoint, { ...options, redirect: "manual", signal: AbortSignal.timeout(10000) });
  let url;
  if (response.ok) url = (await response.json().catch(() => null))?.url;
  else if ([301, 302, 303, 307, 308].includes(response.status)) url = response.headers.get("location");
  if (typeof url === "string" && URL.canParse(url) && new URL(url).protocol === "https:") return { url };
  return { status: response.status };
}

export async function connectSocial({ platform, email, accountName, apiKey, redirect, owner }) {
  const key = typeof platform === "string" ? platform.toLowerCase() : "";
  const id = ["x_twitter", "twitter"].includes(key) ? "x" : key;
  if (!Object.hasOwn(platforms, id)) return { status: 400, error: "Unsupported platform" };
  const headers = { "x-api-key": apiKey };
  try {
    let result = await requestLink("https://api.muapi.ai/api/v1/social/" + id + "/connect-url", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ external_user_id: email, redirect_to: redirect }),
    });
    if (result.url) return result;
    console.warn("[MUAPI_CONNECT]", id, "individual", result.status);
    if (owner && ![401, 403, 429].includes(result.status)) {
      const params = new URLSearchParams({
        account_name: accountName || platforms[id] + " Account", redirect_to: redirect,
      });
      result = await requestLink("https://muapi.ai/api/social/" + id + "/connect?" + params, { headers });
      if (result.url) return result;
      console.warn("[MUAPI_CONNECT]", id, "owner", result.status);
    }
    return failed(platforms[id], result.status);
  } catch (error) {
    const timeout = error.name === "TimeoutError";
    console.warn("[MUAPI_CONNECT]", id, timeout ? "timeout" : "network failure");
    return { status: timeout ? 504 : 502, error: timeout
      ? "MuAPI took too long to respond. Please retry."
      : "Could not reach MuAPI. Please retry shortly." };
  }
}
