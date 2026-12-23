// The shell has its own coordinate system. The canvas and all three keys remain real controls.
const outline = 'M220 5C95 5 6 151 6 288C6 426 92 503 220 503S434 426 434 288C434 151 345 5 220 5Z'
const star =
  'M0 -34Q6 -34 13 -15L33 -12Q39 -10 34 -3L20 11L23 31Q22 38 14 34L0 26L-15 34Q-23 37 -23 30L-20 11L-35 -4Q-39 -11 -31 -12L-13 -15Q-5 -35 0 -34Z'
const shine = 'M0 -12Q1 -2 9 0Q1 2 0 12Q-1 2 -9 0Q-1 -2 0 -12'
const bead = (x, y) =>
  `<circle cx="${x}" cy="${y}" r="8" fill="url(#chrome)" stroke="#443366" stroke-width="2.1"/>`
const links = [
  [334, 60],
  [343, 48],
  [355, 38],
  [369, 31],
  [385, 28],
  [401, 29],
  [416, 35],
  [427, 46],
  [434, 60],
  [436, 76],
  [433, 91],
  [428, 106],
]
const sparkles = [
  [126, 71, 1],
  [147, 52, 0.52],
  [301, 69, 0.9],
  [321, 80, 0.51],
  [39, 242, 0.85],
  [26, 266, 0.4],
  [394, 316, 1.3],
  [408, 292, 0.56],
  [90, 395, 0.73],
  [68, 382, 0.44],
  [282, 471, 0.45],
]
export const shell = `<svg viewBox="0 0 440 510" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="overflow:visible">
<defs>
 <linearGradient id="edge" x2="0.13" y2="1">
 <stop stop-color="#effffb"/><stop offset=".46" stop-color="#48d9c9"/><stop offset=".8" stop-color="#14999c"/><stop offset="1" stop-color="#167392"/></linearGradient>
 <radialGradient id="face" cx=".36" cy=".29" r=".75">
 <stop stop-color="#cafff1"/><stop offset=".52" stop-color="#78efcf"/><stop offset=".88" stop-color="#47daba"/><stop offset="1" stop-color="#25b5aa"/></radialGradient>
 <linearGradient id="lip" x2=".18" y2="1"><stop stop-color="#2498a2"/><stop offset=".42" stop-color="#3ac1b6"/><stop offset=".79" stop-color="#98ffdd"/><stop offset="1" stop-color="#defff7"/></linearGradient>
 <linearGradient id="rim" x2=".2" y2="1"><stop stop-color="#7d8acb"/><stop offset=".55" stop-color="#586aa9"/><stop offset="1" stop-color="#395082"/></linearGradient>
 <linearGradient id="gold" x2=".25" y2=".98"><stop stop-color="#fffda9"/><stop offset=".55" stop-color="#ffdf58"/><stop offset="1" stop-color="#ffa937"/></linearGradient>
 <linearGradient id="shine" x2=".9" y2=".1"><stop stop-color="#e7fff8" stop-opacity=".2"/><stop offset=".6" stop-color="#fff6f5"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>
 <radialGradient id="chrome" cx=".33" cy=".25" r=".73">
 <stop stop-color="white"/><stop offset=".29" stop-color="#fffef9"/><stop offset=".5" stop-color="#cacbf5"/><stop offset=".72" stop-color="#847eaf"/><stop offset=".88" stop-color="#6e6299"/><stop offset="1" stop-color="#dbcdf7"/></radialGradient>
</defs>
<g class="plastic"><path d="${outline}" fill="url(#edge)" stroke="#162753" stroke-width="6.5"/>
<path d="M220 10C99 10 13 150 13 282C13 409 98 483 220 483S426 409 426 282C426 150 341 10 220 10" fill="url(#face)"/>
<path d="M18 331C55 503 329 540 410 370C365 512 88 551 18 331" fill="#91f6dd" opacity=".53"/>
<path d="M15 236C21 150 97 4 216 10C112 18 51 115 15 236" fill="#f2fff8" opacity=".67"/>
<path d="M58 144C72 92 121 41 166 32C191 29 159 43 139 55C103 78 78 112 58 144" fill="url(#shine)"/>
<ellipse cx="46" cy="170" rx="6" ry="15" transform="rotate(19 46 170)" fill="#fff1ed"/>
<ellipse cx="307" cy="45" rx="15" ry="5" transform="rotate(29 307 45)" fill="#d2fff3"/>
<path d="M415 224Q434 345 371 408Q423 332 415 224" fill="#b4ffed"/>
</g><g fill="#fff9ef">${sparkles.map(([x, y, s]) => `<path d="${shine}" transform="translate(${x} ${y})scale(${s})"/>`).join('')}</g>
<g stroke="#27a2a3" stroke-width="4" fill="#11637a">
<circle cx="341" cy="69" r="13"/><circle cx="341" cy="69" r="9" stroke="#c4fff2" stroke-width="3" fill="#203b63"/></g>
<path d="M342 69L334 60Q390 -10 433 52Q444 77 425 110" stroke="#543366" stroke-width="5" fill="none"/>
${links.map((v) => bead(...v)).join('')}
<g transform="translate(422 148)rotate(10)">
<ellipse cy="-32" rx="8" ry="11" fill="none" stroke="#62365b" stroke-width="7"/><ellipse cy="-32" rx="8" ry="11" fill="none" stroke="#ffe280" stroke-width="3.5"/>
<path d="${star}" transform="translate(0 4)" fill="#d87937" stroke="#53274d" stroke-width="5"/>
<path d="${star}" fill="url(#gold)" stroke="#692f55" stroke-width="3.5"/>
<path d="M-29 -6L-10 -10L-1 -28M-14 11L-17 24" fill="none" stroke="#fffacc" stroke-width="5" stroke-linecap="round"/>
<path d="${shine}" fill="#fffdec" transform="translate(9 6)scale(.78)"/></g>
<g transform="translate(220 62)">
<g fill="#fff3e1" stroke="#289e9b" stroke-width="2.8" stroke-linejoin="round">
<path id="wing" d="M-16 -5C-42 -19 -61 -20 -55 -8Q-52 -3 -46 -2Q-53 8 -39 9Q-41 22 -17 13Z"/>
<use href="#wing" transform="scale(-1 1)"/></g>
<g id="emblem"><path d="M0 25C-7 20 -29 6 -29 -9C-29 -25 -10 -30 0 -17C10 -30 29 -25 29 -9C29 5 7 20 0 25Z" fill="#ed9347" stroke="#b65666" stroke-width="3.5"/>
<path d="M0 20C-10 14 -26 2 -26 -10C-26 -24 -8 -26 0 -12C8 -26 26 -24 26 -10C26 2 11 13 0 20" fill="url(#gold)"/>
<path d="M-19 -9Q-17 -17 -11 -14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></g>
<rect class="plastic" x="54" y="101" width="332" height="282" rx="46" fill="url(#lip)"/>
<rect x="60" y="105" width="320" height="270" rx="42" stroke="#283b66" stroke-width="4" fill="url(#rim)"/>
<rect x="65" y="109" width="310" height="259" rx="37" stroke="#adbff4" stroke-width="3.5" fill="none" opacity=".95"/>
<rect x="74" y="119" width="292" height="244" rx="30" fill="#222044" stroke="#33385f" stroke-width="3"/>
<g transform="translate(364 399)rotate(14)scale(.46)"><path d="${star}" stroke="#ad7753" stroke-width="5" fill="url(#gold)"/></g>
<g transform="translate(64 354)rotate(-18)scale(.45)"><path d="${star}" stroke="#b7775a" stroke-width="5" fill="url(#gold)"/></g>
<g transform="translate(79 375)rotate(13)scale(.2)"><path d="${star}" fill="#fff7c5"/></g>
<g class="plastic" fill="#27768f" stroke="#bbffec" stroke-width="1">${[
  [125, 415, 32],
  [220, 438, 37],
  [315, 415, 32],
]
  .map(
    ([x, y, r]) =>
      `<circle cx="${x}" cy="${y + 2}" r="${r + 3}"/><circle cx="${x}" cy="${y - 1}" r="${r + 2}" fill="#227889" stroke="#2b9f9e"/>`,
  )
  .join('')}</g>
<g class="plastic" transform="translate(220 487)" fill="#22617b">${[-2, -1, 0, 1, 2].map((n) => `<circle cx="${n * 10}" cy="${-n * n * 0.25}" r="2.6"/>`).join('')}</g>
</svg>`
