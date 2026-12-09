export default function SectionBanner({ title, subtitle, id }) {
  return (
    <div id={id} className="section-banner scroll-mt-16">
      <h2 className="font-sans text-3xl font-extrabold uppercase sm:text-5xl">{title}</h2>
      {subtitle && <p className="mt-1 text-sm font-semibold">{subtitle}</p>}
    </div>
  )
}
