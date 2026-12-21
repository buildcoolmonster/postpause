import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserService } from "@/lib/services/user";
import config from "@/lib/config";
import { DemoStore } from "@/lib/demo-store";
import { runPublishing } from "@/lib/run-publishing";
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
    // Keep the calendar fallback for installations without a cron service.
    if (config.ai.apiKey) await runPublishing({ userId });
    const posts = await prisma.scheduledPost.findMany({
      where: { userId },
      orderBy: { scheduledAt: "desc" },
    });
    return NextResponse.json(posts);
  } catch (error) {
    console.error("[GET_POSTS_ERROR]", error?.code ?? "unexpected");
    return NextResponse.json({ error: "Unable to complete the post request. Please retry." }, { status: 500 });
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
        accountId: local ? 0 : Number.parseInt(accountId, 10) || 0,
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
    console.error("[POST_POSTS_ERROR]", error?.code ?? "unexpected");
    return NextResponse.json({ error: "Unable to complete the post request. Please retry." }, { status: 500 });
  }
}
