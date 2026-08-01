/**
 * アイコン生成スクリプト。
 *
 * ルミのマークは 1 か所（このファイルの `mark()`）にだけ定義し、
 * favicon / 通常アイコン / マスカブルアイコン / apple-touch-icon を
 * すべてそこから機械的に書き出す。手で PNG を並べると必ず食い違うため。
 *
 *   npm run icons
 *
 * 配色を変えたら必ず実行し、生成物もコミットすること
 * （CI でアイコンを焼くと、ビルドのたびに差分が出て扱いにくい）。
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT, 'public');
const OUT_DIR = join(PUBLIC_DIR, 'icons');

/** デザイントークン（src/styles/tokens.css）と揃えること。 */
const COLORS = {
  bgFrom: '#fff7fb',
  bgTo: '#ffe0ef',
  body1: '#ffe6f2',
  body2: '#ffabd0',
  body3: '#ff7bb0',
  cheek: '#ff6f96',
  eye: '#4a2639',
  leaf1: '#9fe3bd',
  leaf2: '#7ed3a3',
  leaf3: '#61bd8b',
  sparkle: '#ffd98e',
};

/** ルミのマーク本体。64 単位の座標系で描く。 */
function mark() {
  return `
    <g>
      <path d="M31 15 q-9.5 -3.5 -9.5 -11 q8.5 -1 9.5 8.5 z" fill="${COLORS.leaf1}" />
      <path d="M33 15 q9.5 -3.5 9.5 -11 q-8.5 -1 -9.5 8.5 z" fill="${COLORS.leaf2}" />
      <rect x="31.2" y="9" width="1.6" height="7" rx="0.8" fill="${COLORS.leaf3}" />
      <ellipse cx="32" cy="38" rx="19.5" ry="20.5" fill="url(#body)" />
      <ellipse cx="25.5" cy="29" rx="6.4" ry="4.2" fill="#ffffff" opacity="0.4" />
      <ellipse cx="17.6" cy="44" rx="3.6" ry="2.5" fill="${COLORS.cheek}" opacity="0.75" />
      <ellipse cx="46.4" cy="44" rx="3.6" ry="2.5" fill="${COLORS.cheek}" opacity="0.75" />
      <ellipse cx="25" cy="37" rx="3.6" ry="4.7" fill="${COLORS.eye}" />
      <ellipse cx="39" cy="37" rx="3.6" ry="4.7" fill="${COLORS.eye}" />
      <ellipse cx="23.9" cy="35.4" rx="1.3" ry="1.2" fill="#ffffff" />
      <ellipse cx="37.9" cy="35.4" rx="1.3" ry="1.2" fill="#ffffff" />
      <path d="M28.8 46 q3.2 3.6 6.4 0" stroke="${COLORS.eye}" stroke-width="2.1"
            fill="none" stroke-linecap="round" />
      <path d="M53 21 l1.5 3.6 3.6 1.5 -3.6 1.5 -1.5 3.6 -1.5 -3.6 -3.6 -1.5 3.6 -1.5 z"
            fill="${COLORS.sparkle}" />
      <path d="M10.5 29 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1 z"
            fill="${COLORS.sparkle}" opacity="0.9" />
    </g>`;
}

function defs() {
  return `
    <defs>
      <radialGradient id="body" cx="42%" cy="30%" r="74%">
        <stop offset="0%" stop-color="${COLORS.body1}" />
        <stop offset="56%" stop-color="${COLORS.body2}" />
        <stop offset="100%" stop-color="${COLORS.body3}" />
      </radialGradient>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${COLORS.bgFrom}" />
        <stop offset="100%" stop-color="${COLORS.bgTo}" />
      </linearGradient>
    </defs>`;
}

/**
 * @param {object} opts
 * @param {number} opts.size   出力ピクセルサイズ
 * @param {'rounded'|'bleed'} opts.shape 角丸カード（外側は透過）か全面塗りか
 * @param {number} opts.inset  マークの余白率。マスカブルは切り落とされる外周を見込む
 */
function icon({ size, shape, inset }) {
  const scale = 1 - inset * 2;
  const offset = 64 * inset;
  const background =
    shape === 'rounded'
      ? `<rect width="64" height="64" rx="14" fill="url(#bg)" />`
      : `<rect width="64" height="64" fill="url(#bg)" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
${defs()}
  ${background}
  <g transform="translate(${offset.toFixed(2)} ${offset.toFixed(2)}) scale(${scale.toFixed(3)})">
${mark()}
  </g>
</svg>
`;
}

/**
 * マスカブルアイコンは外周が切り落とされる前提なので、マークを内側に寄せる。
 * 角丸は OS 側が付けるため付けない。
 */
const TARGETS = [
  { file: 'icon-192.png', size: 192, shape: 'rounded', inset: 0.03 },
  { file: 'icon-512.png', size: 512, shape: 'rounded', inset: 0.03 },
  { file: 'icon-maskable-192.png', size: 192, shape: 'bleed', inset: 0.1 },
  { file: 'icon-maskable-512.png', size: 512, shape: 'bleed', inset: 0.1 },
  { file: 'apple-touch-icon.png', size: 180, shape: 'bleed', inset: 0.06 },
];

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  // ブラウザのタブ用。ラスタ化せず SVG のまま配る。
  writeFileSync(join(PUBLIC_DIR, 'favicon.svg'), icon({ size: 64, shape: 'rounded', inset: 0.03 }));

  // ソースの SVG も残す。ラスタ画像だけだと後から手直しできない。
  writeFileSync(join(OUT_DIR, 'icon.svg'), icon({ size: 512, shape: 'rounded', inset: 0.03 }));
  writeFileSync(join(OUT_DIR, 'icon-maskable.svg'), icon({ size: 512, shape: 'bleed', inset: 0.1 }));

  for (const target of TARGETS) {
    const svg = Buffer.from(icon(target));
    await sharp(svg, { density: 384 })
      .resize(target.size, target.size)
      .png({ compressionLevel: 9 })
      .toFile(join(OUT_DIR, target.file));
    process.stdout.write(`  ✓ public/icons/${target.file} (${target.size}px)\n`);
  }

  process.stdout.write('  ✓ public/favicon.svg\n');
}

await main();
