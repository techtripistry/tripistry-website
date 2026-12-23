import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Calendar, Clock, User } from "lucide-react";
import { getPostBySlug, getPublishedPosts } from "@/lib/cms";
import { formatDateShort } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article Not Found" };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="py-10 md:py-16">
      <div className="tripistry-container max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-[#056CB9]">
            Blog
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{post.category}</span>
        </div>

        <Badge tone="blue">{post.category}</Badge>
        <h1 className="mt-3 text-[30px] sm:text-[40px] font-bold leading-tight tracking-tight text-[#171717]">
          {post.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px] text-[#666666]">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-4 w-4 text-[#056CB9]" />
            {post.author}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[#056CB9]" />
            {formatDateShort(post.publishedAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#056CB9]" />
            {post.readTime}
          </span>
        </div>

        <div className="relative mt-7 aspect-[16/9] overflow-hidden rounded-[16px] bg-[#FAF9F5]">
          <Image
            src={post.image}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>

        <p className="mt-8 text-[17px] leading-relaxed text-[#171717] font-medium">
          {post.excerpt}
        </p>

        <div className="mt-8 space-y-7">
          {post.sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h2 className="text-[22px] font-semibold text-[#171717]">
                {section.heading}
              </h2>
              <p className="text-[15px] leading-relaxed text-[#666666]">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-10 rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-[18px] font-semibold text-[#171717]">
              Plan This Goa Experience With Tripistry
            </h3>
            <p className="text-[14px] text-[#666666]">
              Explore curated villas, yachts, and activities ready to reserve.
            </p>
          </div>
          <Link
            href="/experiences"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Browse Experiences
          </Link>
        </div>
      </div>
    </article>
  );
}
