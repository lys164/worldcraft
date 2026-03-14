import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import type { MapNode as MapNodeType } from '../types';

interface Props {
  node: MapNodeType;
  isSelected: boolean;
  onClick: () => void;
}

function seededRot(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 11) - 5);
}

function isUsableAsset(url?: string) {
  return !!url && !url.includes('example.com');
}

// 按節點類型定義手繪地形風格
const TERRAIN_CONFIG: Record<string, { fill: string; ink: string; terrain: string }> = {
  location:  { fill: '#c8b896', ink: '#5c4a3a', terrain: 'hills' },
  character: { fill: '#c8b0a0', ink: '#5c3a2a', terrain: 'ruins' },
  event:     { fill: '#b0c0a8', ink: '#3a5c3a', terrain: 'forest' },
  object:    { fill: '#a8b8c8', ink: '#2a4a5c', terrain: 'water' },
  time:      { fill: '#c0b8d0', ink: '#4a3a5c', terrain: 'mountains' },
  abstract:  { fill: '#d0c8a8', ink: '#5c4a1a', terrain: 'compass' },
};

function HanddrawnIcon({ nodeType, locked }: { nodeType: string; locked: boolean }) {
  const cfg = TERRAIN_CONFIG[nodeType] ?? TERRAIN_CONFIG.location;
  const { fill, ink, terrain } = cfg;
  const cx = 36, cy = 36;
  const op = 0.55;

  const marks = (() => {
    if (locked) return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        <rect x={26} y={28} width={20} height={16} rx={2} strokeWidth={1.5} />
        <path d={`M30,28 Q30,20 36,20 Q42,20 42,28`} strokeWidth={1.5} />
        <circle cx={36} cy={36} r={2.5} fill={ink} opacity={0.6} />
      </g>
    );

    if (terrain === 'hills') return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        {([[-13,4],[-1,1],[11,3]] as [number,number][]).map(([dx,dy],i) => (
          <path key={i} d={`M${cx+dx-9},${cy+dy+8} Q${cx+dx},${cy+dy-4} ${cx+dx+9},${cy+dy+8}`} strokeWidth={1.4} />
        ))}
        {([[-7,16],[7,14]] as [number,number][]).map(([dx,dy],i) => (
          <path key={i} d={`M${cx+dx-6},${cy+dy+6} Q${cx+dx},${cy+dy-3} ${cx+dx+6},${cy+dy+6}`} strokeWidth={1} />
        ))}
        <path d={`M${cx-16},${cy+22} L${cx+16},${cy+22}`} strokeWidth={0.7} opacity={0.3} />
      </g>
    );

    if (terrain === 'forest') return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        {([[-13,0],[-1,-3],[11,0]] as [number,number][]).map(([dx,dy],i) => (
          <g key={i}>
            <path d={`M${cx+dx},${cy+dy-2} L${cx+dx-7},${cy+dy+10} L${cx+dx+7},${cy+dy+10} Z`} strokeWidth={1.3} />
            <path d={`M${cx+dx},${cy+dy+4} L${cx+dx-5},${cy+dy+12} L${cx+dx+5},${cy+dy+12} Z`} strokeWidth={0.9} />
            <line x1={cx+dx} y1={cy+dy+10} x2={cx+dx} y2={cy+dy+16} strokeWidth={1.1} />
          </g>
        ))}
        <path d={`M${cx-16},${cy+18} L${cx+16},${cy+18}`} strokeWidth={0.7} opacity={0.3} />
      </g>
    );

    if (terrain === 'ruins') return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        {([[-11,2],[1,-1],[13,2]] as [number,number][]).map(([dx,dy],i) => (
          <g key={i}>
            <rect x={cx+dx-5} y={cy+dy+2} width={10} height={16} strokeWidth={1.2} />
            <line x1={cx+dx-5} y1={cy+dy+7} x2={cx+dx+5} y2={cy+dy+7} strokeWidth={0.8} />
            <line x1={cx+dx} y1={cy+dy+2} x2={cx+dx} y2={cy+dy-5} strokeWidth={1.1} />
          </g>
        ))}
        <path d={`M${cx-16},${cy+20} L${cx+16},${cy+20}`} strokeWidth={0.7} opacity={0.3} />
      </g>
    );

    if (terrain === 'water') return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        {([0,8,16,24] as number[]).map((dy, i) => (
          <path key={i}
            d={`M${cx-16},${cy+dy-10} Q${cx-8},${cy+dy-15} ${cx},${cy+dy-10} Q${cx+8},${cy+dy-5} ${cx+16},${cy+dy-10}`}
            strokeWidth={i % 2 === 0 ? 1.3 : 0.8}
          />
        ))}
        {([[-8,18],[6,17]] as [number,number][]).map(([dx,dy],i) => (
          <ellipse key={i} cx={cx+dx} cy={cy+dy} rx={4} ry={2} strokeWidth={0.8} />
        ))}
      </g>
    );

    if (terrain === 'mountains') return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        {([[-13,4],[0,-2],[13,4]] as [number,number][]).map(([dx,dy],i) => (
          <g key={i}>
            <path d={`M${cx+dx-11},${cy+dy+14} L${cx+dx},${cy+dy-8} L${cx+dx+11},${cy+dy+14}`} strokeWidth={1.5} />
            <path d={`M${cx+dx-4},${cy+dy+3} L${cx+dx},${cy+dy-8} L${cx+dx+4},${cy+dy+3}`} strokeWidth={0.8} />
          </g>
        ))}
        <path d={`M${cx-16},${cy+16} L${cx+16},${cy+16}`} strokeWidth={0.7} opacity={0.3} />
      </g>
    );

    // compass (abstract)
    return (
      <g opacity={op} stroke={ink} fill="none" strokeLinecap="round">
        <circle cx={cx} cy={cy+4} r={14} strokeWidth={0.9} />
        <circle cx={cx} cy={cy+4} r={4} strokeWidth={0.9} />
        {([0,90,180,270] as number[]).map((deg,i) => {
          const r = deg * Math.PI / 180;
          const x2 = Math.sin(r)*14, y2 = -Math.cos(r)*14;
          return <line key={i} x1={Math.sin(r)*4} y1={cy+4-Math.cos(r)*4} x2={cx+x2} y2={cy+4+y2} strokeWidth={i===0?1.3:0.8} />;
        })}
        <text x={cx} y={cy-12} textAnchor="middle" fontSize={8} fill={ink} fontFamily="Georgia,serif" fontStyle="italic" stroke="none" opacity={0.7}>N</text>
      </g>
    );
  })();

  return (
    <svg width={72} height={72} viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id={`paper-${nodeType}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" result="noise" />
          <feColorMatrix type="saturate" values="0" in="noise" result="gn" />
          <feBlend in="SourceGraphic" in2="gn" mode="multiply" />
        </filter>
      </defs>
      {/* Parchment card */}
      <rect x={2} y={2} width={68} height={68} rx={4}
        fill={fill} stroke={ink} strokeWidth={1.2} opacity={0.9}
        filter={`url(#paper-${nodeType})`}
      />
      {/* Inner border */}
      <rect x={5} y={5} width={62} height={62} rx={3}
        fill="none" stroke={ink} strokeWidth={0.5} strokeDasharray="3,4" opacity={0.3}
      />
      {marks}
    </svg>
  );
}

export default function MapNode({ node, isSelected, onClick }: Props) {
  const isLocked = node.state === 'locked';
  const tilt = seededRot(node.id);
  const [imageFailed, setImageFailed] = useState(false);
  const visualUrl = useMemo(() => {
    if (isUsableAsset(node.icon_url)) return node.icon_url;
    if (isUsableAsset(node.image_url)) return node.image_url;
    return '';
  }, [node.icon_url, node.image_url]);

  return (
    <motion.div
      className={`map-node ${isSelected ? 'map-node--selected' : ''} ${isLocked ? 'map-node--locked' : ''}`}
      style={{ left: node.map_position.x, top: node.map_position.y, rotate: tilt }}
      whileHover={!isLocked ? { scale: 1.12, rotate: 0 } : undefined}
      whileTap={!isLocked ? { scale: 0.94 } : undefined}
      onClick={(e) => { e.stopPropagation(); if (!isLocked) onClick(); }}
    >
      {visualUrl && !imageFailed ? (
        <div className="map-node__custom-icon">
          <img src={visualUrl} alt="" draggable={false} onError={() => setImageFailed(true)} />
        </div>
      ) : (
        <div className="map-node__sketch">
          <HanddrawnIcon nodeType={node.node_type} locked={isLocked} />
        </div>
      )}
      <div className="map-node__tag">
        <span>{node.name}</span>
      </div>
      {!isLocked && node.state === 'discovered' && (
        <div className="map-node__pulse" />
      )}
    </motion.div>
  );
}
