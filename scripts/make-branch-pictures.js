// Draws an illustrated shopfront for each branch into public/branches/. The mobile
// app and the API both point here. Swap in photos with the same names later.
import { mkdirSync, writeFileSync } from 'node:fs'

const BRANCHES = [
  { slug: 'port-louis', name: 'Port Louis', sky: '#f6d9b0', wall: '#8c1d3a', arches: 4 },
  { slug: 'rose-hill', name: 'Rose-Hill', sky: '#f4cfd0', wall: '#5b0f24', arches: 3 },
  { slug: 'curepipe', name: 'Curepipe', sky: '#cfe0e6', wall: '#2f4f5f', arches: 3 },
  { slug: 'goodlands', name: 'Goodlands', sky: '#fbe3a6', wall: '#9a4b12', arches: 5 },
]

mkdirSync('public/branches', { recursive: true })
for (const { slug, name, sky, wall, arches } of BRANCHES) {
  const gap = 640 / arches
  const windows = Array.from({ length: arches }, (_, i) => {
        const w = Math.min(gap * 0.7, 112) // any wider and the arch covers the sign
    const cx = 80 + (i + 0.5) * gap
    const x = cx - w / 2
    // A cusped arch, the shape of a Gujarati haveli doorway.
    return `<path d="M${x} 400V250q0-${w * 0.5} ${w / 2}-${w * 0.62}q${w / 2} ${w * 0.12} ${w / 2} ${w * 0.62}V400z" fill="#fbf1dd" stroke="#d9a441" stroke-width="6"/>
    <path d="M${cx} 290l${w * 0.18} 110h${-w * 0.36}z" fill="${i % 2 ? '#c2185b' : '#1f7a5c'}"/>
    <circle cx="${cx}" cy="275" r="${w * 0.09}" fill="#e7b98a"/>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="Illustration of the ${name} shop">
  <rect width="800" height="500" fill="${sky}"/>
  <rect x="60" y="110" width="680" height="300" fill="${wall}"/>
  <rect x="60" y="110" width="680" height="60" fill="#2b0a14"/>
  <text x="400" y="152" text-anchor="middle" font-family="Georgia, serif" font-size="34" letter-spacing="4" fill="#d9a441">TAARAK RAMDAS</text>
  ${windows}
  <rect x="0" y="410" width="800" height="90" fill="#c9b79c"/>
  <path d="M0 410h800" stroke="#a8916f" stroke-width="4"/>
  <text x="400" y="468" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="#5c4630">${name}</text>
</svg>
`
  writeFileSync(`public/branches/${slug}.svg`, svg)
}
console.log(`Wrote ${BRANCHES.length} branch pictures`)
