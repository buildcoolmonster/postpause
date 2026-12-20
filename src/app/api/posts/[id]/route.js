import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DemoStore } from "@/lib/demo-store";
import { submitPost } from "@/lib/publish-post";
import { CALENDAR_ONLY, hasPostText, resolvePostContent } from "@/lib/post-content";

// DELETE: Delete or Cancel a post
export async function DELETE(req, { params }) {
  try {
    const session = await getVerifiedSession();
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const demo = !process.env.DATABASE_URL;
    const post = demo
      ? DemoStore.getPosts().find(item => item.id === id)
      : await prisma.scheduledPost.findUnique({ where: { id } });
    if (!post || post.userId !== session.user.id) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    if (post.status === "processing") {
      return NextResponse.json({ error: "This post is already publishing." }, { status: 409 });
    }
    if (demo) DemoStore.deletePost(id);
    else await prisma.scheduledPost.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Post deleted" });
  } catch (error) {
    console.error("[DELETE_POST_ERROR]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// PATCH: Edit, reschedule or publish an existing post.
export async function PATCH(req, { params }) {
  try {
    const session = await getVerifiedSession();
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const demo = !process.env.DATABASE_URL;
    const post = demo
      ? DemoStore.getPosts().find(item => item.id === id)
      : await prisma.scheduledPost.findUnique({ where: { id } });

    if (!post || post.userId !== session.user.id) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    if (post.status === "processing") {
      return NextResponse.json({ error: "This post is already publishing." }, { status: 409 });
    }

    const channels = body.platforms;
    if (Array.isArray(channels) && channels.length > 1) {
      return NextResponse.json({ error: "Choose one channel for this post." }, { status: 400 });
    }
    const platform = Array.isArray(channels) ? channels[0] || CALENDAR_ONLY : post.platform;
    const data = resolvePostContent({ ...post, ...body }, platform);
    if (!hasPostText(data)) {
      return NextResponse.json({ error: "Add a title or caption." }, { status: 400 });
    }

    if (Array.isArray(channels)) {
      data.platform = platform;
      data.accountId = platform === CALENDAR_ONLY ? 0
        : Number(body.platformAccountMap?.[platform] || body.accountId) || post.accountId;
      data.accountName = platform === CALENDAR_ONLY ? "Calendar only" : body.accountName || post.accountName;
    }
    for (const key of ["privacy", "customTag", "tagColor", "categoryId", "madeForKids",
      "disableComment", "disableDuet", "disableStitch"]) {
      if (body[key] !== undefined) data[key] = body[key];
    }

    if (body.status === "draft") {
      data.status = "draft";
      data.error = null;
    } else if (body.action === "publish_now") {
      if (platform === CALENDAR_ONLY) {
        return NextResponse.json({ error: "Choose a channel to publish externally." }, { status: 400 });
      }
      Object.assign(data, await submitPost({ ...post, ...data }), { scheduledAt: new Date() });
    } else if (body.scheduledAt) {
      data.scheduledAt = new Date(body.scheduledAt);
      if (!(data.scheduledAt > new Date())) {
        return NextResponse.json({ error: "Choose a future time to schedule this post." }, { status: 400 });
      }
      data.status = "scheduled";
      data.error = null;
    }

    const updated = demo
      ? DemoStore.updatePost(id, data)
      : await prisma.scheduledPost.update({ where: { id }, data });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("[PATCH_POST_ERROR]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
