import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="py-20 md:py-28">
      <div className="tripistry-container max-w-lg text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#EAF4FB] text-[#056CB9]">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="text-[34px] font-bold text-[#171717]">
          Page Not Found
        </h1>
        <p className="text-[15px] text-[#666666] leading-relaxed">
          That Goa trail does not exist—head back to explore luxury pool villas,
          water sports, private yachts, and curated experiences.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Back to Home
          </Link>
          <Link
            href="/stays"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Explore Stays
          </Link>
        </div>
      </div>
    </section>
  );
}
