import { HeroSearch } from "@/components/home/HeroSearch";
import { ExploreGoaExperiences } from "@/components/home/ExploreGoaExperiences";
import { GoaReelsSection } from "@/components/home/GoaReelsSection";
import { HomeSections } from "@/components/home/HomeSections";

export default function HomePage() {
  return (
    <>
      <HeroSearch />
      <ExploreGoaExperiences />
      <GoaReelsSection />
      <HomeSections />
    </>
  );
}
