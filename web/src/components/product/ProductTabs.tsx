"use client";

import { useState } from "react";
import { submitReviewAction } from "@/lib/actions";
import { shortDate } from "@/lib/format";
import type { Paged, ProductDetail, Review } from "@/lib/types";
import { CheckIcon, StarIcon } from "@/components/ui/Icons";

const RATING_WORDS: Record<number, string> = { 5: "Perfect", 4: "Good", 3: "Average", 2: "Not that bad", 1: "Very poor" };

export function ProductTabs({ product, reviews }: { product: ProductDetail; reviews: Paged<Review> }) {
  const tabs = [
    { id: "description", label: "Description" },
    ...(product.videoUrl ? [{ id: "video", label: "Product video" }] : []),
    { id: "reviews", label: `Customer reviews (${product.rating.count})` },
  ];
  const [tab, setTab] = useState("description");

  return (
    <section id="reviews" className="card scroll-mt-40 overflow-hidden">
      <div role="tablist" className="scrollbar-none flex overflow-x-auto border-b border-zinc-200 bg-zinc-50">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition ${
              tab === t.id ? "border-brand-600 bg-white text-brand-800" : "border-transparent text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-5 sm:p-8">
        {tab === "description" &&
          (product.description ? (
            <div className="product-copy max-w-3xl" dangerouslySetInnerHTML={{ __html: product.description }} />
          ) : (
            <p className="text-zinc-500">No description yet.</p>
          ))}
        {tab === "video" && product.videoUrl && (
          <div className="aspect-video max-w-3xl overflow-hidden rounded-xl bg-zinc-900">
            <iframe src={product.videoUrl} title={`${product.name} video`} className="h-full w-full" allowFullScreen loading="lazy" />
          </div>
        )}
        {tab === "reviews" && <Reviews product={product} reviews={reviews} />}
      </div>
    </section>
  );
}

function Reviews({ product, reviews }: { product: ProductDetail; reviews: Paged<Review> }) {
  const { rating } = product;
  const recommended = rating.count ? Math.round((rating.recommendedCount / rating.count) * 100) : 0;
  return (
    <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
      <div className="space-y-6">
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-5xl font-bold text-zinc-900">{(rating.average ?? 0).toFixed(1)}</p>
            <p className="mt-1 text-xs text-zinc-500">Average rating</p>
          </div>
          <div className="text-sm text-zinc-600">
            <div className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((n) => (
                <StarIcon key={n} size={18} filled={n <= Math.round(rating.average ?? 0)} />
              ))}
            </div>
            <p className="mt-1">({rating.count} review{rating.count === 1 ? "" : "s"})</p>
            <p className="mt-1 font-semibold text-brand-700">{recommended}% recommended</p>
          </div>
        </div>
        <ul className="space-y-1.5">
          {rating.stars.map((s) => {
            const pct = rating.count ? (s.count / rating.count) * 100 : 0;
            return (
              <li key={s.rating} className="flex items-center gap-2 text-sm">
                <span className="w-6 text-zinc-600">{s.rating}★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-10 text-right text-zinc-500">{Math.round(pct)}%</span>
              </li>
            );
          })}
        </ul>
        <ReviewForm slug={product.slug} />
      </div>

      <div>
        {reviews.items.length === 0 ? (
          <p className="text-zinc-500">Be the first to review this product.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {reviews.items.map((review) => (
              <li key={review.reviewId} className="py-5 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-zinc-900">{review.reviewerName}</span>
                  {review.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                      <CheckIcon size={12} /> Verified purchase
                    </span>
                  )}
                  <span className="text-xs text-zinc-400">{shortDate(review.createdAt)}</span>
                </div>
                <div className="mt-1 flex text-amber-400">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <StarIcon key={n} size={14} filled={n <= review.rating} />
                  ))}
                </div>
                {review.comment && <p className="mt-2 leading-7 text-zinc-700">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(formData: FormData) {
    setBusy(true);
    const result = await submitReviewAction(slug, {
      reviewerName: String(formData.get("name") ?? ""),
      reviewerEmail: String(formData.get("email") ?? "") || undefined,
      rating,
      isRecommended: formData.get("recommend") === "on",
      comment: String(formData.get("comment") ?? ""),
    });
    setBusy(false);
    setStatus(result.ok ? { tone: "ok", text: "Thanks! Your review will appear once our team approves it." } : { tone: "error", text: result.error });
    if (result.ok) setRating(0);
  }

  return (
    <form action={onSubmit} className="space-y-3 rounded-xl border border-zinc-200 p-4">
      <h3 className="font-semibold text-zinc-900">Submit your review</h3>
      <p className="text-xs text-zinc-500">Your email address will not be published.</p>
      <div>
        <span className="label">Your rating *</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} className="text-amber-400" aria-label={`${n} stars — ${RATING_WORDS[n]}`}>
              <StarIcon size={24} filled={n <= rating} />
            </button>
          ))}
          {rating > 0 && <span className="ml-2 text-sm text-zinc-600">{RATING_WORDS[rating]}</span>}
        </div>
      </div>
      <textarea name="comment" required rows={3} placeholder="Write your opinion about the product" className="input" />
      <input name="name" required placeholder="Your name *" className="input" />
      <input name="email" type="email" placeholder="Email (optional)" className="input" />
      <label className="flex items-center gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="recommend" defaultChecked className="accent-brand-700" /> I recommend this product
      </label>
      {status && <p className={`text-sm ${status.tone === "ok" ? "text-brand-700" : "text-rose-600"}`}>{status.text}</p>}
      <button type="submit" disabled={busy || rating === 0} className="btn-primary w-full">
        {busy ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}
