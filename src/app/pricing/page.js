"use client";

import { APP_NAME } from "@/lib/brand";
import { useSession } from "@/lib/session-client";
import { useState } from "react";
import { FaCheck, FaInfoCircle } from "react-icons/fa";
import axios from "axios";
import toast from "react-hot-toast";

const PLANS = [
  { id: "basic", name: "Basic Pack", price: "$5", credits: 100, description: `Perfect for trying ${APP_NAME} AI drafts and scheduling across your channels.` },
  { id: "standard", name: "Standard Pack", price: "$10", credits: 250, description: "Ideal for creators publishing consistently with AI-assisted content." },
  { id: "pro", name: "Professional Pack", price: "$20", credits: 600, description: "Built for power users managing batch campaigns and multi-channel queues.", popular: true },
  { id: "business", name: "Business Pack", price: "$50", credits: 2000, description: "Maximum value pack for agency teams and high-volume publishing." }
];

export default function Pricing() {
  const { status } = useSession();
  const [loadingPlan, setLoadingPlan] = useState(null);

  const handleCheckout = async (planId) => {
    if (status !== "authenticated") {
      toast.error(`You must sign in to purchase ${APP_NAME} credit packages.`);
      return;
    }

    setLoadingPlan(planId);
    try {
      const { data } = await axios.post("/api/checkout", { planId });
      if (data.url) {
        window.location.assign(data.url);
      } else {
        throw new Error("No redirection URL returned");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || "Failed to trigger Stripe checkout session.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-8 px-4 py-10 text-slate-900 transition-colors duration-200 select-none sm:px-6 lg:px-8 dark:text-white">

      <div className="flex w-full flex-col items-center gap-8">
        <div className="space-y-4 text-center">
          <div className="liquid-glass-pill mb-1 inline-flex items-center gap-2 rounded-full border-[#3451e5]/20 px-3.5 py-1.5">
            <FaInfoCircle className="text-xs text-[#3451e5] dark:text-[#7c95ff]" />
            <span className="text-[10px] font-bold tracking-widest text-[#3451e5] uppercase dark:text-[#7c95ff]">
              {APP_NAME} Pricing
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0f1e47] sm:text-4xl dark:text-white">
            Credit Packs
          </h1>
          <p className="mx-auto max-w-lg text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-400">
            Purchase flexible {APP_NAME} credit packages for AI content generation, smart scheduling, and multi-channel publishing.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`liquid-glass-card relative flex flex-col justify-between gap-6 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                plan.popular
                  ? "border-[#3451e5]/70 ring-1 ring-[#3451e5]/30 shadow-lg shadow-[#3451e5]/15 lg:scale-[1.03] dark:border-[#4f6df9]"
                  : "border-white/80 dark:border-white/10"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#4f6df9] to-[#3451e5] px-3 py-1 text-[9px] font-bold tracking-wider text-white uppercase shadow-md shadow-[#3451e5]/30">
                  Most Popular
                </span>
              )}

              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-xs font-bold tracking-wider text-[#52607a] uppercase dark:text-zinc-300">
                    {plan.name}
                  </h3>
                  <p className="text-3xl font-bold tracking-tight text-[#0f1e47] dark:text-white">
                    {plan.price}
                  </p>
                </div>

                <div className="rounded-xl border border-[#3451e5]/20 bg-[#eef3ff] p-3 text-center text-xs font-bold text-[#3451e5] dark:border-[#4f6df9]/30 dark:bg-[#3451e5]/15 dark:text-[#8ea5ff]">
                  {plan.credits} {APP_NAME} Credits
                </div>

                <p className="min-h-[3rem] text-xs leading-relaxed font-medium text-zinc-600 dark:text-zinc-400">
                  {plan.description}
                </p>

                <ul className="space-y-2 border-t border-slate-200/80 pt-4 text-xs font-medium text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-[10px] text-[#3451e5] dark:text-[#7c95ff]" />
                    <span>AI post drafting &amp; agent chat</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-[10px] text-[#3451e5] dark:text-[#7c95ff]" />
                    <span>Multi-channel publishing</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-[10px] text-[#3451e5] dark:text-[#7c95ff]" />
                    <span>No subscription required</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleCheckout(plan.id)}
                disabled={loadingPlan !== null}
                className={`w-full cursor-pointer rounded-xl py-2.5 text-xs font-semibold transition-all select-none active:scale-[0.98] disabled:opacity-60 ${
                  plan.popular
                    ? "liquid-glass-btn-primary"
                    : "border border-slate-200/90 bg-white/80 text-[#0f1e47] shadow-xs hover:bg-[#eef3ff] hover:text-[#3451e5] dark:border-white/10 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/10"
                }`}
              >
                {loadingPlan === plan.id ? "Loading checkout..." : "Purchase Credits"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
