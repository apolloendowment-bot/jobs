// The campus picture on the home page.
const arch = (x, y, w, h, f) => `<path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z" fill="${f}"/>`;
let a = '';
for (let i = 0; i < 9; i++) a += arch(470 + i * 72, 300, 46, 110, '#5b1230') + arch(478 + i * 72, 310, 30, 100, '#ffd98a');
for (let i = 0; i < 9; i++) a += arch(478 + i * 72, 226, 30, 44, '#7a1c3f');
let roots = '';
for (let i = 0; i < 13; i++) { const x = 1175 + i * 21, t = 235 + Math.abs(6 - i) * 5; roots += `<path d="M${x} ${t}q${i % 2 ? 5 : -5} 60 0 ${i % 3 ? 90 : 176}" stroke="#6b3a1e" stroke-width="${i % 3 ? 2.5 : 5}" fill="none"/>`; }
let lamps = '<path d="M795 172Q960 260 1180 215" stroke="#5b1230" stroke-width="2" fill="none"/>';
for (let i = 1; i < 11; i++) { const t = i / 11, q = (p, r, s) => (1 - t) ** 2 * p + 2 * t * (1 - t) * r + t * t * s; lamps += `<circle cx="${q(795, 960, 1180).toFixed(1)}" cy="${(q(172, 260, 215) + 6).toFixed(1)}" r="5" fill="#fff6dc"/>`; }
const person = (x, h, f, s) => `<g transform="translate(${x} ${470 - h})"><ellipse cx="4" cy="${h}" rx="16" ry="3" fill="#8f3a10" opacity=".35"/><path d="M-9 ${h}L-7 20q7-8 14 0L9 ${h}z" fill="${f}"/><circle cx="0" cy="9" r="7" fill="${s}"/><path d="M-13 3L0-2 13 3 0 8z" fill="#3a0a1e"/></g>`;
export const hero = `<svg viewBox="0 0 1440 500" preserveAspectRatio="xMaxYMax slice" role="img" aria-label="College courtyard at sunset with an arcaded building, a banyan tree and graduates walking in"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8752a"/><stop offset="1" stop-color="#c9501c"/></linearGradient></defs>
<circle cx="980" cy="215" r="150" fill="#ffd45e"/><circle cx="980" cy="215" r="105" fill="#ffe9a8"/>
<path d="M0 380Q160 320 330 356T700 330T1100 345T1440 310V500H0z" fill="#f2912f"/>
<path d="M0 410Q240 372 480 400T1000 395T1440 385V500H0z" fill="url(#gr)"/>
<rect x="450" y="215" width="680" height="195" fill="#a8274f"/><rect x="450" y="215" width="240" height="195" fill="#8d1d42"/><rect x="438" y="205" width="704" height="14" fill="#5b1230"/><rect x="450" y="284" width="680" height="7" fill="#5b1230"/>
${a}<path d="M735 205v-26h120v26z" fill="#8d1d42"/><path d="M738 179q0-62 57-74 57 12 57 74z" fill="#c23a62"/><path d="M738 179q0-62 57-74-30 26-26 74z" fill="#8d1d42"/><path d="M795 105V78" stroke="#5b1230" stroke-width="4"/>${lamps}
<path d="M700 410H890L1080 500H560z" fill="#ffc872"/>
${roots}<path d="M1262 430q14-90-8-190h70q-20 100 4 190z" fill="#55270f"/><path d="M1262 430q14-90-8-190h26q8 110-2 190z" fill="#3e1a08"/>
<g fill="#2f5d34"><ellipse cx="1290" cy="160" rx="190" ry="92"/><circle cx="1170" cy="190" r="66"/><circle cx="1410" cy="185" r="78"/><circle cx="1290" cy="95" r="82"/></g><g fill="#4c8241"><ellipse cx="1225" cy="125" rx="95" ry="46"/><circle cx="1140" cy="172" r="36"/><circle cx="1290" cy="66" r="44"/><ellipse cx="1375" cy="140" rx="54" ry="30"/></g>
${person(760, 74, '#5b1230', '#8a4b2a')}${person(800, 66, '#1f5f6b', '#6b371d')}${person(862, 78, '#3a0a1e', '#a4633c')}${person(1010, 60, '#5b1230', '#7b4325')}</svg>`;
