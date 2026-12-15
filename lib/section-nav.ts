// lib/section-nav.ts
import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'
import { getPage } from '@/lib/content'
import { COMPETITIONS_NAV, ORG_NAV } from '@/lib/nav'
import { formatDate } from '@/lib/wca/format'

/** A section page as its tab and the section header (SectionHeader) show it */
export type SectionPage = { href: string; label: string; title: string; lead: string; note: string }
type Header = Omit<SectionPage, 'href' | 'label'>

// An MDX page's header comes from its frontmatter; the note is the last update, '' without one
async function mdxHeader(locale: Locale, slug: string): Promise<Header> {
  const [page, t] = await Promise.all([getPage(locale, slug), getTranslations('common')])
  if (!page) return { title: '', lead: '', note: '' }
  const { title, description, updated } = page.frontmatter
  return { title, lead: description, note: updated ? t('lastUpdated', { date: formatDate(updated, locale) }) : '' }
}

/** The Bilgi pages (the header's Bilgi menu), in tab order */
export async function organizationSection(locale: Locale): Promise<SectionPage[]> {
  const [nav, legal, delegates] = await Promise.all([getTranslations('nav'), getTranslations('legal'), getTranslations('delegates')])
  const headers: Record<(typeof ORG_NAV)[number]['href'], Header | Promise<Header>> = {
    '/hakkimizda': mdxHeader(locale, 'hakkimizda'),
    '/delegeler': { title: nav('delegates'), lead: delegates('description'), note: delegates('source') },
    '/belgeler': { title: legal('documentsTitle'), lead: legal('documentsDescription'), note: legal('documentsLanguageNote') },
    '/guvenli-ortam': mdxHeader(locale, 'guvenli-ortam'),
    '/goruntu-bildirimi': mdxHeader(locale, 'goruntu-bildirimi'),
  }
  return Promise.all(ORG_NAV.map(async ({ href, key }) => ({ href, label: nav(key), ...(await headers[href]) })))
}

/** The Yarışmalar pages (the header's Yarışmalar menu), in tab order */
export async function competitionsSection(locale: Locale): Promise<SectionPage[]> {
  const [nav, competitions] = await Promise.all([getTranslations('nav'), getTranslations('competitions')])
  const headers: Record<(typeof COMPETITIONS_NAV)[number]['href'], Header | Promise<Header>> = {
    // The calendar's note names its source, a line like the guides' last update, so the tabs sit level on all four
    '/yarismalar': { title: competitions('title'), lead: competitions('description'), note: competitions('source') },
    '/yarismalar/ilk-yarismam': mdxHeader(locale, 'yarismalar/ilk-yarismam'),
    '/yarismalar/sss': mdxHeader(locale, 'yarismalar/sss'),
    '/yarismalar/ebeveynler-icin': mdxHeader(locale, 'yarismalar/ebeveynler-icin'),
  }
  return Promise.all(COMPETITIONS_NAV.map(async ({ href, key }) => ({ href, label: nav(key), ...(await headers[href]) })))
}
