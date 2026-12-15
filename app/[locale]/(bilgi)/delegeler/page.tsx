import type { Metadata } from 'next'
import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'
import { DataUnavailable } from '@/components/DataUnavailable'
import { pageMeta } from '@/lib/metadata'
import { mapLimit, WCA_BASE, wcaFetch } from '@/lib/wca/client'

// Maintain only the local roster here. Names, roles and photos come from the WCA profiles.
const DELEGATE_IDS = ['2019TEME01', '2022BUYU03']

type Person = {
  name: string
  wca_id: string
  delegate_status: 'trainee_delegate' | 'junior_delegate' | 'delegate' | 'regional_delegate' | 'senior_delegate' | null
  avatar: { thumb_url: string; is_default: boolean }
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const t = await getTranslations('delegates')
  const nav = await getTranslations('nav')
  return pageMeta(locale, '/delegeler', { title: nav('delegates'), description: t('description') })
}

export default async function Page() {
  const t = await getTranslations('delegates')
  const common = await getTranslations('common')
  const profiles = await mapLimit(DELEGATE_IDS, 6, (id) => wcaFetch<{ person: Person }>(`/api/v0/persons/${id}`, 86400))
  const delegates = profiles.flatMap((profile) => {
    const person = profile?.person
    if (!person?.delegate_status) return []
    return [{ ...person, role: t(person.delegate_status) }]
  })

  if (!delegates.length) return <DataUnavailable href={`${WCA_BASE}/delegates`} />

  return (
    <ul className="flex flex-wrap justify-center gap-y-8 sm:gap-y-10">
      {delegates.map(({ name, wca_id, role, avatar }, index) => (
        <li key={wca_id} className="w-1/2 min-w-0 sm:w-1/3">
          <a
            href={`${WCA_BASE}/persons/${wca_id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full flex-col items-center px-1 py-2 text-center sm:px-3"
          >
            <div className="grid size-24 place-items-center overflow-hidden rounded-full bg-bg-2 ring-2 ring-brand ring-offset-4 ring-offset-bg motion-safe:transition-transform group-hover:scale-105 sm:size-28">
              {avatar.is_default ? (
                <span aria-hidden="true" className="text-4xl font-bold text-fg-2">{name[0]}</span>
              ) : (
                <Image
                  src={avatar.thumb_url}
                  alt=""
                  width={100}
                  height={100}
                  loading={index < 3 ? 'eager' : 'lazy'}
                  className="size-full object-cover"
                />
              )}
            </div>
            <h2 className="mt-5 grid max-w-full grow place-items-center text-base leading-tight font-bold text-balance normal-case [font-stretch:normal] [overflow-wrap:anywhere] sm:text-xl">
              {name}
            </h2>
            <p className="mt-1 text-sm text-balance text-fg-2">{role}</p>
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink underline-offset-2 group-hover:underline">
              <span className="sr-only">{common('wcaProfile')} </span>
              {wca_id}
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3.5 12.5 12 4M4.5 4H12v7.5" />
              </svg>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
