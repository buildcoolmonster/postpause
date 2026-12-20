import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import config from "@/lib/config";

const PLATFORM_NAMES = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  x_twitter: "X (Twitter)",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  threads: "Threads",
  pinterest: "Pinterest",
};

function parseProposals(rawOutput, activeChannels) {
  let postProposal = null;
  let postProposals = [];
  let cleanedReply = rawOutput;

  const jsonMatch = rawOutput.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch && jsonMatch[1]) {
    try {
      const parsedJson = JSON.parse(jsonMatch[1]);
      const normalizeProposal = (item) => ({
        platforms:
          Array.isArray(item.platforms) && item.platforms.length > 0
            ? item.platforms
            : activeChannels.length > 0
            ? activeChannels
            : ["youtube"],
        title: item.title || "",
        description: item.description || "",
        tags: item.tags || "",
      });

      if (Array.isArray(parsedJson) && parsedJson.length > 0) {
        postProposals = parsedJson.map(normalizeProposal);
        postProposal = postProposals[0];
        cleanedReply = rawOutput.replace(/```(?:json)?\s*[\s\S]*?\s*```/g, "").trim();
      } else if (
        parsedJson &&
        (parsedJson.action === "schedule_post" || parsedJson.title || parsedJson.description)
      ) {
        postProposal = normalizeProposal(parsedJson);
        postProposals = [postProposal];
        cleanedReply = rawOutput.replace(/```(?:json)?\s*[\s\S]*?\s*```/g, "").trim();
      }
    } catch (err) {
      console.warn("[Agent JSON parse warning]:", err.message);
    }
  }

  return {
    cleanedReply: cleanedReply || rawOutput,
    postProposal,
    postProposals,
  };
}

function splitIntoChunks(text, targetWords = 3) {
  const tokens = text.match(/\S+\s*|\n+/g) || [text];
  const chunks = [];
  for (let i = 0; i < tokens.length; i += targetWords) {
    chunks.push(tokens.slice(i, i + targetWords).join(""));
  }
  return chunks;
}

function waitAbortable(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

async function runMuApiGeneration({ apiKey, message, systemPrompt, signal, onStatus }) {
  onStatus?.("Submitting request...");
  const submitRes = await fetch("https://api.muapi.ai/api/v1/gpt-5-mini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      prompt: message.trim(),
      system_prompt: systemPrompt,
    }),
    signal,
  });

  if (!submitRes.ok) {
    const errText = await submitRes.text().catch(() => "");
    console.error("[MuAPI Agent Error]:", submitRes.status, errText);
    const err = new Error(`AI agent submission failed: ${errText || submitRes.statusText}`);
    err.status = submitRes.status;
    throw err;
  }

  const submitData = await submitRes.json();
  const requestId = submitData.request_id || submitData.id;
  if (!requestId) {
    const err = new Error("No request ID returned from AI provider.");
    err.status = 502;
    throw err;
  }

  onStatus?.("Thinking...");
  const maxAttempts = 30;
  let attempts = 0;
  let rawOutput = null;

  while (attempts < maxAttempts) {
    if (signal?.aborted) {
      const err = new Error("Generation cancelled.");
      err.name = "AbortError";
      throw err;
    }

    await waitAbortable(1400, signal);
    if (signal?.aborted) {
      const err = new Error("Generation cancelled.");
      err.name = "AbortError";
      throw err;
    }

    attempts++;
    if (attempts === 3) onStatus?.("Drafting tailored copy...");
    if (attempts === 7) onStatus?.("Refining hooks & hashtags...");

    try {
      const pollRes = await fetch(`https://api.muapi.ai/api/v1/predictions/${requestId}/result`, {
        headers: { "x-api-key": apiKey },
        signal,
      });

      if (pollRes.ok) {
        const pollData = await pollRes.json();
        if (pollData.status === "completed" || pollData.status === "succeeded") {
          if (Array.isArray(pollData.outputs) && pollData.outputs.length > 0) {
            rawOutput = pollData.outputs[0];
          } else if (pollData.output) {
            rawOutput =
              typeof pollData.output === "string"
                ? pollData.output
                : JSON.stringify(pollData.output);
          } else if (pollData.result) {
            rawOutput =
              typeof pollData.result === "string"
                ? pollData.result
                : JSON.stringify(pollData.result);
          }
          break;
        } else if (pollData.status === "failed") {
          throw new Error(pollData.error || "Agent generation failed during processing.");
        }
      }
    } catch (pollErr) {
      if (pollErr.name === "AbortError") throw pollErr;
      console.warn(`[MuAPI Agent Poll Attempt ${attempts} Error]:`, pollErr.message);
    }
  }

  if (!rawOutput) {
    const err = new Error("AI agent request timed out. Please try again.");
    err.status = 504;
    throw err;
  }

  return rawOutput;
}

export async function POST(req) {
  try {
    const session = await getVerifiedSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    let {
      message,
      messages = [],
      history = [],
      selectedChannels = [],
      targetChannels = [],
      threadId,
      stream = false,
    } = body;

    const activeChannels =
      Array.isArray(selectedChannels) && selectedChannels.length > 0
        ? selectedChannels
        : Array.isArray(targetChannels)
        ? targetChannels
        : [];

    if (!message && Array.isArray(messages) && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      message = lastMsg?.content || "";
      if (!history || history.length === 0) {
        history = messages.slice(0, -1);
      }
    }

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Message content cannot be empty." }, { status: 400 });
    }

    const apiKey = config.ai.apiKey;
    if (!apiKey) {
      return NextResponse.json(
        { error: "MuAPI API key is not configured. Please set MUAPIAPP_API_KEY in your environment." },
        { status: 500 }
      );
    }

    const channelNames = activeChannels.map((k) => PLATFORM_NAMES[k] || k).join(", ");
    const channelContext = channelNames
      ? `Active Target Channels: ${channelNames}`
      : "Target Channels: All connected social channels";

    const formattedHistory = (history || [])
      .slice(-10)
      .map((item) => {
        const roleName = item.role === "user" ? "User" : "Agent";
        const content =
          typeof item.content === "string"
            ? item.content.length > 800
              ? item.content.slice(0, 800) + "..."
              : item.content
            : "";
        return `${roleName}: ${content}`;
      })
      .join("\n\n");

    const systemPrompt = `You are an elite, highly creative AI Social Media Manager & Marketing Agent for this workspace.
You help creators, founders, and businesses craft viral, high-converting social media content, build multi-channel campaigns, and schedule posts.

${channelContext}

CAPABILITIES & RESPONSIBILITIES:
1. Brainstorm and write platform-tailored social copy (hooks, captions, descriptions, hashtags) respecting each platform's character limits and style (e.g. 280 chars for X, descriptions and tags for YouTube, punchy text for TikTok/Instagram).
2. Remember all context, tone, previous discussion, and brand guidelines shared during this conversation.
3. When the user asks you to write, create, or schedule a post, provide the conversational explanation AND ALSO include a JSON block marked with \`\`\`json containing the structured post data so the user can schedule it in 1-click.

STRUCTURED POST FORMAT:
When suggesting a post ready for scheduling, include:
\`\`\`json
{
  "action": "schedule_post",
  "platforms": ${JSON.stringify(activeChannels.length > 0 ? activeChannels : ["youtube"])},
  "title": "A captivating, clickable title or headline",
  "description": "The complete post text, formatted with clean line breaks and emojis",
  "tags": "relevant, comma, separated, hashtags"
}
\`\`\`

PREVIOUS CONVERSATION HISTORY (Remember these past messages):
${formattedHistory ? formattedHistory : "None (this is the start of the conversation)"}
`;

    // Streaming SSE Mode (ReadableStream)
    if (stream) {
      const encoder = new TextEncoder();

      const readable = new ReadableStream({
        async start(controller) {
          const sendEvent = (payload) => {
            if (req.signal?.aborted) return;
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
            } catch {
              // Stream already closed by client
            }
          };

          try {
            const rawOutput = await runMuApiGeneration({
              apiKey,
              message,
              systemPrompt,
              signal: req.signal,
              onStatus: (text) => sendEvent({ type: "status", text }),
            });

            const { cleanedReply, postProposal, postProposals } = parseProposals(
              rawOutput,
              activeChannels
            );

            // Emit progressive word-boundary chunks for smooth streaming UX
            const chunks = splitIntoChunks(cleanedReply, 3);
            for (const chunk of chunks) {
              if (req.signal?.aborted) break;
              sendEvent({ type: "delta", text: chunk });
              await waitAbortable(22, req.signal);
            }

            if (postProposals.length > 0) {
              sendEvent({ type: "proposals", postProposal, postProposals });
            }

            sendEvent({ type: "done", threadId });
          } catch (err) {
            if (err.name !== "AbortError") {
              sendEvent({
                type: "error",
                error: err.message || "An unexpected error occurred in the Agent.",
              });
            }
          } finally {
            try {
              controller.close();
            } catch {
              // Already closed
            }
          }
        },
      });

      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    // Legacy non-streaming JSON fallback
    const rawOutput = await runMuApiGeneration({
      apiKey,
      message,
      systemPrompt,
      signal: req.signal,
    });
    const { cleanedReply, postProposal, postProposals } = parseProposals(rawOutput, activeChannels);

    return NextResponse.json({
      success: true,
      reply: cleanedReply,
      postProposal,
      postProposals,
      threadId,
    });
  } catch (error) {
    console.error("[AGENT_CHAT_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred in the Agent." },
      { status: error.status || 500 }
    );
  }
}
