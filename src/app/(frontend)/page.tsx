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

export const dynamic = "force-dynamic";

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
      <HeroSearch
        heroBadge={highlights.heroBadge}
        heroTitle={highlights.heroTitle}
        heroSubtitle={highlights.heroSubtitle}
        reelsButtonLabel={highlights.reelsButtonLabel}
        heroImage={highlights.heroImage}
      />
      <ExploreGoaExperiences
        items={exploreItems}
        section={highlights.exploreSection}
      />
      <GoaReelsSection reels={reels} section={highlights.reelsSection} />
      <HomeSections
        stays={stays}
        experiences={experiences}
        hosts={hosts}
        posts={posts}
        experienceCategories={highlights.experienceCategories}
        curatedCollections={highlights.curatedCollections}
        categoriesSection={highlights.categoriesSection}
        collectionsSection={highlights.collectionsSection}
        staysSection={highlights.staysSection}
        experiencesSection={highlights.experiencesSection}
        packagesSection={highlights.packagesSection}
        howItWorksSection={highlights.howItWorksSection}
        howItWorksSteps={highlights.howItWorksSteps}
        hostsSection={highlights.hostsSection}
        blogSection={highlights.blogSection}
        discoveryCta={highlights.discoveryCta}
        hostCta={highlights.hostCta}
      />
    </>
  );
}
