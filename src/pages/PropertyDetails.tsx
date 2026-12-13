import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BedDouble, Bath, Calendar, Eye, Flag, Heart, Lock, MapPin, MessageCircle, Phone, Share2, Sofa, Unlock, Home as HomeIcon } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { getProperty } from '../lib/api'
import { PRICES } from '../lib/config'
import { dateShort, waLink, zar } from '../lib/format'
import type { PrivateInfo, Property } from '../lib/types'
import { ErrorBox, Modal, PageSpinner, StatusPill } from '../components/ui'
import { PropertyImage } from '../components/PropertyCard'

const REASONS = ['Fake or misleading listing', 'Property not available', 'Landlord asked for money outside the platform', 'Wrong price or photos', 'Other']

export default function PropertyDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const { profile, favorites, toggleFavorite } = useAuth()
  const [p, setP] = useState<Property | null | undefined>(undefined)
  const [priv, setPriv] = useState<PrivateInfo | null>(null)
  const [img, setImg] = useState(0)
  const [report, setReport] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [details, setDetails] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getProperty(id).then(setP).catch((e) => { setErr(e.message); setP(null) })
    supabase.rpc('increment_views', { pid: id }).then(() => {})
  }, [id])
  useEffect(() => {
    if (!id || !profile) { setPriv(null); return }
    supabase.from('property_private').select('*').eq('property_id', id).maybeSingle().then(({ data }) => setPriv((data as PrivateInfo) ?? null))
  }, [id, profile?.id])

  if (p === undefined) return <PageSpinner />
  if (!p) return <div className="mx-auto max-w-md px-4 py-20 text-center"><h2 className="text-xl font-semibold">Property not found</h2><p className="mt-2 text-ink-soft">{err ?? 'It may have expired or been removed.'}</p><Link to="/browse" className="btn-primary mt-5">Browse properties</Link></div>

  const images = p.property_images ?? []
  const liked = favorites.has(p.id)
  const isStudent = profile?.role === 'student'
  const unlocked = !!priv && (isStudent || profile?.role === 'landlord' || profile?.role === 'admin')
  const owner = !!profile && p.landlord_id === profile.id

  const share = async () => {
    const url = window.location.href
    try { if (navigator.share) await navigator.share({ title: p.title, url }); else { await navigator.clipboard.writeText(url); setMsg('Link copied') } } catch { /* cancelled */ }
  }
  const sendReport = async () => {
    if (!profile) return nav('/login', { state: { from: `/property/${p.id}` } })
    const { error } = await supabase.from('reports').insert({ property_id: p.id, reporter_id: profile.id, reason, details })
    if (error) setErr(error.message); else { setMsg('Thank you. Our team will review this listing.'); setReport(false) }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 text-sm text-ink-soft"><Link to="/browse" className="hover:text-brand">← Back to results</Link></div>
      {msg && <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{msg}</div>}
      <ErrorBox message={err} />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="overflow-hidden rounded-2xl"><PropertyImage src={images[img]?.url} alt={p.title} className="aspect-[16/10] w-full" /></div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{images.map((im, i) => (
              <button key={i} onClick={() => setImg(i)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? 'border-brand' : 'border-transparent'}`}><PropertyImage src={im.url} alt="" className="h-full w-full" /></button>
            ))}</div>
          )}
          <div className="mt-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{p.title}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-ink-soft"><MapPin size={15} />{p.suburb}, {p.city}</p>
            </div>
            <p className="text-2xl font-bold text-brand">{zar(p.monthly_rent)}<span className="text-sm font-normal text-ink-soft"> / month</span></p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={async () => { if (!profile) return nav('/login', { state: { from: `/property/${p.id}` } }); await toggleFavorite(p.id) }} className="btn-outline !py-2"><Heart size={16} className={liked ? 'fill-red-500 text-red-500' : ''} />{liked ? 'Saved' : 'Save'} · {p.likes}</button>
            <button onClick={share} className="btn-outline !py-2"><Share2 size={16} />Share</button>
            {!owner && <button onClick={() => (profile ? setReport(true) : nav('/login', { state: { from: `/property/${p.id}` } }))} className="btn-outline !py-2"><Flag size={16} />Report</button>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[[HomeIcon, 'Type', p.property_type], [BedDouble, 'Bedrooms', p.bedrooms], [Bath, 'Bathrooms', p.bathrooms], [Sofa, 'Furnished', p.furnished ? 'Yes' : 'No']].map(([Icon, k, v]: any) => (
              <div key={k} className="card flex items-center gap-3 p-3"><Icon size={18} className="text-brand" /><div><p className="text-[11px] text-ink-soft">{k}</p><p className="text-sm font-semibold">{v}</p></div></div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
            <span className="flex items-center gap-1.5"><Calendar size={15} />Available {p.available_from ? dateShort(p.available_from) : 'now'}</span>
            <span className="flex items-center gap-1.5"><Eye size={15} />{p.views} views</span>
            <span>Published {dateShort(p.published_at)}</span>
            {p.university && <span>Near {p.university}</span>}
            {owner && <StatusPill status={p.status} />}
          </div>
          <h2 className="mt-8 text-lg font-semibold">About this place</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">{p.description || 'No description provided.'}</p>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-line bg-ink-bg px-5 py-3.5 text-sm font-semibold">{unlocked ? <Unlock size={16} className="text-emerald-600" /> : <Lock size={16} className="text-brand" />}Property contact information</div>
            <div className="space-y-3 p-5">
              {unlocked && priv ? (
                <>
                  <Row k="Exact address" v={priv.exact_address} />
                  <Row k="Phone number" v={priv.phone} href={`tel:${priv.phone}`} />
                  <Row k="WhatsApp" v={priv.whatsapp} />
                  <a href={waLink(priv.whatsapp, `Hi, I'm interested in "${p.title}" in ${p.suburb} that I found on JT Property Rentals.`)} target="_blank" rel="noreferrer" className="btn bg-[#25D366] text-white hover:bg-[#1fb857] w-full"><MessageCircle size={17} />Chat on WhatsApp</a>
                  <a href={`tel:${priv.phone}`} className="btn-outline w-full"><Phone size={16} />Call landlord</a>
                </>
              ) : (
                <>
                  {['Exact address', 'Phone number', 'WhatsApp contact'].map((k) => <Row key={k} k={k} v="••••••••••••" hint="Hidden until payment" />)}
                  <div className="rounded-lg bg-brand-50 p-3 text-center"><p className="text-xs text-ink-soft">One-time access</p><p className="text-3xl font-bold text-brand">R{PRICES.unlock}</p><p className="text-xs text-ink-soft">Per property · no subscription</p></div>
                  {p.is_demo ? <p className="rounded-lg bg-amber-50 p-3 text-center text-sm text-amber-700">Demo listing: contact details are not for sale.</p>
                    : isStudent ? <button onClick={() => nav(`/checkout/unlock/${p.id}`)} className="btn-primary w-full"><Unlock size={16} />Unlock landlord details — R{PRICES.unlock}</button>
                    : !profile ? <button onClick={() => nav('/login', { state: { from: `/property/${p.id}` } })} className="btn-primary w-full">Sign in as a student to unlock</button>
                    : <p className="text-center text-sm text-ink-soft">Only student accounts can unlock contact details.</p>}
                  <p className="text-center text-[11px] text-ink-soft">This is a connection fee. It does not guarantee you will get the property.</p>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>

      {report && (
        <Modal title="Report this listing" onClose={() => setReport(false)}>
          <div className="space-y-3">
            <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
            <textarea className="input min-h-24" placeholder="Tell us more (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
            <button onClick={sendReport} className="btn-danger w-full">Submit report</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Row({ k, v, hint, href }: { k: string; v: string; hint?: string; href?: string }) {
  return (
    <div className="rounded-lg border border-ink-line px-3 py-2.5">
      <p className="text-[11px] text-ink-soft">{k}</p>
      {href ? <a href={href} className="font-semibold text-brand">{v}</a> : <p className="font-semibold tracking-wide">{v}</p>}
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  )
}
