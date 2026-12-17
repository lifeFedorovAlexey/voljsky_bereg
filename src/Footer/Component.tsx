import { getCachedDocument } from '@/utilities/getDocument'
import { getCachedGlobal } from '@/utilities/getGlobals'
import type { SiteHeroBlock } from '@/payload-types'
import { draftMode } from 'next/headers'
import Link from 'next/link'
import React from 'react'


import { CMSLink } from '@/components/Link'
import { Logo } from '@/components/Logo/Logo'
import { YandexMetrika } from '@/components/YandexMetrika'

export async function Footer() {
  const [footerData, contactPage, { isEnabled: draft }] = await Promise.all([
    getCachedGlobal('footer', 1)(),
    getCachedDocument('pages', 'contacts')(),
    draftMode(),
  ])
  const navItems = footerData?.navItems || []
  const contactHero = contactPage && 'layout' in contactPage && contactPage._status === 'published'
    ? contactPage.layout?.find((block): block is SiteHeroBlock => block.blockType === 'siteHero' && block.anchor === 'contacts')
    : undefined
  const phone = contactHero?.buttons?.find(({ url }) => /^tel:\+[1-9]\d{7,14}$/.test(url))

  return (
    <footer className="vb-footer">
      <div className="container vb-footer__inner">
        <div className="vb-footer__top">
          <div className="vb-footer__brand">
            <Link href="/"><Logo /></Link>
            {contactHero?.description && <p>{contactHero.description}</p>}
          </div>
          {phone && <a className="vb-footer__phone" href={phone.url}>{phone.label}</a>}
        </div>
        <div className="vb-footer__bottom">
          <nav aria-label="Навигация внизу страницы">
            {navItems.map(({ link }, i) => (
              <CMSLink key={i} {...link} />
            ))}
          </nav>
          <div className="vb-footer__links">
            <Link href="/contacts#location">Иенево на карте</Link>
            <a href="https://vk.ru/ienevo_bereg">ВКонтакте</a>
            {!draft && <YandexMetrika counterId={115161907} />}
          </div>
        </div>
      </div>
    </footer>
  )
}
