// Result card as PNG (spec §17 #7), drawn on a canvas in the browser: nothing is uploaded.
const SEGMENTS: [number, number, string][] = [
  [0, 3, '#dbeafe'],
  [3, 6, '#ede9fe'],
  [6, 8, '#ccfbf1'],
  [8, 9, '#fef3c7'],
  [9, 11, '#ffe4e6'],
  [11, 15, '#e0e7ff'],
  [15, 16, '#dcfce7'],
];
const LABELS = ['Cognome', 'Nome', 'Anno', 'Mese', 'Giorno', 'Comune', 'Contr.'];

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export async function downloadCfImage(code: string): Promise<void> {
  await Promise.all([
    document.fonts.load('600 56px "JetBrains Mono"'),
    document.fonts.load('800 40px "Manrope"'),
    document.fonts.load('400 22px "Inter"'),
  ]).catch(() => undefined);

  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#f6f8fb';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 40, 40, W - 80, H - 80, 24);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 40px Manrope, sans-serif';
  ctx.fillText('fisco', 90, 120);
  const w = ctx.measureText('fisco').width;
  ctx.font = '500 40px Manrope, sans-serif';
  ctx.fillText('metro', 90 + w, 120);

  ctx.fillStyle = '#5b6b80';
  ctx.font = '400 26px Inter, sans-serif';
  ctx.fillText('Codice fiscale', 90, 200);

  // 16 boxes in 7 coloured segments
  const box = 56;
  const gap = 6;
  const segGap = 14;
  let x = 90;
  const y = 240;
  SEGMENTS.forEach(([start, end, color], si) => {
    const segStart = x;
    for (let i = start; i < end; i++) {
      ctx.fillStyle = color;
      roundRect(ctx, x, y, box, 80, 10);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 44px "JetBrains Mono", monospace';
      const ch = code[i] ?? '';
      ctx.fillText(ch, x + (box - ctx.measureText(ch).width) / 2, y + 56);
      x += box + gap;
    }
    ctx.fillStyle = '#5b6b80';
    ctx.font = '400 18px Inter, sans-serif';
    ctx.fillText(LABELS[si] ?? '', segStart, y + 112);
    x += segGap - gap;
  });

  const today = new Date().toLocaleDateString('it-IT');
  ctx.fillStyle = '#5b6b80';
  ctx.font = '400 22px Inter, sans-serif';
  ctx.fillText(`Calcolato il ${today} su fiscometro.com. Valore indicativo: il codice`, 90, 470);
  ctx.fillText(
    'ufficiale è quello rilasciato dall’Agenzia delle Entrate (tessera sanitaria).',
    90,
    504,
  );

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'codice-fiscale.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
