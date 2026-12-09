import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Mail, Phone, Star } from 'lucide-react'
import { Facebook, Instagram } from '../../components/ui/BrandIcons'
import useAsync from '../../hooks/useAsync'
import { getSettings, listCategories, listServices } from '../../services/catalog'
import { listPublicStylists } from '../../services/employees'
import { listHairstyles } from '../../services/hairstyles'
import { Wordmark } from '../../components/ui/Logo'
import HeroImage from '../../components/ui/HeroImage'
import Button from '../../components/ui/Button'
import SectionBanner from '../../components/ui/SectionBanner'
import Tabs from '../../components/ui/Tabs'
import { PageLoader } from '../../components/ui/Spinner'
import ServiceIcon from '../../components/booking/ServiceIcon'
import StylistAvatar from '../../components/booking/StylistAvatar'
import { formatClock, formatPeso } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'

const steps = [
  { n: '01', title: 'Create an account', text: 'Register with your name, email and contact number, then log in.' },
  { n: '02', title: 'Pick your service', text: "Browse the barber or girls' salon menu, choose a hairstyle and a barber or stylist. For styling, add your hair length so the price is exact." },
  { n: '03', title: 'Choose a time', text: 'Select a date and an open slot. Times that are already taken are greyed out, so there are no double bookings.' },
  { n: '04', title: 'Show up and track it', text: "The shop confirms your booking and you can follow it from Pending to Completed, or cancel it from your dashboard. Your barber's commission is worked out automatically once the service is done." },
]

export default function Home() {
  const { profile } = useAuth()
  // All home page content comes from the database (no hard-coded prices or names)
  const { data, loading } = useAsync(async () => {
    const [settings, categories, services, stylists, hairstyles] = await Promise.all([
      getSettings(), listCategories(), listServices(), listPublicStylists(), listHairstyles(),
    ])
    return { settings, categories, services, stylists, hairstyles }
  })
  const [tab, setTab] = useState(null)
  const [stylistIndex, setStylistIndex] = useState(0)

  const categoryId = tab ?? data?.categories?.[0]?.id
  const shownServices = useMemo(() => data?.services.filter((s) => s.category_id === categoryId) ?? [], [data, categoryId])

  if (loading) return <PageLoader />
  const { settings, categories, stylists, hairstyles } = data
  const stylist = stylists[stylistIndex % Math.max(stylists.length, 1)]
  const bookHref = profile?.role === 'customer' ? '/book' : profile ? '/' : '/login'

  return (
    <div id="home">
      {/* HERO */}
      <section className="relative mx-auto flex max-w-7xl flex-col items-center px-4 pb-0 pt-10 sm:px-6">
        <Wordmark />
        <div className="relative mt-2 grid w-full items-end gap-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="order-2 text-center md:order-1 md:pb-24 md:text-left">
            <p className="text-sm text-cream/80">Available</p>
            <p className="mt-1 inline-block -rotate-3 bg-orange/30 px-4 py-2 font-display text-2xl tracking-wide text-orange">
              {formatClock(settings?.opening_time)} - {formatClock(settings?.closing_time)}
            </p>
          </div>
          <HeroImage className="order-1 mx-auto max-h-[460px] object-contain md:order-2" />
          <p className="order-3 pb-6 text-center text-lg italic text-cream/80 md:pb-24 md:text-left">Pick your barber, grab a time slot and show up sharp.</p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <SectionBanner title="How it works?" id="how" />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="card rounded-tr-[2rem] p-6 text-center">
              <p className="font-display text-4xl text-orange">{s.n}</p>
              <h3 className="mt-2 font-display text-xl uppercase tracking-wide text-orange">{s.title}</h3>
              <p className="mt-3 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to={bookHref}><Button size="lg">Start booking</Button></Link>
          {!profile && <Link to="/register"><Button size="lg" variant="outline">Create account</Button></Link>}
        </div>
      </section>

      {/* SERVICES */}
      <SectionBanner title="Our services" id="services" />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex justify-center">
          <Tabs value={categoryId} onChange={setTab}
            tabs={categories.map((c) => ({ value: c.id, label: c.name.toLowerCase().includes('men') && !c.name.toLowerCase().includes('women') ? "Boy's menu" : c.name.toLowerCase().includes('women') ? "Girl's menu" : c.name }))} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {shownServices.map((s) => (
            <div key={s.id} className="card flex flex-col items-center rounded-tr-[2rem] p-6 text-center">
              <ServiceIcon name={s.name} size={36} />
              <h3 className="mt-3 font-bold uppercase text-orange">{s.name}</h3>
              <p className="mt-2 flex-1 text-sm text-muted">{s.description}</p>
              <p className="mt-3 text-xs text-muted">{s.duration_minutes} min</p>
              <p className="mt-3 text-xs font-semibold">Starting at{s.length_prices?.length ? ' (by hair length)' : ''}</p>
              <p className="font-display text-2xl tracking-wide">{formatPeso(s.length_prices?.length ? Math.min(...s.length_prices.map((l) => l.price)) : s.price)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HAIRSTYLES */}
      <SectionBanner title="Hairstyle gallery" subtitle="Choose the exact look you want" id="hairstyles" />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {hairstyles.slice(0, 10).map((h) => (
            <figure key={h.id} className="card overflow-hidden">
              <img src={h.image_url} alt={h.name} className="aspect-square w-full object-cover" loading="lazy" />
              <figcaption className="p-3 text-center">
                <p className="text-sm font-semibold text-cream">{h.name}</p>
                <p className="text-xs text-muted">{h.category?.name}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-6 text-center"><Link to="/hairstyles"><Button variant="outline">View full gallery</Button></Link></div>
      </section>

      {/* STYLISTS */}
      <SectionBanner title="Meet your stylists" subtitle="Choose who takes care of you" id="stylists" />
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        {stylist ? (
          <div className="grid items-center gap-8 md:grid-cols-[280px_auto_1fr]">
            <StylistAvatar stylist={stylist} className="mx-auto aspect-[4/5] w-full max-w-[280px] border border-orange !rounded-3xl text-6xl" />
            <div className="flex justify-center gap-3 md:flex-col">
              <button onClick={() => setStylistIndex((i) => (i - 1 + stylists.length) % stylists.length)} aria-label="Previous stylist"
                className="grid size-10 place-items-center rounded-full border border-orange text-orange hover:bg-orange hover:text-ink"><ArrowLeft size={18} /></button>
              <button onClick={() => setStylistIndex((i) => (i + 1) % stylists.length)} aria-label="Next stylist"
                className="grid size-10 place-items-center rounded-full border border-orange text-orange hover:bg-orange hover:text-ink"><ArrowRight size={18} /></button>
            </div>
            <div className="text-center md:text-left">
              <h3 className="text-4xl font-bold text-orange">{stylist.full_name}</h3>
              <p className="mt-2 text-sm font-semibold text-orange">{stylist.specialty}</p>
              <p className="mt-4 text-sm italic text-cream/80">{stylist.years_experience} years of experience</p>
              {stylist.avg_rating && <p className="mt-2 flex items-center justify-center gap-1 text-sm text-orange xl:justify-start"><Star size={14} fill="currentColor" /> {stylist.avg_rating} / 5</p>}
              <p className="mt-4 italic text-cream/70">{stylist.bio}</p>
              <p className="mt-4 text-xs text-muted">{stylistIndex % stylists.length + 1} of {stylists.length}</p>
            </div>
          </div>
        ) : <p className="text-center text-muted">Stylists will appear here once the shop adds them.</p>}
      </section>

      {/* CONTACTS */}
      <SectionBanner title="Contacts" id="contacts" />
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="card grid gap-6 p-6 md:grid-cols-3">
          <div>
            <h3 className="font-bold uppercase text-orange">Address</h3>
            <p className="mt-2 italic text-orange/90">{settings?.address}</p>
          </div>
          <div>
            <h3 className="font-bold uppercase text-orange">Contact & hours</h3>
            {settings?.contact_number && <p className="mt-2 flex items-center gap-2 text-sm"><Phone size={14} className="text-orange" /> {settings.contact_number}</p>}
            {settings?.email && <p className="mt-1 flex items-center gap-2 text-sm break-all"><Mail size={14} className="text-orange" /> {settings.email}</p>}
            <p className="mt-1 text-sm text-muted">Open daily {formatClock(settings?.opening_time)} - {formatClock(settings?.closing_time)}</p>
          </div>
          <div className="md:text-right">
            <h3 className="font-bold uppercase text-orange">Social media</h3>
            <div className="mt-3 flex gap-3 md:justify-end">
              {settings?.email && <a href={`mailto:${settings.email}`} aria-label="Email" className="text-orange hover:text-cream"><Mail /></a>}
              {settings?.facebook_url && <a href={settings.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook" className="text-orange hover:text-cream"><Facebook /></a>}
              {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" className="text-orange hover:text-cream"><Instagram /></a>}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
