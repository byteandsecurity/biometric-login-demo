import sharp from 'sharp';
import type { PipelineResult, PipelineStage } from './types';

/**
 * Step-by-step fingerprint pre-processing, as described in Chapter 3 of the
 * project report: histogram equalization, noise reduction, normalization,
 * region-of-interest selection, binarization, Zhang-Suen thinning, and minutiae
 * extraction by crossing number.
 *
 * This is a visualization of those stages. The actual matching in this app uses
 * SourceAFIS's own extractor (see fingerprint.ts), which is a more robust
 * implementation of the same idea.
 */

const VIEW_SIDE = 300;
const BLOCK = 16;
const BORDER = 12;
const MIN_MINUTIA_DISTANCE = 8;
const MIN_RIDGE_LENGTH = 20;

interface Minutia {
  x: number;
  y: number;
  type: 'ending' | 'bifurcation';
}

export async function buildPipeline(upload: Buffer): Promise<PipelineResult> {
  const { data, info } = await sharp(upload)
    .flatten({ background: '#ffffff' })
    .greyscale()
    .resize({ width: VIEW_SIDE, height: VIEW_SIDE, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const original = new Uint8Array(data);

  const equalized = equalize(original);
  const smoothed = meanFilter(equalized, w, h);
  const { display: normalizedView } = normalize(smoothed);
  const mask = regionOfInterest(smoothed, w, h);
  const binary = binarize(smoothed, mask, w, h);
  const skeleton = removeFragments(thin(binary, w, h), w, h, MIN_RIDGE_LENGTH);
  const minutiae = findMinutiae(skeleton, mask, w, h);

  const endings = minutiae.filter((m) => m.type === 'ending').length;
  const bifurcations = minutiae.length - endings;

  const stages: PipelineStage[] = [
    {
      id: 'input',
      title: '1. Input image',
      caption: 'The uploaded fingerprint, converted to grayscale (resized for display).',
      image: await png(original, w, h, 1),
    },
    {
      id: 'equalized',
      title: '2. Histogram equalization',
      caption: 'Pixel intensities are redistributed to sharpen the contrast between ridges and valleys (equations 1 to 4).',
      image: await png(equalized, w, h, 1),
    },
    {
      id: 'filtered',
      title: '3. Noise reduction',
      caption: 'A 3 by 3 mean filter smooths speckle and small breaks in the ridges (equation 5).',
      image: await png(smoothed, w, h, 1),
    },
    {
      id: 'normalized',
      title: '4. Normalization',
      caption: 'Intensities are centred on zero with unit spread so every scan is on the same scale (equations 6 to 8).',
      image: await png(normalizedView, w, h, 1),
    },
    {
      id: 'roi',
      title: '5. Region of interest',
      caption: 'Blocks with strong ridge gradients are kept; background is dimmed so it cannot create false minutiae (equations 9 and 10).',
      image: await png(maskPreview(smoothed, mask), w, h, 1),
    },
    {
      id: 'binary',
      title: '6. Binarization',
      caption: 'Each pixel becomes ridge (black) or valley (white) by comparing it with a threshold, here the average of its neighbourhood (equation 11).',
      image: await png(binaryPreview(binary), w, h, 1),
    },
    {
      id: 'thinned',
      title: '7. Thinning',
      caption: 'The Zhang-Suen algorithm reduces every ridge to one pixel wide without breaking it; tiny stray fragments are discarded.',
      image: await png(binaryPreview(skeleton), w, h, 1),
    },
    {
      id: 'minutiae',
      title: '8. Minutiae',
      caption: `Crossing number finds ridge endings (red) and bifurcations (blue); points closer than ${MIN_MINUTIA_DISTANCE} px are dropped as spurious (equations 12 and 13).`,
      image: await png(drawMinutiae(original, minutiae, w, h), w, h, 3),
    },
  ];

  return { stages, endings, bifurcations };
}

async function png(pixels: Uint8Array, width: number, height: number, channels: 1 | 3): Promise<string> {
  const buf = await sharp(Buffer.from(pixels), { raw: { width, height, channels } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

/** Equations 1 to 4: histogram equalization. */
function equalize(g: Uint8Array): Uint8Array {
  const hist = new Array<number>(256).fill(0);
  for (const v of g) hist[v]++;
  const cdf = new Array<number>(256);
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    cdf[i] = acc;
  }
  const cdfMin = cdf.find((v) => v > 0) ?? 0;
  const denom = Math.max(1, g.length - cdfMin);
  const out = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) {
    out[i] = Math.round(((cdf[g[i]] - cdfMin) / denom) * 255);
  }
  return out;
}

/** Equation 5: mean of each 3 by 3 neighbourhood. */
function meanFilter(g: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          sum += g[yy * w + xx];
          n++;
        }
      }
      out[y * w + x] = Math.round(sum / n);
    }
  }
  return out;
}

/** Equations 6 to 8: zero mean, unit standard deviation (rescaled for display). */
function normalize(g: Uint8Array): { display: Uint8Array } {
  const n = g.length;
  let mean = 0;
  for (const v of g) mean += v;
  mean /= n;
  let variance = 0;
  for (const v of g) variance += (v - mean) * (v - mean);
  const std = Math.sqrt(variance / n) || 1;
  const display = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const z = (g[i] - mean) / std;
    display[i] = Math.max(0, Math.min(255, Math.round(((z + 2.5) / 5) * 255)));
  }
  return { display };
}

/** Equations 9 and 10: block-wise average gradient decides which blocks are fingerprint. */
function regionOfInterest(g: Uint8Array, w: number, h: number): Uint8Array {
  const bw = Math.ceil(w / BLOCK);
  const bh = Math.ceil(h / BLOCK);
  const sums = new Float64Array(bw * bh);
  const counts = new Float64Array(bw * bh);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        g[(y - 1) * w + x + 1] + 2 * g[y * w + x + 1] + g[(y + 1) * w + x + 1] -
        g[(y - 1) * w + x - 1] - 2 * g[y * w + x - 1] - g[(y + 1) * w + x - 1];
      const gy =
        g[(y + 1) * w + x - 1] + 2 * g[(y + 1) * w + x] + g[(y + 1) * w + x + 1] -
        g[(y - 1) * w + x - 1] - 2 * g[(y - 1) * w + x] - g[(y - 1) * w + x + 1];
      const b = Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK);
      sums[b] += Math.sqrt(gx * gx + gy * gy);
      counts[b]++;
    }
  }
  const avg = Array.from(sums, (s, i) => (counts[i] ? s / counts[i] : 0));
  const sorted = [...avg].sort((a, b) => a - b);
  const reference = sorted[Math.floor(sorted.length * 0.9)] || 1;
  const threshold = reference * 0.4;
  const raw = avg.map((v) => (v >= threshold ? 1 : 0));

  // Majority vote over neighbouring blocks to remove isolated blocks and fill small holes.
  const smooth = new Array<number>(raw.length).fill(0);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let votes = 0;
      let total = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = by + dy;
          const xx = bx + dx;
          if (yy < 0 || yy >= bh || xx < 0 || xx >= bw) continue;
          votes += raw[yy * bw + xx];
          total++;
        }
      }
      smooth[by * bw + bx] = votes * 2 > total ? 1 : 0;
    }
  }

  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      mask[y * w + x] = smooth[Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK)];
    }
  }
  return mask;
}

/** Equation 11: ridge (1) where a pixel is darker than its local average. */
function binarize(g: Uint8Array, mask: Uint8Array, w: number, h: number): Uint8Array {
  const radius = 8;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += g[y * w + x];
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }
  const raw = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const x0 = Math.max(0, x - radius);
      const y0 = Math.max(0, y - radius);
      const x1 = Math.min(w, x + radius + 1);
      const y1 = Math.min(h, y + radius + 1);
      const area = (x1 - x0) * (y1 - y0);
      const sum =
        integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] -
        integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0];
      raw[y * w + x] = g[y * w + x] < sum / area ? 1 : 0;
    }
  }
  // One pass of 3 by 3 majority smoothing removes isolated specks.
  const out = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!mask[y * w + x]) continue;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) count += raw[(y + dy) * w + x + dx];
      }
      out[y * w + x] = count >= 5 ? 1 : 0;
    }
  }
  return out;
}

/** Zhang-Suen thinning: ridges (1) are reduced to one pixel wide. */
function thin(binary: Uint8Array, w: number, h: number): Uint8Array {
  const img = new Uint8Array(binary);
  const toRemove: number[] = [];
  for (let iteration = 0; iteration < 60; iteration++) {
    let changed = false;
    for (let step = 0; step < 2; step++) {
      toRemove.length = 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (!img[i]) continue;
          const p2 = img[i - w];
          const p3 = img[i - w + 1];
          const p4 = img[i + 1];
          const p5 = img[i + w + 1];
          const p6 = img[i + w];
          const p7 = img[i + w - 1];
          const p8 = img[i - 1];
          const p9 = img[i - w - 1];
          const neighbours = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (neighbours < 2 || neighbours > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let transitions = 0;
          for (let k = 0; k < 8; k++) if (seq[k] === 0 && seq[k + 1] === 1) transitions++;
          if (transitions !== 1) continue;
          if (step === 0) {
            if (p2 * p4 * p6 !== 0 || p4 * p6 * p8 !== 0) continue;
          } else if (p2 * p4 * p8 !== 0 || p2 * p6 * p8 !== 0) continue;
          toRemove.push(i);
        }
      }
      if (toRemove.length) changed = true;
      for (const i of toRemove) img[i] = 0;
    }
    if (!changed) break;
  }
  return img;
}

/** Drops connected skeleton pieces shorter than minLength pixels (noise, not ridges). */
function removeFragments(skeleton: Uint8Array, w: number, h: number, minLength: number): Uint8Array {
  const out = new Uint8Array(skeleton);
  const seen = new Uint8Array(skeleton.length);
  const stack: number[] = [];
  for (let start = 0; start < skeleton.length; start++) {
    if (!out[start] || seen[start]) continue;
    const component: number[] = [];
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop() as number;
      component.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (out[j] && !seen[j]) {
            seen[j] = 1;
            stack.push(j);
          }
        }
      }
    }
    if (component.length < minLength) for (const i of component) out[i] = 0;
  }
  return out;
}

/** Equations 12 and 13: crossing number detection, then distance filtering. */
function findMinutiae(skeleton: Uint8Array, mask: Uint8Array, w: number, h: number): Minutia[] {
  const insideMask = (x: number, y: number) => {
    for (const [dx, dy] of [[-BORDER, 0], [BORDER, 0], [0, -BORDER], [0, BORDER], [-BORDER, -BORDER], [BORDER, BORDER], [-BORDER, BORDER], [BORDER, -BORDER]]) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || !mask[yy * w + xx]) return false;
    }
    return true;
  };

  const found: Minutia[] = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!skeleton[i] || !insideMask(x, y)) continue;
      const ring = [
        skeleton[i - w], skeleton[i - w + 1], skeleton[i + 1], skeleton[i + w + 1],
        skeleton[i + w], skeleton[i + w - 1], skeleton[i - 1], skeleton[i - w - 1],
      ];
      let crossings = 0;
      for (let k = 0; k < 8; k++) crossings += Math.abs(ring[k] - ring[(k + 1) % 8]);
      crossings /= 2;
      if (crossings === 1) found.push({ x, y, type: 'ending' });
      else if (crossings === 3) found.push({ x, y, type: 'bifurcation' });
    }
  }

  // Equation 13: keep only minutiae with no other minutia closer than the threshold.
  return found.filter((a, ia) =>
    found.every((b, ib) => ia === ib || Math.hypot(a.x - b.x, a.y - b.y) > MIN_MINUTIA_DISTANCE),
  );
}

function maskPreview(g: Uint8Array, mask: Uint8Array): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) out[i] = mask[i] ? g[i] : Math.round(g[i] * 0.25);
  return out;
}

function binaryPreview(b: Uint8Array): Uint8Array {
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b[i] ? 0 : 255;
  return out;
}

function drawMinutiae(gray: Uint8Array, minutiae: Minutia[], w: number, h: number): Uint8Array {
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < gray.length; i++) {
    const v = Math.round(255 - (255 - gray[i]) * 0.55);
    rgb[i * 3] = v;
    rgb[i * 3 + 1] = v;
    rgb[i * 3 + 2] = v;
  }
  for (const m of minutiae) {
    const [r, g, b] = m.type === 'ending' ? [239, 68, 68] : [59, 130, 246];
    for (let a = 0; a < 40; a++) {
      const angle = (a / 40) * Math.PI * 2;
      for (const radius of [4, 5]) {
        const px = Math.round(m.x + Math.cos(angle) * radius);
        const py = Math.round(m.y + Math.sin(angle) * radius);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const o = (py * w + px) * 3;
        rgb[o] = r;
        rgb[o + 1] = g;
        rgb[o + 2] = b;
      }
    }
  }
  return rgb;
}
