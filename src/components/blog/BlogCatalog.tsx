"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BlogPost } from "@/types";
import { BlogCard } from "@/components/listings/Cards";
import { Reveal } from "@/components/ui/Reveal";

const BLOG_CATEGORIES = ["All", "Itinerary", "Yacht", "Activities", "Stays"];

export function BlogCatalog({ posts }: { posts: BlogPost[] }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const category = searchParams.get("category") || "All";

  const filtered = useMemo(() => {
    if (category === "All") return posts;
    return posts.filter((post) => post.category === category);
  }, [category, posts]);

  function selectCategory(cat: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (cat === "All") {
      next.delete("category");
    } else {
      next.set("category", cat);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {BLOG_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectCategory(cat)}
            className={`rounded-full border px-4 py-1.5 text-[13px] font-medium transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer ${
              category === cat
                ? "border-[#056CB9] bg-[#056CB9] text-white shadow-xs"
                : "border-[#E8E7E2] bg-white text-[#666666] hover:border-[#056CB9]/40 hover:bg-[#EAF4FB]/60"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((post, idx) => (
          <Reveal key={post.id} delayMs={(idx % 4) * 35}>
            <BlogCard post={post} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
