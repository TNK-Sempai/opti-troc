import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { logError } from '@/lib/logger';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { canAccessApp } from '@/lib/subscription';
import { ContactSellerButton } from '@/components/messages/ContactSellerButton';
import { CalibreDrawing } from '@/components/brand/CalibreDrawing';
import { ListingGallery } from '@/components/marketplace/ListingGallery';
import {
  getLotItems,
  getPublicListing,
  getSeller,
  getSimilarListings,
  type ListingRow,
} from '@/components/marketplace/listing-data';
import { ShopCard } from '@/components/shop/ShopCard';
import { safeShopReturn } from '@/components/shop/return-link';
import { Icon } from '@/components/shop/ShopIcons';
import { euros } from '@/lib/format'
import {
  formatCalibre,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  NEW_STATES,
} from '@/lib/copy/listing';
import {
  PUBLIC_PAGE_STATUSES,
  RESERVED_STATUS,
  SOLD_STATUS,
} from '@/lib/copy/listing-statuses';
import { OwnerStatusActions } from '@/components/marketplace/OwnerStatusActions';
import { ITEM_CATEGORIES, formatExpiry, isItemCategory } from '@/lib/product-categories';
import { ProductIcon } from '@/components/shop/ProductIcon';
import { NO_INDEX } from '@/lib/seo';
import { pageMetadataForRequest } from '@/lib/seo-request';
import { BreadcrumbJsonLd } from '@/components/seo/JsonLd';
import { wantedPrefillForItem, wantedPrefillForUnit } from '@/lib/wanted-prefill';
import s from '@/components/shop/shop.module.css';
import { currentLocale, getCopy } from '@/i18n/server'
import { getTranslations } from 'next-intl/server'
import { getLabels } from '@/lib/i18n/labels'
import { ClientMessages } from '@/components/i18n/ClientMessages'

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}

type ListingT = Awaited<ReturnType<typeof getTranslations<'listing'>>>;

function listingTitle(t: ListingT, listing: ListingRow, lotBrand: string | null = null) {
  if (listing.item) return listing.item.title;
  if (listing.unit) return `${listing.unit.brand} ${listing.unit.model}`.trim();
  return t('listingCopy.lotTitle', { hasBrand: lotBrand ? 'yes' : 'other', brand: lotBrand ?? '' });
}

/** Nombre entier positif pour le dessin du calibre, sinon null. */
function toSize(value: string | null | undefined) {
  const n = value ? parseInt(value, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Initiales du nom de l'entreprise (deux premiers mots). */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await getPublicListing(id);
  // Annonce introuvable : même titre que la page 404.
  if (!listing) {
    const { notFoundMeta } = await getCopy('notfound');
    return { title: notFoundMeta.title, robots: NO_INDEX };
  }
  const [seller, { seoCopy }, { listingStateLabels, listingTypeLabels }, L, t] = await Promise.all([
    getSeller(listing.user_id),
    getCopy('seo'),
    getCopy('listing'),
    getLabels(),
    getTranslations('listing'),
  ]);
  const stateLabels = listingStateLabels as Record<string, string>;
  const { unit, item } = listing;
  // Description : état, calibre ou ligne d'info, ville. Jamais le prix.
  const description =
    (item
      ? [L.itemState(item.category, item.condition)?.label, L.itemSpecLine(item), seller?.city]
      : unit
        ? [
            stateLabels[unit.state],
            formatCalibre(unit.size_lens, unit.size_bridge, unit.size_temple),
            seller?.city,
          ]
        : [listingTypeLabels.lot, seller?.city]
    )
      .filter(Boolean)
      .join(' · ') || seoCopy.listingDescriptionEmpty;
  return pageMetadataForRequest({
    title: t('listingCopy.metaTitle', { title: listingTitle(t, listing) }),
    description,
    path: `/listing/${listing.id}`,
    // Une annonce vendue reste accessible par son lien mais n'est pas indexée.
    robots: listing.status === 'sold' ? NO_INDEX : undefined,
  });
}

export default function ListingDetailPage(props: PageProps) {
  // Composants client de la fiche : galerie, actions du vendeur (statuts, libellés).
  return (
    <ClientMessages namespaces={['listing', 'listing-statuses', 'product-categories']}>
      <ListingDetailContent {...props} />
    </ClientMessages>
  );
}

async function ListingDetailContent({ params, searchParams }: PageProps) {
  const locale = await currentLocale()
  const [listingNs, { productPageCopy: ps, SHIPPING_LINE }, { seoCopy }, { countryLabels }, L, t, tp, tShop] =
    await Promise.all([
      getCopy('listing'),
      getCopy('produits'),
      getCopy('seo'),
      getCopy('home'),
      getLabels(),
      getTranslations('listing'),
      getTranslations('produits'),
      getTranslations('shop'),
    ]);
  const { listingCopy } = listingNs;
  const listingStateLabels = listingNs.listingStateLabels as Record<string, string>;
  const listingTypeLabels = listingNs.listingTypeLabels as Record<string, string>;
  const listingCategoryLabels = listingNs.listingCategoryLabels as Record<string, string>;
  const listingGenderLabels = listingNs.listingGenderLabels as Record<string, string>;
  const countries = countryLabels as Record<string, string>;
  const { itemState, itemTypeLabel, offerCategoryLabel } = L;
  const { id } = await params;
  const { from } = await searchParams;
  // Retour à la liste d'origine (filtres, pagination) si elle vient bien de /shop.
  const backHref = safeShopReturn(from) ?? listingCopy.back.href;
  const listing = await getPublicListing(id);
  // Suspendue, bannie, en attente ou inexistante : introuvable, comme avant.
  // En pause, suspendue, bannie, archivée ou inexistante : introuvable.
  if (!listing || !(PUBLIC_PAGE_STATUSES as readonly string[]).includes(listing.status)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isValidated = false;
  let userStatus: string | null = null;
  if (user) {
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('status, role, subscription_status')
      .eq('id', user.id)
      .single();
    isValidated = canAccessApp(profile);
    userStatus = profile?.status ?? null;
  }

  const isSold = listing.status === SOLD_STATUS;
  const isReserved = listing.status === RESERVED_STATUS;
  const isUnit = listing.listing_type === 'unit';
  const { unit, lot, item } = listing;
  const isItem = !!item;

  const [seller, lotItems, similar] = await Promise.all([
    getSeller(listing.user_id),
    isUnit || isItem ? Promise.resolve([]) : getLotItems(listing.id),
    isSold ? getSimilarListings(listing) : Promise.resolve([]),
  ]);

  // Compteur de vues (logique existante), annonces actives seulement.
  // Compteur de vues : client admin (service role), seul autorisé à exécuter
  // increment_listing_views. Après la réponse, sans bloquer la page. Ni les
  // annonces vendues ni le vendeur qui regarde sa propre annonce ne comptent.
  if (!isSold && user?.id !== listing.user_id) {
    after(async () => {
      const { error } = await supabaseAdmin.rpc('increment_listing_views', { listing_id: id });
      if (error) logError('listing.views', error);
    });
  }

  const lotBrands = new Set(lotItems.map((i) => i.brand));
  const title = listingTitle(t, listing, lotBrands.size === 1 ? [...lotBrands][0] : null);
  const price = unit ? unit.price : item ? item.price : (lot?.total_price ?? null);
  const canContact = !!user && user.id !== listing.user_id && isValidated;
  const isOwnListing = !!user && user.id === listing.user_id;
  const sellerName = seller?.company_name || listingCopy.seller.fallbackName;
  const sellerPlace = [
    seller?.city,
    seller?.country ? (countries[seller.country] ?? seller.country) : null,
  ]
    .filter(Boolean)
    .join(', ');
  const memberSince = seller?.validation_date || seller?.created_at;

  const lens = toSize(unit?.size_lens);
  const bridge = toSize(unit?.size_bridge);
  const temple = toSize(unit?.size_temple);
  const calibreText = formatCalibre(unit?.size_lens, unit?.size_bridge, unit?.size_temple);
  const categoryGender = unit
    ? [listingCategoryLabels[unit.category], listingGenderLabels[unit.gender]]
        .filter(Boolean)
        .join(' · ')
    : '';
  const subline = item
    ? [item.brand, item.model, item.year ? String(item.year) : null, item.reference].filter(Boolean).join(' · ')
    : unit
    ? [
        unit.reference ? `${listingCopy.ref} ${unit.reference}` : null,
        unit.material,
        unit.color_frame,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  const lotPieces = lotItems.reduce((sum, i) => sum + (i.quantity ?? 0), 0);

  // Produit (bloc 13) : fiche technique de la maquette AnnonceProduit.
  const state = item ? itemState(item.category, item.condition) : null;
  const handDelivery = !!(unit?.allow_hand_delivery || item?.allow_hand_delivery || lot?.allow_hand_delivery);
  const deliveryText = [
    handDelivery
      ? tp('productPageCopy.specs.deliveryHand', { hasCity: seller?.city ? 'yes' : 'other', city: seller?.city ?? '' })
      : null,
    listing.allow_shipping ? ps.specs.deliveryShipping : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const itemSpecs: { k: string; v: string; mono?: boolean }[] = item
    ? [
        {
          k: ps.specs.categoryType,
          v: [offerCategoryLabel(item.category), itemTypeLabel(item.category, item.item_type)].filter(Boolean).join(' · '),
        },
        ...(item.brand || item.model
          ? [{ k: ps.specs.brandModel, v: [item.brand, item.model].filter(Boolean).join(' ') }]
          : []),
        ...(item.reference ? [{ k: ps.specs.reference, v: item.reference, mono: true }] : []),
        ...(item.year ? [{ k: ps.specs.year, v: String(item.year), mono: true }] : []),
        ...(item.color ? [{ k: ps.specs.color, v: item.color }] : []),
        ...(item.capacity ? [{ k: ps.specs.capacity, v: item.capacity }] : []),
        ...(item.dimensions ? [{ k: ps.specs.dimensions, v: item.dimensions }] : []),
        ...(item.compatibility ? [{ k: ps.specs.compatibility, v: item.compatibility }] : []),
        ...(state ? [{ k: ps.specs.state, v: tp('productPageCopy.stateWithDefinition', { label: state.label, definition: state.definition }) }] : []),
        ...(item.last_service ? [{ k: ps.specs.lastService, v: item.last_service }] : []),
        ...(formatExpiry(item.expiry_date) ? [{ k: ps.specs.expiry, v: formatExpiry(item.expiry_date)!, mono: true }] : []),
        ...(deliveryText ? [{ k: ps.specs.delivery, v: deliveryText }] : []),
      ]
    : [];

  const specs: { k: string; v: string; mono?: boolean }[] = item
    ? itemSpecs
    : unit
    ? [
        { k: listingCopy.specs.brandModel, v: `${unit.brand} ${unit.model}`.trim() },
        ...(unit.reference || unit.color_frame
          ? [
              {
                k: listingCopy.specs.refColor,
                v: [unit.reference, unit.color_frame].filter(Boolean).join(' · '),
                mono: true,
              },
            ]
          : []),
        ...(calibreText
          ? [
              {
                k: listingCopy.specs.calibre,
                v: calibreText + listingCopy.specs.calibreUnit,
                mono: true,
              },
            ]
          : []),
        ...(unit.material ? [{ k: listingCopy.specs.material, v: unit.material }] : []),
        ...(categoryGender ? [{ k: listingCopy.specs.categoryGender, v: categoryGender }] : []),
        ...(listingStateLabels[unit.state]
          ? [{ k: listingCopy.specs.state, v: listingStateLabels[unit.state] }]
          : []),
      ]
    : [
        { k: listingCopy.specs.type, v: listingTypeLabels.lot },
        ...(lotItems.length > 0
          ? [{ k: listingCopy.specs.content, v: tShop('shopCopy.card.lotSpec', { pieces: lotPieces, refs: lotItems.length }) }]
          : []),
        {
          k: listingCopy.specs.partial,
          v: lot?.allow_partial_sale ? listingCopy.specs.partialYes : listingCopy.specs.partialNo,
        },
      ];

  const { contact } = listingCopy;
  // Fiche vendue : recherche préremplie (produit ou monture), lot sans préremplissage.
  const searchHref = item
    ? wantedPrefillForItem(item)
    : unit
      ? wantedPrefillForUnit(unit)
      : listingCopy.sold.searchCta.href;
  const priceBlock =
    isValidated && price != null ? (
      <div className={s.priceLine}>
        <span className={`${s.bigPrice} ${isSold ? s.bigPriceSold : ''}`}>
          {euros(Number(price), locale)}
        </span>
        <span className={s.hint}>
          {isSold ? listingCopy.sold.priceNote : listingCopy.priceNote}
        </span>
      </div>
    ) : (
      <div className={s.priceLine}>
        <span className={s.lockBox}>
          <span className={s.inlineHint}>
            <Icon name="lock" />
            <b>{listingCopy.priceHidden.title}</b>
          </span>
          <span className={s.hint}>
            {user && userStatus === 'validated'
              ? listingCopy.priceHidden.validatedNoPlan
              : listingCopy.priceHidden.notValidated}
          </span>
        </span>
        {isSold && <span className={s.hint}>{listingCopy.sold.priceNote}</span>}
      </div>
    );

  let action: ReactNode;
  if (isSold) {
    action = (
      <Link
        href={searchHref}
        className={`${s.btn} ${s.btnLine} ${s.btnLg} ${s.btnBlock}`}
      >
        {isItem ? ps.sold.searchCta : listingCopy.sold.searchCta.label}
      </Link>
    );
  } else if (isReserved && !isOwnListing) {
    // Réservée : plus de nouvelle conversation (refusée aussi côté serveur).
    action = (
      <>
        <button type="button" disabled className={`${s.btn} ${s.btnLine} ${s.btnLg} ${s.btnBlock}`}>
          {listingCopy.reserved.contactUnavailable}
        </button>
        <p className={s.hint}>{listingCopy.reserved.note}</p>
      </>
    );
  } else if (canContact) {
    action = (
      <ContactSellerButton
        listingId={listing.id}
        sellerName={seller?.company_name || contact.sellerFallback}
        listingTitle={title}
        label={contact.cta}
        className={`${s.btn} ${s.btnGold} ${s.btnLg} ${s.btnBlock}`}
      />
    );
  } else if (isOwnListing) {
    action = (
      <button type="button" disabled className={`${s.btn} ${s.btnLine} ${s.btnLg} ${s.btnBlock}`}>
        {contact.own}
      </button>
    );
  } else if (user && !isValidated && userStatus === 'validated') {
    // Compte validé sans abonnement en règle (canAccessApp faux).
    action = (
      <>
        <p className={s.note}>
          <b>{contact.planTitle}</b>
          {contact.planText}
        </p>
        <Link
          href={contact.planCta.href}
          className={`${s.btn} ${s.btnGold} ${s.btnLg} ${s.btnBlock}`}
        >
          {contact.planCta.label}
        </Link>
      </>
    );
  } else if (user && !isValidated) {
    action = (
      <>
        <button type="button" disabled className={`${s.btn} ${s.btnGold} ${s.btnLg} ${s.btnBlock}`}>
          <Icon name="lock" />
          {contact.locked}
        </button>
        <p className={s.note}>
          <b>{userStatus === 'pending' ? contact.pendingTitle : contact.notValidatedTitle}</b>
          {userStatus === 'pending' ? contact.pendingText : contact.notValidatedText}
        </p>
      </>
    );
  } else {
    action = (
      <>
        <Link
          href={contact.login.href}
          className={`${s.btn} ${s.btnGold} ${s.btnLg} ${s.btnBlock}`}
        >
          <Icon name="message" />
          {contact.login.label}
        </Link>
        <p className={s.hint}>
          {contact.registerBefore}
          <Link href={contact.register.href} className={s.link}>
            {contact.register.label}
          </Link>
          {contact.registerAfter}
        </p>
      </>
    );
  }

  const crumbExtras = (
    item
      ? [offerCategoryLabel(item.category), itemTypeLabel(item.category, item.item_type)]
      : [unit ? listingCategoryLabels[unit.category] : listingTypeLabels.lot, unit?.brand]
  ).filter(Boolean);

  // Fil d'Ariane structuré : Accueil > Annonces > catégorie > annonce.
  const crumbCategory = item
    ? { name: offerCategoryLabel(item.category) ?? '', path: `/shop?type=item&categorie=${item.category}` }
    : unit
      ? { name: offerCategoryLabel('monture') ?? '', path: '/shop?type=unit' }
      : { name: offerCategoryLabel('lot') ?? '', path: '/shop?type=lot' };

  return (
    <div className={s.page}>
      <BreadcrumbJsonLd
        items={[
          { name: seoCopy.breadcrumbs.home, path: '/' },
          { name: seoCopy.breadcrumbs.shop, path: '/shop' },
          crumbCategory,
          { name: title },
        ]}
      />
      <div className={s.wrap}>
        <nav aria-label={listingCopy.breadcrumbLabel} className={s.crumbs}>
          <Link href={backHref} className={s.back}>
            <Icon name="chevronLeft" small />
            {listingCopy.back.label}
          </Link>
          {crumbExtras.map((item) => (
            <span key={item} className={s.mHide}>
              <span aria-hidden="true">· </span>
              {item}
            </span>
          ))}
        </nav>

        {isSold && (
          <div className={s.soldBanner} role="status">
            <span className={s.soldBannerText}>
              <b>
                {isItem
                  ? listing.sold_at
                    ? tp('productPageCopy.sold.banner', { date: formatLongDate(listing.sold_at, locale) })
                    : ps.sold.bannerNoDate
                  : listing.sold_at
                    ? t('listingCopy.sold.banner', { date: formatLongDate(listing.sold_at, locale) })
                    : listingCopy.sold.bannerNoDate}
              </b>
              <span className={s.soldBannerSub}>{isItem ? ps.sold.bannerText : listingCopy.sold.bannerText}</span>
            </span>
            {similar.length > 0 && (
              <a href="#proches" className={`${s.btn} ${s.btnGold}`}>
                {isItem ? ps.sold.bannerCta : listingCopy.sold.bannerCta}
              </a>
            )}
          </div>
        )}

        <div className={s.product}>
          <div className={s.aMedia}>
            <ListingGallery
              title={title}
              photos={listing.photos}
              fallback={
                item ? (
                  <span className={s.productMedia}>
                    <ProductIcon category={item.category} />
                  </span>
                ) : undefined
              }
            />
          </div>

          <aside id="achat" className={s.aBuy}>
            <div>
              <div className={s.badges}>
                {isReserved && (
                  <span className={`${s.badge} ${s.badgeGold}`}>{L.statusLabel(RESERVED_STATUS)}</span>
                )}
                {state && item && (
                  <span
                    className={`${s.badge} ${isItemCategory(item.category) && ITEM_CATEGORIES[item.category].states[0]?.value === state.value ? s.badgeOk : ''}`}
                  >
                    {state.label}
                  </span>
                )}
                {item && <span className={s.badge}>{offerCategoryLabel(item.category)}</span>}
                {item && itemTypeLabel(item.category, item.item_type) && (
                  <span className={s.badge}>{itemTypeLabel(item.category, item.item_type)}</span>
                )}
                {unit && listingStateLabels[unit.state] && (
                  <span
                    className={`${s.badge} ${NEW_STATES.includes(unit.state) ? s.badgeOk : ''}`}
                  >
                    {listingStateLabels[unit.state]}
                  </span>
                )}
                {!item && (
                  <span className={s.badge}>
                    {listingTypeLabels[listing.listing_type] ?? listing.listing_type}
                  </span>
                )}
                {categoryGender && <span className={s.badge}>{categoryGender}</span>}
              </div>
              <h1 className={`${s.h1} ${s.productTitle}`}>{title}</h1>
              {subline && <div className={s.subline}>{subline}</div>}
            </div>

            {lens && bridge && temple && (
              <div className={`${s.panel} ${s.calibrePanel}`}>
                <CalibreDrawing
                  lens={lens}
                  bridge={bridge}
                  temple={temple}
                  ink="var(--color-pine-teal)"
                  muted="currentColor"
                />
              </div>
            )}

            {item && (
              <div className={`${s.panel} ${s.itemFacts}`}>
                <div className={s.specRow}>
                  <span className={s.muted}>{ps.specs.quantity}</span>
                  <span className={s.mono}>{item.quantity}</span>
                </div>
                {item.last_service && (
                  <div className={s.specRow}>
                    <span className={s.muted}>{ps.specs.lastService}</span>
                    <span>{item.last_service}</span>
                  </div>
                )}
                {formatExpiry(item.expiry_date) && (
                  <div className={s.specRow}>
                    <span className={s.muted}>{ps.specs.expiry}</span>
                    <span className={s.mono}>{formatExpiry(item.expiry_date)}</span>
                  </div>
                )}
              </div>
            )}

            {priceBlock}

            <div className={s.actions}>
              {action}
              {isOwnListing && (
                <OwnerStatusActions listingId={listing.id} status={listing.status} soldAt={listing.sold_at} />
              )}
              {handDelivery && seller?.city && (
                <span className={`${s.hint} ${s.inlineHint}`}>
                  <Icon name="pin" small />
                  {t('listingCopy.handDelivery', { city: seller.city })}
                </span>
              )}
              {listing.allow_shipping && (
                <span className={`${s.hint} ${s.inlineHint}`}>
                  <Icon name="truck" small />
                  {SHIPPING_LINE}
                </span>
              )}
            </div>

            <div className={`${s.panel} ${s.seller}`}>
              <div className={s.sellerHead}>
                <span className={s.avatar} aria-hidden="true">
                  {initials(sellerName)}
                </span>
                <span>
                  <span className={s.sellerName}>{sellerName}</span>
                  {sellerPlace && <span className={s.hint}>{sellerPlace}</span>}
                </span>
              </div>
              <div className={s.sellerFacts}>
                <span className={`${s.fact} ${s.factOk}`}>
                  <Icon name="shield" small />
                  {listingCopy.seller.verified}
                </span>
                {memberSince && (
                  <span className={`${s.fact} ${s.muted}`}>
                    <Icon name="calendar" small />
                    {t('listingCopy.seller.memberSince', { monthYear: formatMonthYear(memberSince, locale) })}
                  </span>
                )}
              </div>
            </div>

            {listing.created_at && (
              <span className={s.hint}>
                {t('listingCopy.publishedOn', { date: formatShortDate(listing.created_at, locale) })}
              </span>
            )}
          </aside>

          <div className={s.aInfo}>
            <section aria-labelledby="fiche-technique">
              <h2 id="fiche-technique" className={`${s.h2} ${s.blockTitle}`}>
                {listingCopy.specsTitle}
              </h2>
              <dl className={`${s.panel} ${s.specs}`}>
                {specs.map((spec) => (
                  <div key={spec.k} className={s.specRow}>
                    <dt>{spec.k}</dt>
                    <dd className={spec.mono ? s.mono : undefined}>{spec.v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {lotItems.length > 0 && (
              <section className={s.sectionGap} aria-labelledby="contenu-lot">
                <h2 id="contenu-lot" className={`${s.h2} ${s.blockTitle}`}>
                  {listingCopy.lotItemsTitle}
                </h2>
                <ul className={`${s.panel} ${s.lotItems}`}>
                  {lotItems.map((item) => (
                    <li key={item.id}>
                      <div className={s.lotItem}>
                        <span>
                          <span className={s.cardT}>{`${item.brand} ${item.model}`.trim()}</span>
                          <span className={`${s.cardSpec} ${s.block}`}>
                            {[item.reference, listingStateLabels[item.state]]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                        <span className={s.mono}>{t('listingCopy.lotItemQty', { quantity: item.quantity })}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(unit?.description || lot?.description || item?.description) && (
              <section className={s.sectionGap} aria-labelledby="description">
                <h2 id="description" className={`${s.h2} ${s.blockTitle}`}>
                  {listingCopy.descriptionTitle}
                </h2>
                <p className={s.description}>{unit?.description || lot?.description || item?.description}</p>
              </section>
            )}
          </div>
        </div>

        {isSold && similar.length > 0 && (
          <section id="proches" className={s.similar} aria-labelledby="proches-titre">
            <div className={s.sectionHead}>
              <h2 id="proches-titre" className={s.h2}>
                {isItem ? ps.similarTitle : listingCopy.similarTitle}
              </h2>
              <Link
                href={
                  item
                    ? `/shop?type=item&categorie=${item.category}`
                    : unit?.brand
                      ? `/shop?brand=${encodeURIComponent(unit.brand)}`
                      : `/shop?type=${listing.listing_type}`
                }
                className={`${s.link} ${s.mHide}`}
              >
                {listingCopy.similarAll}
              </Link>
            </div>
            <ul className={`${s.g4} ${s.hscroll}`}>
              {similar.map((card) => (
                <li key={card.id}>
                  <ShopCard card={card} showPrices={isValidated} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Barre d'action collée en bas sous 1100 px, seulement s'il y a une action utile. */}
      {(isSold || canContact) && (
        <div className={s.stickyCta}>
          {isValidated && price != null && (
            <span className={`${s.stickyPrice} ${isSold ? s.bigPriceSold : ''}`}>
              {euros(Number(price), locale)}
            </span>
          )}
          {isSold ? (
            similar.length > 0 ? (
              <a href="#proches" className={`${s.btn} ${s.btnGold}`}>
                {isItem ? ps.sold.bannerCta : listingCopy.sold.bannerCta}
              </a>
            ) : (
              <Link href={searchHref} className={`${s.btn} ${s.btnGold}`}>
                {isItem ? ps.sold.searchCta : listingCopy.sold.searchCta.label}
              </Link>
            )
          ) : (
            <a href="#achat" className={`${s.btn} ${s.btnGold}`}>
              {contact.cta}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
