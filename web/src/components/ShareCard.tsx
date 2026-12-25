import { useEffect, useRef, useState } from 'preact/hooks';
import { cardLines, drawCard, householdQuery, type Household } from '../lib/shareCard.ts';

/** A picture of the reader's own result, drawn in the browser; nothing is uploaded. */
export default function ShareCard({ household, perMonth, plan }: { household: Household; perMonth: string; plan: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');
  const lines = cardLines(household, perMonth, plan);
  const link = () => `${location.origin}${location.pathname}${householdQuery(household)}`;

  useEffect(() => {
    setStatus('');
    const draw = () => canvas.current && drawCard(canvas.current, lines, `${location.host}${location.pathname}`);
    draw();
    document.fonts.ready.then(draw);
  }, [household.adults, household.children, perMonth]);

  const file = () =>
    new Promise<File | null>((done) => canvas.current?.toBlob((b) => done(b && new File([b], 'my-ai-dividend.png', { type: 'image/png' })), 'image/png'));

  const download = async () => {
    const f = await file();
    if (!f) return setStatus('Could not make the image.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const share = async () => {
    const f = await file();
    const data = { title: 'My AI dividend', text: `${lines.who}: ${lines.figure} ${lines.what}`, url: link() };
    try {
      if (navigator.share) await navigator.share(f && navigator.canShare?.({ files: [f] }) ? { ...data, files: [f] } : data);
      else {
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        setStatus('Copied. Paste it anywhere.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setStatus('Sharing failed. Download the image instead.');
    }
  };

  return (
    <div class="share">
      <canvas ref={canvas} width={1200} height={630} role="img" aria-label={`${lines.who}: ${lines.figure} ${lines.what} ${lines.caveat}`} style={{ width: '100%', maxWidth: '600px', height: 'auto' }} />
      <div class="chips">
        <button type="button" class="btn" onClick={share}>Share my result</button>
        <button type="button" class="btn" onClick={download}>Download image</button>
      </div>
      <p class="small muted" aria-live="polite">{status}</p>
    </div>
  );
}
