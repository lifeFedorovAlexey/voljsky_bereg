import Link from 'next/link'
import React from 'react'

import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { getBookingHref } from '@/modules/booking/getBookingHref'
import { YclientsBookingDialog } from '@/modules/booking/YclientsBookingDialog'
import { IllustratedSitePlan } from '@/modules/booking-map/IllustratedSitePlan'
import { TestimonialsSection } from '@/modules/guest-reviews/TestimonialsSection'
import { SeasonalCover } from './SeasonalCover'
import type {
  Media as MediaResource,
} from '@/payload-types'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

type ButtonData = { id?: string | null; label?: string | null; newTab?: boolean | null; url?: string | null; variant?: string | null }
type BlockItem = {
  answer?: string | null
  author?: string | null
  bookingUrl?: string | null
  caption?: string | null
  capacity?: number | null
  bedrooms?: number | null
  features?: { id?: string | null; text?: string | null }[] | null
  featured?: boolean | null
  icon?: string | null
  id?: string | null
  image?: number | MediaResource | null
  label?: string | null
  name?: string | null
  number?: string | null
  price?: string | null
  priceNote?: string | null
  question?: string | null
  rating?: number | null
  season?: string | null
  actionLabel?: string | null
  status?: string | null
  summary?: string | null
  text?: string | null
  title?: string | null
  url?: string | null
  value?: string | null
  x?: number | null
  y?: number | null
}

type BlockData = {
  address?: string | null
  anchor?: string | null
  blockType?: string
  compactMap?: boolean
  body?: SerializedEditorState | null
  bookingMap?: unknown
  buttonLabel?: string | null
  buttons?: ButtonData[] | null
  composition?: string | null
  description?: string | null
  disableInnerContainer?: boolean
  email?: string | null
  eyebrow?: string | null
  fallbackText?: string | null
  filters?: BlockItem[] | null
  height?: string | null
  season?: string | null
  image?: number | MediaResource | null
  imagePosition?: string | null
  items?: BlockItem[] | null
  images?: BlockItem[] | null
  latitude?: number | string | null
  layout?: string | null
  longitude?: number | string | null
  mapEmbedUrl?: string | null
  maxItems?: number | string | null
  objects?: BlockItem[] | null
  overlay?: number | null
  phone?: string | null
  planImage?: number | MediaResource | null
  showForm?: boolean | null
  theme?: string | null
  title?: string | null
  workingHours?: string | null
  yclientsUrl?: string | null
}

type Renderer = React.ComponentType<BlockData>

const Section = ({ children, block, className = '', hideHeader = false }: { children: React.ReactNode; block: BlockData; className?: string; hideHeader?: boolean }) => {
  const hasHeader = block.eyebrow || block.title || block.description

  return (
    <section
      className={`vb-section vb-section--${block.theme || 'light'} ${className}`.trim()}
      id={block.anchor || undefined}
    >
      <div className="container">
        {hasHeader && (
          <div className={hideHeader ? 'vb-section__header vb-sr-only' : 'vb-section__header'}>
            {block.eyebrow && <p className="vb-eyebrow">{block.eyebrow}</p>}
            {block.title && <h2 className="vb-title">{block.title}</h2>}
            {block.description && <p className="vb-lead">{block.description}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

const Image = ({
  resource,
  className = '',
  alt = '',
  priority = false,
  size,
}: {
  resource?: number | MediaResource | null
  className?: string
  alt?: string
  priority?: boolean
  size?: string
}) =>
  resource && typeof resource === 'object' ? (
    <Media
      alt={alt}
      className={className}
      imgClassName="object-cover"
      loading={priority ? 'eager' : undefined}
      priority={priority}
      resource={resource as never}
      size={size}
    />
  ) : null

const getMediaAlt = (resource?: number | MediaResource | null) =>
  typeof resource === 'object' && resource && typeof resource.alt === 'string' ? resource.alt : ''

const Buttons = ({ items }: { items?: ButtonData[] | null }) =>
  Array.isArray(items) && items.length ? (
    <div className="vb-buttons">
      {items.map((item, index) => {
        const href = item.url || '#'
        // Native navigation replaces an existing fragment even on the first hydrated click.
        const ButtonLink = href.includes('#') ? 'a' : Link
        const variant = item.variant === 'secondary' ? ' vb-button--secondary' : item.variant === 'link' ? ' vb-button--link' : ''
        return (
          <ButtonLink className={`vb-button${variant}`} href={href} key={item.id || index} target={item.newTab ? '_blank' : undefined}>
            {item.label}
          </ButtonLink>
        )
      })}
    </div>
  ) : null

const SiteHeroRenderer: Renderer = (block) => {
  const split = block.composition === 'split'
  const hasMedia = Boolean(block.image && typeof block.image === 'object')
  const panorama = hasMedia && block.anchor === 'home-hero' && !split
  const isSunsetCover = Boolean(block.image && typeof block.image === 'object' &&
    /^ienevo-sunset-hero(?:-\d+)?\.jpe?g$/i.test(block.image.filename || ''))
  const panoramaSizes = '(max-width: 640px) 960px, 100vw'
  const content = (
    <div className="vb-hero__content">
      {block.eyebrow && <p className="vb-eyebrow">{block.eyebrow}</p>}
      <h1>{block.title}</h1>
      {block.season && <p className="vb-hero__season">{block.season}</p>}
      {block.description && <p>{block.description}</p>}
      <Buttons items={block.buttons} />
    </div>
  )

  return (
    <section
      className={`vb-hero ${split && hasMedia ? 'vb-hero--split' : 'vb-hero--large'}${panorama ? ' vb-hero--panorama' : ''}${block.theme === 'light' ? ' vb-hero--light' : ''}${block.height === 'compact' ? ' vb-hero--compact' : ''}${String(block.title || '').length > 34 ? ' vb-hero--long-title' : ''}${hasMedia ? '' : ' vb-hero--text-only'}`}
      id={block.anchor || undefined}
    >
      {panorama ? (
        <>
          <div className="container">{content}</div>
          <SeasonalCover animated={isSunsetCover} sizes={panoramaSizes}>
            <Image
              alt={getMediaAlt(block.image)}
              priority
              resource={block.image}
              size={panoramaSizes}
            />
          </SeasonalCover>
          <div aria-hidden="true" className="vb-hero__overlay" />
        </>
      ) : split && hasMedia ? (
        <div className="container vb-hero__inner">
          <Image
            alt={getMediaAlt(block.image)}
            className="vb-hero__media"
            priority
            resource={block.image}
            size="(max-width: 900px) 100vw, 42vw"
          />
          {content}
        </div>
      ) : (
        <>
          <Image
            alt=""
            className="vb-hero__media"
            priority
            resource={block.image}
            size="100vw"
          />
          {hasMedia && <div className="vb-hero__overlay" />}
          <div className="container">{content}</div>
        </>
      )}
    </section>
  )
}

const SplitContentRenderer: Renderer = (block) => (
  <section
    className={`vb-section vb-section--${block.theme || 'light'} vb-section--split`}
    id={block.anchor || undefined}
  >
    <div className="container">
      <div className={`vb-split vb-split--${block.imagePosition || 'right'}`}>
        <Image alt={getMediaAlt(block.image)} className="vb-split__media" resource={block.image} />
        <div className="vb-split__content">
          {block.eyebrow && <p className="vb-eyebrow">{block.eyebrow}</p>}
          {block.title && <h2 className="vb-title">{block.title}</h2>}
          {block.body ? (
            <RichText className="vb-richtext" data={block.body} enableGutter={false} />
          ) : block.description ? (
            <p className="vb-lead">{block.description}</p>
          ) : null}
          <Buttons items={block.buttons} />
        </div>
      </div>
    </div>
  </section>
)

const CardGrid: Renderer = (block) => (
  <Section block={block} className={`vb-section--${block.blockType}`} hideHeader={block.anchor === 'water-activities'}>
    <div className={`vb-grid vb-grid--${block.blockType}`}>
      {block.items?.map((item, index) => {
        const hasMedia = item.image && typeof item.image === 'object'
        const isActivity = block.blockType === 'activities'
        const text = item.text || item.summary
        const season = isActivity && item.season
        const Title = block.title ? 'h3' : 'h2'

        return (
          <article className={`vb-card vb-card--${hasMedia ? 'media' : 'feature'}${isActivity ? ' vb-activity-card' : ''}`} key={item.id || index}>
            {hasMedia && <div className={isActivity ? 'vb-activity-card__media' : undefined}><Image alt={getMediaAlt(item.image)} resource={item.image} size={isActivity ? '(max-width: 640px) calc(100vw - 40px), (max-width: 1240px) 48vw, 588px' : undefined} /></div>}
            {item.icon && <span className="vb-card__icon">{item.icon}</span>}
            <Title>{item.title || item.name}</Title>
            {(season || text) && (
              <p>{season && <span className="vb-activity-card__season">{season}</span>}{season && text && ' · '}{text}</p>
            )}
            {item.price && <strong>{item.price}</strong>}
            {item.url && (
              <Link className={isActivity ? 'vb-text-link vb-activity-card__action' : 'vb-button vb-button--small vb-card__action'} href={item.url}>
                {isActivity ? item.actionLabel || 'Подробнее →' : 'Подробнее'}
              </Link>
            )}
          </article>
        )
      })}
    </div>
  </Section>
)

const StaysRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--stays">
    <div className="vb-grid vb-grid--stays">
      {block.items?.map((item, index) => {
        const hasMedia = item.image && typeof item.image === 'object'
        const features = Array.isArray(item.features)
          ? item.features.filter((feature) => typeof feature?.text === 'string' && feature.text.trim())
          : []
        const hasCapacity = typeof item.capacity === 'number' && item.capacity > 0
        const hasBedrooms = typeof item.bedrooms === 'number' && item.bedrooms > 0
        const hasIndividualAction = typeof item.bookingUrl === 'string' && item.bookingUrl.trim().length > 0
        const bedroomWord = item.bedrooms === 1 ? 'спальня' : item.bedrooms && item.bedrooms < 5 ? 'спальни' : 'спален'
        const Title = block.title ? 'h3' : 'h2'

        return (
          <article className={`vb-stays-card${hasMedia ? ' vb-stays-card--media' : ''}`} key={item.id || index}>
            {hasMedia && (
              <div className="vb-stays-card__media">
                <Image alt={getMediaAlt(item.image)} resource={item.image} size="(max-width: 640px) calc(100vw - 40px), (max-width: 1240px) 48vw, 588px" />
              </div>
            )}
            <div className="vb-stays-card__body">
              <Title>{item.name || item.title}</Title>
              {(item.summary || item.text) && <p>{item.summary || item.text}</p>}
              {(hasCapacity || hasBedrooms) && <p className="vb-stays-card__facts">{hasCapacity ? `До ${item.capacity} гостей` : null}{hasCapacity && hasBedrooms ? ' · ' : null}{hasBedrooms ? `${item.bedrooms} ${bedroomWord}` : null}</p>}
              {features.length > 0 && <p className="vb-stays-card__features">{features.map((feature) => feature.text?.trim()).filter(Boolean).join(' · ')}</p>}
              <Link
                aria-label={hasIndividualAction ? `Уточнить даты: ${item.name || item.title}` : `Телефон и контакты: ${item.name || item.title}`}
                className="vb-text-link vb-stays-card__action"
                href={hasIndividualAction ? item.bookingUrl! : '/contacts#contacts'}
                target={hasIndividualAction && /^https?:\/\//.test(item.bookingUrl!) ? '_blank' : undefined}
              >
                {hasIndividualAction ? 'Уточнить даты →' : 'Телефон и контакты →'}
              </Link>
            </div>
          </article>
        )
      })}
    </div>
  </Section>
)

const FeatureGridRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--featureGrid">
    <ul className="vb-feature-strip">
      {block.items?.map((item, index) => (
        <li className="vb-feature-strip__item" key={item.id || index}>
          <h3>{item.title}</h3>
          {item.text && <p>{item.text}</p>}
        </li>
      ))}
    </ul>
  </Section>
)

const GalleryRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--gallery">
    <div className={`vb-gallery vb-gallery--${block.layout || 'mosaic'}${block.images?.length === 2 ? ' vb-gallery--two-up' : ''}`}>
      {block.images?.map((item, index) => (
        <figure key={item.id || index}>
          <Image alt={getMediaAlt(item.image)} resource={item.image} size={block.images?.length === 2 ? '(max-width: 640px) calc(100vw - 40px), (max-width: 1240px) 48vw, 588px' : undefined} />
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  </Section>
)

const PricingRenderer: Renderer = (block) => {
  const isHouseRates = block.anchor === 'house-prices'

  return (
    <Section block={block} className="vb-section--pricing">
      <div className="vb-pricing-grid">
        {block.items?.map((item, index) => (
          <article
            className={`vb-pricing-card${item.featured ? ' vb-pricing-card--featured' : ''}${isHouseRates ? ' vb-pricing-card--house-rate' : ''}`}
            key={item.id || index}
          >
            {isHouseRates ? (
              <>
                <h3>{item.price}</h3>
                <p>{item.title}</p>
              </>
            ) : (
              <>
                <h3>{item.title}</h3>
                <strong>{item.price}</strong>
                {item.text && <p>{item.text}</p>}
              </>
            )}
          </article>
        ))}
      </div>
      <Buttons items={block.buttons} />
    </Section>
  )
}

const MapPlanRenderer: Renderer = (block) => {
  return (
    <Section block={{ ...block, eyebrow: block.eyebrow || 'Знакомство с территорией', title: block.title || 'Найдите своё место у Волги' }} className="vb-section--map">
      <IllustratedSitePlan value={block.bookingMap} />
    </Section>
  )
}

const LocationMapRenderer: Renderer = (block) => {
  const latitude = Number(block.latitude)
  const longitude = Number(block.longitude)

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) return null

  const latitudeLabel = latitude.toFixed(6)
  const longitudeLabel = longitude.toFixed(6)
  const marker = `${latitudeLabel},${longitudeLabel}`
  const bbox = [
    longitude - 0.012,
    latitude - 0.006,
    longitude + 0.012,
    latitude + 0.006,
  ].map((coordinate) => coordinate.toFixed(6)).join(',')
  const embedParams = new URLSearchParams({ bbox, layer: 'mapnik', marker })
  const mapHref = `https://www.openstreetmap.org/?mlat=${latitudeLabel}&mlon=${longitudeLabel}#map=15/${latitudeLabel}/${longitudeLabel}`

  return (
    <Section block={block} className="vb-section--location-map" hideHeader={block.compactMap}>
      <div className="vb-location-map">
        <div className="vb-location-map__meta">
          <div>
            {!block.compactMap && block.address && <p className="vb-location-map__address">{block.address}</p>}
            <p className="vb-location-map__coordinates">{latitudeLabel}, {longitudeLabel}</p>
          </div>
          <a href={mapHref} rel="noreferrer" target="_blank">{block.compactMap ? 'Открыть карту' : 'Открыть точку на карте'}</a>
        </div>
        <iframe
          className="vb-location-map__canvas"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.openstreetmap.org/export/embed.html?${embedParams.toString()}`}
          title="Карта расположения Иенево. Берег"
        />
      </div>
    </Section>
  )
}

const TestimonialsRenderer: Renderer = (block) => <TestimonialsSection block={block} />

const FaqRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--faq">
    <div className="vb-faq">
      {block.items?.map((item, index) => (
        <details key={item.id || index}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  </Section>
)

const PromoRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--promo">
    <Image alt="" resource={block.image} />
    <Buttons items={block.buttons} />
  </Section>
)

const telephoneHref = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('8')) return `+7${digits.slice(1)}`
  if (digits.length === 11 && digits.startsWith('7')) return `+${digits}`
  if (phone.trim().startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`
  return null
}

const ContactsRenderer: Renderer = (block) => (
  <Section block={block} className="vb-section--contacts">
    <address className="vb-contacts">
      {block.address && <p>{block.address}</p>}
      {block.phone && <a href={telephoneHref(block.phone) ? `tel:${telephoneHref(block.phone)}` : undefined}>{block.phone}</a>}
      {block.email && <a href={`mailto:${block.email}`}>{block.email}</a>}
      {block.workingHours && <p>{block.workingHours}</p>}
    </address>
    {block.mapEmbedUrl && <iframe className="vb-map" loading="lazy" src={block.mapEmbedUrl} title="Карта проезда" />}
  </Section>
)

export const isUnavailableBooking = (block?: BlockData) => {
  if (!block || block.blockType !== 'booking') return false

  const href = getBookingHref(block.yclientsUrl || process.env.NEXT_PUBLIC_YCLIENTS_URL)
  return href.includes('#booking-setup')
}

export const ContactBookingRenderer = ({
  booking,
  contact,
}: {
  booking: BlockData
  contact: BlockData
}) => (
  <section
    className={`vb-section vb-section--${contact.theme || 'light'} vb-section--contact-service`}
    id={contact.anchor || booking.anchor || undefined}
  >
    <div className="container">
      <div className="vb-section__header">
        {contact.eyebrow && <p className="vb-eyebrow">{contact.eyebrow}</p>}
        {contact.title && <h2 className="vb-title">{contact.title}</h2>}
        {contact.description && <p className="vb-lead">{contact.description}</p>}
      </div>

      <div className="vb-contact-service">
        <address className="vb-contact-service__details">
          {contact.address && <p>{contact.address}</p>}
          {contact.phone && <a href={telephoneHref(contact.phone) ? `tel:${telephoneHref(contact.phone)}` : undefined}>{contact.phone}</a>}
          {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
          {contact.workingHours && <p>{contact.workingHours}</p>}
        </address>

        <div className="vb-contact-service__booking" id="booking-setup">
          <p className="vb-contact-service__label">Бронирование</p>
          <p>{booking.fallbackText || 'Онлайн-запись скоро появится. Свяжитесь с нами по телефону.'}</p>
        </div>
      </div>

      {contact.mapEmbedUrl && (
        <iframe className="vb-map" loading="lazy" src={contact.mapEmbedUrl} title="Карта проезда" />
      )}
    </div>
  </section>
)

const BookingRenderer: Renderer = (block) => {
  const href = getBookingHref(block.yclientsUrl || process.env.NEXT_PUBLIC_YCLIENTS_URL)
  const configured = !href.includes('#booking-setup')
  const nativeFlow = process.env.NODE_ENV !== 'test' && (process.env.YCLIENTS_NATIVE_FLOW === 'true' || process.env.YCLIENTS_DEMO_MODE === 'true')

  if (!configured) return null

  return (
    <Section
      block={nativeFlow ? { ...block, description: null, eyebrow: null } : block}
      className="vb-section--booking"
    >
      <div className="vb-booking-actions">
        <YclientsBookingDialog
          buttonLabel={block.buttonLabel || 'Забронировать'}
          description={nativeFlow ? '' : block.description || ''}
          href={href}
          nativeFlow={nativeFlow}
          title={block.title || 'Бронирование'}
        />
        {block.anchor === 'booking' && <Link className="vb-text-link" href="/contacts#contacts">Телефон и контакты</Link>}
      </div>
    </Section>
  )
}

export const blockRenderers: Record<string, Renderer> = {
  siteHero: SiteHeroRenderer,
  splitContent: SplitContentRenderer,
  featureGrid: FeatureGridRenderer,
  gallery: GalleryRenderer,
  pricing: PricingRenderer,
  stays: StaysRenderer,
  mapPlan: MapPlanRenderer,
  locationMap: LocationMapRenderer,
  activities: CardGrid,
  testimonials: TestimonialsRenderer,
  faq: FaqRenderer,
  promo: PromoRenderer,
  contacts: ContactsRenderer,
  booking: BookingRenderer,
}
