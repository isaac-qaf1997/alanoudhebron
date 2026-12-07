// Cross-stitch (tatreez) ornaments drawn as SVG. The motif is generated from a
// small grid so it stays crisp at any size and adds no image weight.

type Stitch = { x: number; y: number; accent: boolean }

/** A concentric diamond motif with a red heart, built on a 13×13 stitch grid. */
function diamondMotif(radius = 6): Stitch[] {
  const stitches: Stitch[] = []
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      const d = Math.abs(x) + Math.abs(y)
      const ring = d <= radius && d % 3 === 0 && d > 0
      const heart = d <= 1
      if (ring || heart) stitches.push({ x: x + radius, y: y + radius, accent: heart || d === 3 })
    }
  }
  return stitches
}

function StitchPath({ stitches, size, offsetX = 0, offsetY = 0 }: { stitches: Stitch[]; size: number; offsetX?: number; offsetY?: number }) {
  const line = (accent: boolean) => stitches
    .filter((s) => s.accent === accent)
    .map(({ x, y }) => {
      const left = offsetX + x * size + size * 0.18
      const top = offsetY + y * size + size * 0.18
      const span = size * 0.64
      return `M${left} ${top}l${span} ${span}M${left + span} ${top}l${-span} ${span}`
    })
    .join('')
  return (
    <>
      <path d={line(false)} stroke="currentColor" strokeWidth={size * 0.22} strokeLinecap="round" fill="none" />
      <path d={line(true)} stroke="var(--color-tatreez)" strokeWidth={size * 0.22} strokeLinecap="round" fill="none" />
    </>
  )
}

/** A repeating horizontal embroidery band, for section dividers and the footer. */
export function TatreezBand({ className = '', id = 'tatreez-band' }: { className?: string; id?: string }) {
  const size = 3
  const motif = diamondMotif(4)
  const tile = 9 * size + size * 4
  const height = 9 * size
  return (
    <svg aria-hidden="true" className={className} width="100%" height={height} viewBox={`0 0 ${tile * 8} ${height}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={id} width={tile} height={height} patternUnits="userSpaceOnUse">
          <StitchPath stitches={motif} size={size} />
          <StitchPath stitches={[{ x: 0, y: 0, accent: false }]} size={size} offsetX={9 * size + size * 1.5} offsetY={4 * size} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

/** A single large motif, used as a quiet emblem beside headings and in the story section. */
export function TatreezEmblem({ className = '' }: { className?: string }) {
  const size = 4
  const motif = diamondMotif(6)
  return (
    <svg aria-hidden="true" className={className} viewBox={`0 0 ${13 * size} ${13 * size}`}>
      <StitchPath stitches={motif} size={size} />
    </svg>
  )
}

/** Section heading with an eyebrow line and a small stitched diamond. */
export function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
      <p className="text-[11px] font-semibold tracking-[.28em] text-gold">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl leading-snug text-ivory sm:text-4xl">{title}</h2>
      <div className="mx-auto mt-4 flex items-center justify-center gap-3 text-gold/70">
        <span className="h-px w-14 bg-gradient-to-l from-gold/70 to-transparent" />
        <TatreezEmblem className="size-5" />
        <span className="h-px w-14 bg-gradient-to-r from-gold/70 to-transparent" />
      </div>
      {subtitle ? <p className="mt-4 text-sm leading-7 text-sand">{subtitle}</p> : null}
    </div>
  )
}
