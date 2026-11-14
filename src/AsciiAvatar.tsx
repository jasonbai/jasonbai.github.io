import { useEffect, useRef, useState } from 'react';
import portrait from './avatar-data.json';

const grid = portrait.map(row => row.flatMap(([color, chars]) =>
  [...chars].map(char => ({ color, char }))));
const noise = '01!?x#%*+=:/\\|-_';
const randomCharacter = () => noise[Math.floor(Math.random() * noise.length)];
type Run = { color: string; text: string };
const still = grid.map(row => row.reduce<Run[]>((runs, cell) => {
  const last = runs[runs.length - 1];
  if (last?.color === cell.color) last.text += cell.char;
  else runs.push({ color: cell.color, text: cell.char });
  return runs;
}, []));

export default function AsciiAvatar() {
  const pre = useRef<HTMLPreElement>(null);
  const [rows, setRows] = useState(still);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const element = pre.current;
    if (!element) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    let last = 0;
    let elapsed = 0;
    let previous = 0;
    let pointer = { x: -99, y: -99, at: -Infinity };
    let disposed = false;

    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = 0;
      previous = 0;
    }
    function wake() {
      if (!disposed && !frame && visible && !document.hidden && !paused && !preference.matches) {
        frame = requestAnimationFrame(draw);
      }
    }
    function draw(now: number) {
      frame = 0;
      if (disposed || !visible || document.hidden || paused || preference.matches) return;
      if (previous) elapsed += now - previous;
      previous = now;
      if (now - last < 65) { wake(); return; }
      last = now;
      const decoding = elapsed < 1400;
      const cycle = Math.max(0, elapsed - 1400) % 7000;
      const sweeping = !decoding && cycle < 2200;
      const wave = cycle / 2200 * (86 * .6 + grid.length + 14) - 7;
      const stirring = now - pointer.at < 900;
      setRows(grid.map((row, y) => {
        const runs: Run[] = [];
        row.forEach((cell, x) => {
          let text = cell.char;
          let color = cell.color;
          if (text !== ' ') {
            const edge = elapsed / 1400 * 102 - 8;
            const unresolved = decoding && x + ((y * 7 + x * 13) % 9) - 4 > edge;
            const near = stirring && Math.hypot((x - pointer.x) / 5, (y - pointer.y) / 3) < 1;
            const glint = sweeping && Math.abs(x * .6 + y - wave) < 1.5;
            if (unresolved || ((near || glint) && Math.random() < .65)) {
              text = randomCharacter();
              if (!unresolved) color += ' glint';
            }
          }
          const lastRun = runs[runs.length - 1];
          if (lastRun?.color === color) lastRun.text += text;
          else runs.push({ color, text });
        });
        return runs;
      }));
      if (decoding || sweeping || stirring) wake();
      else {
        // Sleep between sweeps; retain active elapsed time without background jumps.
        const delay = 7000 - cycle;
        previous = 0;
        timer = setTimeout(() => { elapsed += delay; wake(); }, delay);
      }
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const bounds = element!.getBoundingClientRect();
      pointer = { x: (event.clientX - bounds.left) / bounds.width * 86,
        y: (event.clientY - bounds.top) / bounds.height * grid.length, at: performance.now() };
      clearTimeout(timer);
      wake();
    }
    function leave() { pointer = { x: -99, y: -99, at: -Infinity }; }
    function syncPreference() {
      setReduced(preference.matches);
      stop();
      setRows(still);
      wake();
    }
    function visibility() { if (document.hidden) stop(); else wake(); }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake(); else stop();
    });
    observer.observe(element);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', visibility);
    preference.addEventListener('change', syncPreference);
    syncPreference();
    return () => {
      disposed = true;
      stop();
      observer.disconnect();
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', visibility);
      preference.removeEventListener('change', syncPreference);
    };
  }, [paused]);

  return (
    <figure className="ascii-portrait">
      <div role="img" aria-label="尾灯白的字符头像：红发、眼镜、耳机和微笑">
        <div className="portrait-caption" aria-hidden="true"><span>┌─ fig.01 / self-portrait</span><span>86 cols ─┐</span></div>
        <pre ref={pre} aria-hidden="true">{rows.map((row, y) => <div key={y}>{row.map((run, x) => <span className={run.color} key={x}>{run.text}</span>)}</div>)}</pre>
      </div>
      <figcaption><span aria-hidden="true">└─ 尾灯白 / always curious</span>
        <button type="button" className="portrait-motion" disabled={reduced} onClick={() => setPaused(value => !value)}>
          {reduced ? '[ 静态模式 ]' : paused ? '[ 播放动效 ]' : '[ 暂停动效 ]'}
        </button>
      </figcaption>
    </figure>
  );
}
