import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import { BillingService } from "@/lib/services/billing";

export async function POST(req) {
  try {
    const session = await getVerifiedSession();

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { planId } = await req.json();
    if (!planId) {
      return new NextResponse("Missing planId", { status: 400 });
    }

    const checkoutUrl = await BillingService.createCheckoutSession(
      session.user.id, 
      planId
    );

    return NextResponse.json({ url: checkoutUrl });
  } catch (error) {
    console.error("[STRIPE_CHECKOUT]", error);
    return new NextResponse(error.message || "Internal Checkout Error", { status: 500 });
  }
}
