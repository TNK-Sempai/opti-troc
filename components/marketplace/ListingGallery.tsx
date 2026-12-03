'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import Image from 'next/image'
import { listingCopy } from '@/lib/copy/listing'
import s from '@/components/shop/shop.module.css'

interface ListingGalleryProps {
  title: string
  photos: { id: string; photo_url: string }[]
  /** Sans photo : pictogramme d'un produit (bloc 13). */
  fallback?: ReactNode
}

/** Grande photo avec compteur, miniatures cliquables au clavier. */
export function ListingGallery({ title, photos, fallback }: ListingGalleryProps) {
  const [current, setCurrent] = useState(0)
  const { gallery } = listingCopy
  const total = photos.length
  const photo = photos[current]

  return (
    <div role="group" aria-label={gallery.label}>
      <div className={s.main}>
        {photo ? (
          <Image
            src={photo.photo_url}
            alt={gallery.photoAlt(title, current + 1)}
            fill
            priority
            sizes="(max-width: 1100px) 100vw, 780px"
          />
        ) : (
          fallback ?? <span className={s.cardEmpty}>{gallery.empty}</span>
        )}
        {total > 1 && (
          <span className={s.counter} aria-live="polite">
            {gallery.counter(current + 1, total)}
          </span>
        )}
      </div>
      {total > 1 && (
        <ul className={s.thumbs}>
          {photos.map((p, index) => (
            <li key={p.id}>
              <button
                type="button"
                className={s.thumb}
                aria-label={gallery.thumb(index + 1, total)}
                aria-current={index === current ? 'true' : undefined}
                onClick={() => setCurrent(index)}
              >
                <Image src={p.photo_url} alt="" fill sizes="190px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
