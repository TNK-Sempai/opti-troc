import type { Metadata } from 'next'
import { OrganizationJsonLd } from '@/components/seo/JsonLd'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { getValidatedUser } from '@/lib/auth-helpers'
import { getCopy } from '@/i18n/server'
import {
  HOME_LISTINGS_THRESHOLD,
  HOME_WANTED_THRESHOLD,
  loadHomeData,
} from '@/components/homepage/home-data'
import { HomeHero } from '@/components/homepage/HomeHero'
import { HomeSearch } from '@/components/homepage/HomeSearch'
import { HomeTiles } from '@/components/homepage/HomeTiles'
import { HomeCalibre } from '@/components/homepage/HomeCalibre'
import { HomeSteps } from '@/components/homepage/HomeSteps'
import { HomeListingRail } from '@/components/homepage/HomeListingRail'
import { HomeTrust } from '@/components/homepage/HomeTrust'
import { HomePricing } from '@/components/homepage/HomePricing'
import { HomeFinalCta } from '@/components/homepage/HomeFinalCta'
import s from '@/components/homepage/home.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { homeMeta } = await getCopy('home')
  return pageMetadataForRequest({
    title: homeMeta.title,
    description: homeMeta.description,
    path: '/',
    image: 'accueil',
    absoluteTitle: true,
  })
}

export default async function HomePage() {
  const [validatedUser, data, { homeListings }] = await Promise.all([getValidatedUser(), loadHomeData(), getCopy('home')])

  // État de lancement tant que le seuil des annonces actives n'est pas atteint.
  const launch = data.activeListings < HOME_LISTINGS_THRESHOLD
  const showWanted = data.activeWanted >= HOME_WANTED_THRESHOLD
  const showPrices = validatedUser?.isValidated ?? false

  return (
    <div className={s.home}>
      <OrganizationJsonLd />
      <HomeHero launch={launch} placesLeft={data.placesLeft} signedIn={validatedUser !== null} />
      <HomeSearch launch={launch} />
      <HomeTiles launch={launch} wanted={showWanted ? data.wanted : []} />
      <HomeCalibre />
      {launch ? (
        <HomeSteps />
      ) : (
        <>
          <HomeListingRail
            title={homeListings.latestTitle}
            cards={data.latest}
            showPrices={showPrices}
            link={homeListings.latestAll}
          />
          <HomeListingRail title={homeListings.soldTitle} cards={data.sold} showPrices={showPrices} sold />
        </>
      )}
      <HomeTrust />
      <HomePricing placesLeft={data.placesLeft} freeLeft={data.freeLeft} />
      <HomeFinalCta />
    </div>
  )
}
