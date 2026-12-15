/**
 * Generates three illustrated demo ID cards (no real people, no licensing issues).
 *   npm run samples
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const cards = [
  { file: 'id-card-1.png', holder: 'Holder One', number: 'DEMO-0001', band: '#2d45d6', skin: '#d9a98a', shirt: '#1b2a4a', bg: '#e8edf7', hair: '#2a1d16' },
  { file: 'id-card-2.png', holder: 'Holder Two', number: 'DEMO-0002', band: '#17694f', skin: '#8d5a3c', shirt: '#5b3a8a', bg: '#e6f2ed', hair: '#120d0a' },
  { file: 'id-card-3.png', holder: 'Holder Three', number: 'DEMO-0003', band: '#a8541f', skin: '#f0cfb4', shirt: '#2f6f73', bg: '#f6ede6', hair: '#6b4a2b' },
];

const svg = (c: (typeof cards)[number]) => `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" font-family="DM Sans, Inter, sans-serif">
  <rect width="640" height="400" rx="22" fill="#ffffff"/>
  <rect width="640" height="84" rx="22" fill="${c.band}"/>
  <rect y="60" width="640" height="24" fill="${c.band}"/>
  <text x="32" y="53" font-size="28" font-weight="700" fill="#ffffff">Demo identity card</text>
  <text x="608" y="53" font-size="18" fill="#ffffff" text-anchor="end" opacity="0.9">Illustration only</text>

  <rect x="32" y="116" width="170" height="210" rx="12" fill="${c.bg}"/>
  <clipPath id="p"><rect x="32" y="116" width="170" height="210" rx="12"/></clipPath>
  <g clip-path="url(#p)">
    <ellipse cx="117" cy="352" rx="88" ry="78" fill="${c.shirt}"/>
    <rect x="101" y="246" width="32" height="40" rx="10" fill="${c.skin}"/>
    <ellipse cx="117" cy="212" rx="44" ry="52" fill="${c.skin}"/>
    <path d="M72 206c-2-40 22-62 46-62s48 22 44 62c-8-22-24-34-46-34s-36 12-44 34z" fill="${c.hair}"/>
  </g>

  <text x="238" y="150" font-size="17" fill="#5b667a">Name</text>
  <text x="238" y="184" font-size="30" font-weight="700" fill="#16233a">${c.holder}</text>
  <text x="238" y="228" font-size="17" fill="#5b667a">Card number</text>
  <text x="238" y="260" font-size="26" font-weight="700" fill="#16233a">${c.number}</text>
  <text x="238" y="304" font-size="17" fill="#5b667a">Issued by</text>
  <text x="238" y="332" font-size="22" fill="#16233a">Biometric login demo</text>

  <rect x="32" y="352" width="576" height="2" fill="#d3dae1"/>
  <text x="32" y="381" font-size="15" fill="#5b667a">Generated artwork. Not a real person or a valid document.</text>
</svg>`;

async function main() {
  const dir = join(process.cwd(), 'public/samples/photos');
  mkdirSync(dir, { recursive: true });
  for (const c of cards) {
    await sharp(Buffer.from(svg(c))).png({ compressionLevel: 9 }).toFile(join(dir, c.file));
    console.log('wrote', c.file);
  }
}
main();
