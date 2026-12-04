import Link from 'next/link'
import { countryLabels } from '@/lib/copy/admin'
import { adminLongDate, adminSince, dossiersCopy as c, registryUrl } from '@/lib/copy/admin'
import { signupRefLabel } from '@/lib/signup-ref'
import { AdminAvatar } from './AdminParts'
import { DossierChecks, DossierDecision } from './DossierDecision'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

export interface PendingProfile {
  id: string
  company_name: string | null
  first_name: string | null
  last_name: string | null
  city: string | null
  country: string | null
  company_number: string | null
  vat_number: string | null
  phone: string | null
  shop_address: string | null
  postal_code: string | null
  created_at: string | null
  signup_ref?: string | null
}

export interface DossierDocument {
  /** Lien de lecture préparé côté serveur (signé, 10 minutes, pour un justificatif privé). */
  view: { url: string; isPdf: boolean; legacyPublic: boolean }
  created_at: string | null
}

const nameOf = (p: PendingProfile) =>
  p.company_name || [p.first_name, p.last_name].filter(Boolean).join(' ') || p.id.slice(0, 8)

/** Affichage des dossiers à valider : liste, fiche, justificatif et décision. */
export function DossierView({
  queue,
  selected,
  email,
  doc,
  done,
}: {
  queue: PendingProfile[]
  selected: PendingProfile | null
  email: string | null
  doc: DossierDocument | null
  done: 'validated' | 'rejected' | null
}) {
  return (
    <div className={a.wrap}>
      <div className={a.queueLayout}>
        <section aria-labelledby="dossiers-title">
          <h1 id="dossiers-title" className={a.h1}>
            {c.title}
          </h1>
          <p className={a.sub}>{c.sub}</p>
          {queue.length === 0 ? (
            <div className={`${shop.panel} ${a.empty}`}>
              <b>{c.empty.title}</b>
              <p>{c.empty.text}</p>
            </div>
          ) : (
            <ul className={a.queue} aria-label={c.listLabel}>
              {queue.map((p) => {
                const on = p.id === selected?.id
                return (
                  <li key={p.id}>
                    <Link
                      href={`/admin?dossier=${p.id}`}
                      className={`${a.qItem} ${on ? a.qOn : ''}`}
                      aria-current={on ? 'true' : undefined}
                      scroll={false}
                    >
                      <AdminAvatar name={nameOf(p)} seed={p.id} />
                      <span className={a.qMain}>
                        <b>{nameOf(p)}</b>
                        <span className={shop.hint}>
                          {[p.city, p.created_at ? adminSince(p.created_at) : null].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className={`${shop.badge} ${shop.badgeGold}`}>{c.badge}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {(selected || done) && (
          <section className={`${shop.panel} ${a.detail}`} aria-label={selected ? nameOf(selected) : undefined}>
            {done && (
              <div className={`${a.banner} ${done === 'rejected' ? a.bannerKo : ''}`} role="status">
                <svg viewBox="0 0 24 24" className={shop.icon} aria-hidden="true">
                  <path d="m5 12 5 5 9-10" />
                </svg>
                {c.done[done]}
              </div>
            )}
            {selected && (
              <>
                <div className={a.detailHead}>
                  <AdminAvatar name={nameOf(selected)} seed={selected.id} large />
                  <span className={a.detailWho}>
                    <b>{nameOf(selected)}</b>
                    <span className={shop.hint}>
                      {c.registered(selected.created_at ? adminSince(selected.created_at) : '', email)}
                    </span>
                    {signupRefLabel(selected.signup_ref) && (
                      <span className={shop.hint}>{c.source(signupRefLabel(selected.signup_ref)!)}</span>
                    )}
                  </span>
                  {selected.country && (
                    <span className={shop.badge}>{countryLabels[selected.country] ?? selected.country}</span>
                  )}
                </div>

                <div className={a.detailGrid}>
                  <div className={a.declared}>
                    <h2 className={a.eyebrow}>{c.declared}</h2>
                    <dl className={a.facts}>
                      {[
                        { k: c.facts.company, v: selected.company_name },
                        { k: c.facts.companyNumber, v: selected.company_number, mono: true },
                        { k: c.facts.vat, v: selected.vat_number, mono: true },
                        { k: c.facts.phone, v: selected.phone },
                        {
                          k: c.facts.address,
                          v: [selected.shop_address, [selected.postal_code, selected.city].filter(Boolean).join(' ')]
                            .filter(Boolean)
                            .join(', '),
                        },
                      ]
                        .filter((f) => f.v)
                        .map((f) => (
                          <div key={f.k} className={a.fact}>
                            <dt>{f.k}</dt>
                            <dd className={f.mono ? a.mono : undefined}>{f.v}</dd>
                          </div>
                        ))}
                    </dl>
                    <DossierChecks dossierId={selected.id} />
                  </div>

                  <div className={a.doc}>
                    <h2 className={a.eyebrow}>{c.documentTitle}</h2>
                    {doc ? (
                      <>
                        {doc.view.isPdf ? (
                          <div className={`${a.docBox} ${a.docPdf}`}>
                            <b>PDF</b>
                            {doc.created_at && (
                              <span className={shop.hint}>{c.documentDeposited(adminLongDate(doc.created_at))}</span>
                            )}
                          </div>
                        ) : (
                          <a
                            href={doc.view.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={a.docBox}
                            aria-label={c.openImage}
                          >
                            {/* <img> et non next/image : le lien signé expire et ne doit pas
                                être mis en cache par l'optimiseur d'images (public). */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={doc.view.url} alt={c.documentAlt(nameOf(selected))} className={a.docImg} />
                          </a>
                        )}
                        {!doc.view.isPdf && doc.created_at && (
                          <span className={shop.hint}>{c.documentDeposited(adminLongDate(doc.created_at))}</span>
                        )}
                        {doc.view.legacyPublic && <span className={shop.hint}>{c.legacyPublic}</span>}
                      </>
                    ) : (
                      <p className={shop.hint}>{c.noDocument}</p>
                    )}
                    <div className={a.docActions}>
                      {doc && doc.view.isPdf && (
                        <a
                          href={doc.view.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
                        >
                          {c.openPdf}
                        </a>
                      )}
                      {registryUrl(selected.country, selected.company_number) ? (
                        <a
                          href={registryUrl(selected.country, selected.company_number)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
                        >
                          {c.registry}
                        </a>
                      ) : (
                        <span className={shop.hint}>{c.registryNone}</span>
                      )}
                      <Link href={`/admin/users/${selected.id}`} className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
                        {c.fullProfile}
                      </Link>
                    </div>
                  </div>
                </div>

                <DossierDecision key={selected.id} userId={selected.id} company={nameOf(selected)} />
              </>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
