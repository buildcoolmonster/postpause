import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserService } from "@/lib/services/user";
import config from "@/lib/config";
import { DemoStore } from "@/lib/demo-store";
import { submitPost } from "@/lib/publish-post";
import { resolvePostContent, hasPostText, CALENDAR_ONLY } from "@/lib/post-content";

// GET: List posts + Process Due Posts + Poll Status
export async function GET(req) {
  try {
    const session = await getVerifiedSession();
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = session.user.id;

    if (!process.env.DATABASE_URL) {
      return NextResponse.json(DemoStore.getPosts().filter(post => post.userId === userId));
    }
    let posts = await prisma.scheduledPost.findMany({
      where: { userId },
      orderBy: { scheduledAt: "desc" }
    });

    const now = new Date();
    let dbUpdated = false;

    // 2. Trigger Due Scheduled Posts
    const duePosts = posts.filter(p => p.platform !== CALENDAR_ONLY && p.status === "scheduled" && new Date(p.scheduledAt) <= now);

    for (const post of duePosts) {
      // Overlapping calendar requests must not submit the same scheduled post twice.
      const claim = await prisma.scheduledPost.updateMany({
        where: { id: post.id, status: "scheduled", updatedAt: post.updatedAt },
        data: { status: "processing", requestId: null },
      });
      if (!claim.count) continue;
      try {
        if (!hasPostText(post)) throw new Error("Add a title or caption before publishing.");
        const data = await submitPost(post);
        await prisma.scheduledPost.update({ where: { id: post.id }, data });
        dbUpdated = true;
      } catch (err) {
        console.error(`Failed to trigger due post ${post.id}:`, err);

        // Set post to failed
        await prisma.scheduledPost.update({
          where: { id: post.id },
          data: {
            status: "failed",
            error: err.message || "Failed to trigger scheduled post"
          }
        });
        dbUpdated = true;
      }
    }

    // 3. Poll Processing Posts
    const processingPosts = posts.filter(p => p.status === "processing" && p.requestId);
    for (const post of processingPosts) {
      try {
        const apiKey = config.ai.apiKey;
        const res = await fetch(`https://api.muapi.ai/api/v1/predictions/${post.requestId}/result`, {
          headers: { "x-api-key": apiKey }
        });

        if (res.ok) {
          const result = await res.json();
          const status = result.status || result.state;

          if (status === "completed" || status === "succeeded") {
            const output = result.output || (Array.isArray(result.outputs) ? result.outputs[0] : null) || {};
            const publishedUrl = output.url || output.x_url || output.instagram_url || output.facebook_url || output.linkedin_url || output.threads_url || output.pinterest_url || (output.publish_id ? `https://${post.platform}.com/post/${output.publish_id}` : null);

            await prisma.scheduledPost.update({
              where: { id: post.id },
              data: {
                status: "completed",
                publishedUrl
              }
            });
            dbUpdated = true;
          } else if (status === "failed") {
            const errorMsg = result.error || "Publishing failed";
            await prisma.scheduledPost.update({
              where: { id: post.id },
              data: {
                status: "failed",
                error: errorMsg
              }
            });

            // Refund credits
            await UserService.addCredits(userId, config.ai.generationCost);
            dbUpdated = true;
          }
        }
      } catch (err) {
        console.error(`Failed to poll status for post ${post.id}:`, err);
      }
    }

    // If database was modified, re-fetch posts list to return fresh data
    if (dbUpdated) {
      posts = await prisma.scheduledPost.findMany({
        where: { userId },
        orderBy: { scheduledAt: "desc" }
      });
    }

    return NextResponse.json(posts);
  } catch (error) {
    console.error("[GET_POSTS_ERROR]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// POST: Schedule or Publish Immediately
export async function POST(req) {
  try {
    const session = await getVerifiedSession();
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json();

    const requested = Array.isArray(body.platforms) ? body.platforms : [body.platform];
    const platforms = [...new Set(requested.filter(Boolean))];
    if (!platforms.length) platforms.push(CALENDAR_ONLY);

    if (platforms.some(p => typeof p !== "string") || (platforms.length > 1 && platforms.includes(CALENDAR_ONLY))) {
      return NextResponse.json({ error: "Invalid channels." }, { status: 400 });
    }

    const targets = platforms.map(platform => ({
      platform,
      content: resolvePostContent(body, platform),
    }));
    if (targets.some(({ content }) => !hasPostText(content))) {
      return NextResponse.json({ error: "Add a title or caption for each post." }, { status: 400 });
    }

    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : new Date();
    const draft = body.status === "draft";
    if (!draft && body.scheduledAt && !(scheduledAt > new Date())) {
      return NextResponse.json({ error: "Choose a future time to schedule this post." }, { status: 400 });
    }

    const immediate = !draft && !body.scheduledAt && !platforms.includes(CALENDAR_ONLY);
    const cost = config.ai.generationCost || 1;
    if (immediate && config.ai.apiKey) {
      const credits = await UserService.getCredits(userId);
      if (credits < cost * targets.length) {
        return NextResponse.json({ error: "Insufficient credits to publish these posts." }, { status: 400 });
      }
    }

    const createdPosts = [];
    for (const { platform, content } of targets) {
      const local = platform === CALENDAR_ONLY;
      const accountId = body.platformAccountMap?.[platform] || body.accountId;
      const data = {
        userId,
        platform,
        accountId: local ? 0 : Number.parseInt(accountId, 10) || 101,
        accountName: local ? "Calendar only" : body.accountNames?.[accountId] || body.accountName || platform,
        ...content,
        customTag: body.customTag || null,
        tagColor: body.tagColor || null,
        privacy: body.privacy || "public",
        disableComment: !!body.disableComment,
        disableDuet: !!body.disableDuet,
        disableStitch: !!body.disableStitch,
        categoryId: body.categoryId || null,
        madeForKids: !!body.madeForKids,
        scheduledAt,
        status: draft || (local && !body.scheduledAt) ? "draft" : "scheduled",
      };

      if (immediate) Object.assign(data, await submitPost(data));

      const post = process.env.DATABASE_URL
        ? await prisma.scheduledPost.create({ data })
        : DemoStore.addPost({ ...data, scheduledAt: scheduledAt.toISOString() });
      createdPosts.push(post);
    }

    // Return created post(s)
    if (createdPosts.length === 1 && !Array.isArray(body.platforms)) {
      return NextResponse.json(createdPosts[0]);
    }
    return NextResponse.json({
      success: true,
      posts: createdPosts,
      count: createdPosts.length
    });
  } catch (error) {
    console.error("[POST_POSTS_ERROR]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
