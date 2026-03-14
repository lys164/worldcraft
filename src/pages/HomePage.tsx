import { useRef, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorldStore } from '../store/useWorldStore';
import type { World } from '../types';


const GRADIENTS = [
  'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
  'linear-gradient(135deg, #1a1a2e, #16213e, #0f3460)',
  'linear-gradient(135deg, #1b0000, #3d0000, #6d0000)',
  'linear-gradient(135deg, #0a1628, #1a2640, #2a3f5f)',
  'linear-gradient(135deg, #1a0a2e, #2d1b69, #553c9a)',
  'linear-gradient(135deg, #0d1117, #1a2332, #2d3748)',
  'linear-gradient(135deg, #1a1a0a, #2e2e16, #4a4a28)',
  'linear-gradient(135deg, #0a1a1a, #163030, #264646)',
];

const LAYER_DEPTHS = [1.0];

interface CardLayout {
  id: string;
  world_name: string;
  tagline: string;
  genre: string;
  cover_image_url: string;
  node_count: number;
  character_count: number;
  story_count: number;
  x: number;
  y: number;
  w: number;
  h: number;
  layer: number;
  gradIdx: number;
}

const COL_W = 310;
const GAP = 3;
const N_COLS = 5;
// 每張卡片的高度（循環使用，製造視覺節奏）
const CARD_HEIGHTS = [480, 340, 420, 300, 500, 360, 440, 380, 520, 320];

function layoutCards(worlds: World[]): CardLayout[] {
  if (!worlds.length) return [];
  const colTops = new Array(N_COLS).fill(0);

  return worlds.map((w, i) => {
    // 放進最短的那一列
    const col = colTops.indexOf(Math.min(...colTops));
    const cardH = CARD_HEIGHTS[i % CARD_HEIGHTS.length];
    const x = col * (COL_W + GAP);
    const y = colTops[col];
    colTops[col] += cardH + GAP;

    return {
      id: w.id,
      world_name: w.world_name,
      tagline: w.tagline,
      genre: w.genre,
      cover_image_url: w.cover_image_url,
      node_count: w.node_count ?? 0,
      character_count: w.character_count ?? 0,
      story_count: w.story_count ?? 0,
      x, y,
      w: COL_W,
      h: cardH,
      layer: 0,
      gradIdx: i % GRADIENTS.length,
    };
  });
}


export default function HomePage() {
  const worlds = useWorldStore(s => s.worlds);
  const leaveWorld = useWorldStore(s => s.leaveWorld);
  const navigate = useNavigate();

  useEffect(() => {
    leaveWorld();
  }, [leaveWorld]);

  const cards = useMemo(() => layoutCards(worlds), [worlds]);
  const layers = useMemo(() => {
    const r: CardLayout[][] = [[]];
    cards.forEach(c => r[0].push(c));
    return r;
  }, [cards]);

  const containerRef = useRef<HTMLDivElement>(null);
  const layerEls = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const off = useRef({ x: 0, y: 0 });
  const drag = useRef(false);
  const moved = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const vel = useRef({ x: 0, y: 0 });
  const raf = useRef(0);

  const applyTransform = useCallback(() => {
    LAYER_DEPTHS.forEach((d, i) => {
      const el = layerEls.current[i];
      if (el) el.style.transform = `translate3d(${off.current.x * d}px,${off.current.y * d}px,0)`;
    });
  }, []);

  useEffect(() => {
    if (cards.length) {
      // 水平居中整個瀑布流，垂直從頂部開始留一點邊距
      const totalW = N_COLS * (COL_W + GAP) - GAP;
      off.current = { x: window.innerWidth / 2 - totalW / 2, y: 80 };
      applyTransform();
    }
  }, [cards, applyTransform]);

  const begin = useCallback((cx: number, cy: number) => {
    drag.current = true;
    moved.current = false;
    last.current = { x: cx, y: cy };
    vel.current = { x: 0, y: 0 };
    cancelAnimationFrame(raf.current);
    containerRef.current?.classList.add('is-dragging');
  }, []);

  const move = useCallback((cx: number, cy: number) => {
    if (!drag.current) return;
    const dx = cx - last.current.x;
    const dy = cy - last.current.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved.current = true;
    vel.current = { x: dx, y: dy };
    last.current = { x: cx, y: cy };
    off.current.x += dx;
    off.current.y += dy;
    applyTransform();
  }, [applyTransform]);

  const end = useCallback(() => {
    if (!drag.current) return;
    drag.current = false;
    containerRef.current?.classList.remove('is-dragging');
    const momentum = () => {
      vel.current.x *= 0.94;
      vel.current.y *= 0.94;
      if (Math.abs(vel.current.x) < 0.4 && Math.abs(vel.current.y) < 0.4) return;
      off.current.x += vel.current.x;
      off.current.y += vel.current.y;
      applyTransform();
      raf.current = requestAnimationFrame(momentum);
    };
    raf.current = requestAnimationFrame(momentum);
  }, [applyTransform]);

  const clickCard = useCallback((id: string) => {
    if (!moved.current) navigate(`/world/${id}`);
  }, [navigate]);

  return (
    <div
      ref={containerRef}
      className="home-canvas"
      onMouseDown={e => begin(e.clientX, e.clientY)}
      onMouseMove={e => move(e.clientX, e.clientY)}
      onMouseUp={end}
      onMouseLeave={() => { if (drag.current) end(); }}
      onTouchStart={e => begin(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchMove={e => move(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchEnd={end}
    >
      <div className="home-canvas__dots" />

      <header className="home-canvas__header">
        <h1>WORLDCRAFT</h1>
        <p>拖動探索 · 點擊進入世界</p>
      </header>

      {LAYER_DEPTHS.map((_depth, li) => (
        <div
          key={li}
          ref={el => { layerEls.current[li] = el; }}
          className={`home-canvas__layer home-canvas__layer--${li}`}
        >
          {layers[li].map((card, ci) => (
            <div
              key={card.id}
              className="canvas-card"
              style={{
                left: card.x,
                top: card.y,
                width: card.w,
                height: card.h,
                animationDelay: `${ci * 0.04}s`,
              } as React.CSSProperties}
              onClick={() => clickCard(card.id)}
            >
              <div
                className="canvas-card__bg"
                style={{
                  background: card.cover_image_url
                    ? `url(${card.cover_image_url}) center/cover`
                    : GRADIENTS[card.gradIdx],
                }}
              />
              <div className="canvas-card__info">
                <span className="canvas-card__genre">{card.genre}</span>
                <h3 className="canvas-card__name">{card.world_name}</h3>
                <p className="canvas-card__tagline">{card.tagline}</p>
              </div>
            </div>
          ))}
        </div>
      ))}

      <a href="/admin" className="home-canvas__admin">管理後台</a>
    </div>
  );
}
