import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, KeyRound, Search, ShieldCheck } from 'lucide-react'
import FilterBar from '../components/FilterBar'
import PropertyCard, { PropertyGridSkeleton } from '../components/PropertyCard'
import { filtersToParams, searchProperties, type Filters } from '../lib/api'
import type { Property } from '../lib/types'
import { PRICES } from '../lib/config'
import { Empty } from '../components/ui'

function Section({ title, to, children }: { title: string; to?: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
      <div className="mb-5 flex items-end justify-between"><h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>{to && <Link to={to} className="flex items-center gap-1 text-sm font-medium text-brand">View all <ArrowRight size={15} /></Link>}</div>
      {children}
    </section>
  )
}

export default function Home() {
  const nav = useNavigate()
  const [filters, setFilters] = useState<Filters>({})
  const [recent, setRecent] = useState<Property[] | null>(null)
  const [popular, setPopular] = useState<Property[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    searchProperties({}, { limit: 8 }).then((r) => setRecent(r.items)).catch((e) => { setError(e.message); setRecent([]) })
    searchProperties({}, { limit: 4, order: 'popular' }).then((r) => setPopular(r.items)).catch(() => setPopular([]))
  }, [])

  return (
    <>
      <section className="border-b border-ink-line bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-brand shadow-card"><BadgeCheck size={14} />Verified student accommodation across South Africa</p>
          <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Find your next student home, <span className="text-brand">without the hassle.</span></h1>
          <p className="mt-3 max-w-xl text-ink-soft">Browse rooms, apartments and houses for free. Pay only {`R${PRICES.unlock}`} once to unlock the landlord's address, phone and WhatsApp.</p>
          <div className="mt-7 rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-line sm:p-4">
            <FilterBar value={filters} onChange={setFilters} onSearch={() => nav('/browse?' + filtersToParams(filters))} />
          </div>
        </div>
      </section>

      <Section title="Recently published" to="/browse">
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        {recent === null ? <PropertyGridSkeleton /> : recent.length === 0 ? (
          <Empty icon={<Search size={36} />} title="No listings yet" hint="New properties appear here as soon as landlords publish them." />
        ) : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{recent.map((p) => <PropertyCard key={p.id} p={p} />)}</div>}
      </Section>

      {popular && popular.length > 0 && (
        <Section title="Popular with students" to="/browse">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{popular.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
        </Section>
      )}

      <section id="how" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [Search, 'Search for free', 'Photos, price, suburb and availability are public. Filter by university, budget and bedrooms.'],
            [KeyRound, `Unlock for R${PRICES.unlock}`, 'One-time payment per property gives permanent access to the exact address, phone and WhatsApp.'],
            [ShieldCheck, 'Listings are reviewed', 'Every ad is approved by an administrator and you can report anything suspicious.'],
          ].map(([Icon, t, d]: any) => (
            <div key={t} className="card p-5"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand"><Icon size={20} /></span><h3 className="mt-3 font-semibold">{t}</h3><p className="mt-1 text-sm text-ink-soft">{d}</p></div>
          ))}
        </div>
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div><h3 className="text-xl font-bold">Own a property near a campus?</h3><p className="mt-1 text-sm text-blue-100">Publish for R{PRICES.publication} and reach students for {PRICES.listingDays} days.</p></div>
          <Link to="/for-landlords" className="btn bg-white text-brand hover:bg-blue-50">Advertise now <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  )
}
