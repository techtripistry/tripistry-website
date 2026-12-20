import { HeroSearch } from "@/components/home/HeroSearch";
import { ExploreGoaExperiences } from "@/components/home/ExploreGoaExperiences";
import { GoaReelsSection } from "@/components/home/GoaReelsSection";
import { HomeSections } from "@/components/home/HomeSections";
import {
  getExploreCategories,
  getHomepageHighlights,
  getPublishedExperiences,
  getPublishedHosts,
  getPublishedPosts,
  getPublishedReels,
  getPublishedStays,
} from "@/lib/cms";

export default async function HomePage() {
  const [
    exploreItems,
    reels,
    stays,
    experiences,
    hosts,
    posts,
    highlights,
  ] = await Promise.all([
    getExploreCategories(),
    getPublishedReels(),
    getPublishedStays(),
    getPublishedExperiences(),
    getPublishedHosts(),
    getPublishedPosts(),
    getHomepageHighlights(),
  ]);

  return (
    <>
      <HeroSearch />
      <ExploreGoaExperiences items={exploreItems} />
      <GoaReelsSection reels={reels} />
      <HomeSections
        stays={stays}
        experiences={experiences}
        hosts={hosts}
        posts={posts}
        experienceCategories={highlights.experienceCategories}
        curatedCollections={highlights.curatedCollections}
      />
    </>
  );
}
