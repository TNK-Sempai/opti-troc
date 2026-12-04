'use client'
import { CONSENT_EVENT } from "@/lib/analytics";

import { useId, useState, useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { Facebook, Instagram, Linkedin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCopy } from "@/i18n/use-copy";
import { isLinkAvailable, SOCIAL_URLS } from "@/lib/site";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";

/** Même seuil que l'accordéon dans globals.css (.ot-fx, 640 px). */
const ACCORDION_QUERY = "(max-width: 639.98px)";

function subscribeAccordion(onChange: () => void) {
  const media = window.matchMedia(ACCORDION_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useIsAccordion() {
  return useSyncExternalStore(
    subscribeAccordion,
    () => window.matchMedia(ACCORDION_QUERY).matches,
    () => false
  );
}

/** Ordre d'affichage : LinkedIn, Instagram, Facebook. */
const SOCIAL_KEYS = ["linkedin", "instagram", "facebook"] as const;

/** Icônes simples, au trait, de la couleur du texte. */
const SOCIAL_ICONS = { linkedin: Linkedin, instagram: Instagram, facebook: Facebook } as const;

export default function Footer() {
  const { brandCopy, footerCopy } = useCopy("common");
  const t = useTranslations("common");
  const isAccordion = useIsAccordion();
  const [openIndex, setOpenIndex] = useState(-1);
  const baseId = useId();

  // Rouvre le bandeau sans recharger la page (bloc 14) : un refus coupe GA4
  // tout de suite et supprime ses cookies (lib/analytics.ts).
  const resetConsent = () => {
    window.dispatchEvent(new Event(CONSENT_EVENT));
  };

  const socials = SOCIAL_KEYS.filter((key) => SOCIAL_URLS[key] !== "");

  return (
    <footer className="ot-fx">
      <div className="ot-fx-in">
        <div className="ot-fx-top">
          <div className="ot-fx-brand">
            <span className="ot-fx-logo">
              <span className="ot-logo-img">
                <Image src="/opti-troc-symbole-rond.png" alt="" fill sizes="36px" />
              </span>
              {brandCopy.name}
            </span>
            <p>{footerCopy.tagline}</p>
            {socials.length > 0 && (
              <nav className="ot-fx-soc" aria-label={footerCopy.socialLabel}>
                {socials.map((key) => {
                  const Icon = SOCIAL_ICONS[key];
                  return (
                    <a
                      key={key}
                      href={SOCIAL_URLS[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("footerCopy.socialAria", { network: footerCopy.social[key] })}
                    >
                      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                      {footerCopy.social[key]}
                    </a>
                  );
                })}
              </nav>
            )}
          </div>

          {footerCopy.columns.map((column, index) => {
            const isOpen = openIndex === index;
            const listId = `${baseId}-col-${index}`;
            return (
              <nav
                key={column.title}
                className={`ot-fx-col${isOpen ? " is-open" : ""}`}
                aria-label={column.title}
              >
                <h2>
                  {isAccordion ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={listId}
                      onClick={() => setOpenIndex(isOpen ? -1 : index)}
                    >
                      {column.title}
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  ) : (
                    column.title
                  )}
                </h2>
                <ul id={listId}>
                  {column.links.filter(isLinkAvailable).map((link) => (
                    <li key={link.href}>
                      <Link href={link.href}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            );
          })}
        </div>

        <div className="ot-fx-bar">
          <p>{footerCopy.copyright}</p>
          <div className="ot-fx-bar-r">
            <LocaleSwitcher />
            <a href={`mailto:${footerCopy.email}`}>
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              {footerCopy.email}
            </a>
            <button type="button" onClick={resetConsent}>
              {footerCopy.cookies}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
