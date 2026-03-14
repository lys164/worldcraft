import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useWorldStore } from '../store/useWorldStore';
import MapNode from '../components/MapNode';
import NodePanel from '../components/NodePanel';
import WikiSidebar from '../components/WikiSidebar';
import ContributeModal from '../components/ContributeModal';
import WorldActivity from '../components/WorldActivity';

const MAP_MIN_W = 1280;
const MAP_MIN_H = 720;
const MAP_PAD = 150;
const MAP_ASPECT = 16 / 9;

interface MapView {
  x: number;
  y: number;
  scale: number;
}

function getMinScale(containerWidth: number, containerHeight: number, mapWidth: number, mapHeight: number) {
  return Math.max(containerWidth / mapWidth, containerHeight / mapHeight, 1);
}

function clampView(view: MapView, containerWidth: number, containerHeight: number, mapWidth: number, mapHeight: number): MapView {
  const minScale = getMinScale(containerWidth, containerHeight, mapWidth, mapHeight);
  const scale = Math.max(minScale, Math.min(3, view.scale));
  const scaledWidth = mapWidth * scale;
  const scaledHeight = mapHeight * scale;
  const minX = containerWidth - scaledWidth;
  const minY = containerHeight - scaledHeight;

  return {
    scale,
    x: Math.min(0, Math.max(minX, view.x)),
    y: Math.min(0, Math.max(minY, view.y)),
  };
}

function getResetView(containerWidth: number, containerHeight: number, mapWidth: number, mapHeight: number): MapView {
  const scale = getMinScale(containerWidth, containerHeight, mapWidth, mapHeight);
  const scaledWidth = mapWidth * scale;
  const scaledHeight = mapHeight * scale;

  return {
    scale,
    x: (containerWidth - scaledWidth) / 2,
    y: (containerHeight - scaledHeight) / 2,
  };
}

export default function WorldMapPage() {
  const { worldId = '' } = useParams();
  const navigate = useNavigate();

  const enterWorld = useWorldStore(s => s.enterWorld);
  const currentWorldId = useWorldStore(s => s.currentWorldId);
  const world = useWorldStore(s => s.worlds.find(w => w.id === worldId));
  const nodes = useWorldStore(s => s.nodes);
  const selectedNodeId = useWorldStore(s => s.selectedNodeId);
  const selectNode = useWorldStore(s => s.selectNode);
  const wikiOpen = useWorldStore(s => s.wikiOpen);
  const setWikiOpen = useWorldStore(s => s.setWikiOpen);

  const [contributeOpen, setContributeOpen] = useState(false);

  // hint 首次拖曳後淡出
  const [hintVisible, setHintVisible] = useState(true);
  const hintDismissed = useRef(false);
  const dismissHint = useCallback(() => {
    if (!hintDismissed.current) {
      hintDismissed.current = true;
      setHintVisible(false);
    }
  }, []);

  // 面板互斥：打開 wiki 時關閉 node panel，反之亦然
  const openWiki = useCallback(() => {
    selectNode(null);
    setWikiOpen(true);
  }, [selectNode, setWikiOpen]);

  const openNode = useCallback((nodeId: string) => {
    setWikiOpen(false);
    selectNode(nodeId === selectedNodeId ? null : nodeId);
  }, [setWikiOpen, selectNode, selectedNodeId]);

  const mapSize = useMemo(() => {
    if (!nodes.length) return { w: MAP_MIN_W, h: MAP_MIN_H };
    const maxX = Math.max(...nodes.map(n => n.map_position.x));
    const maxY = Math.max(...nodes.map(n => n.map_position.y));
    let w = Math.max(MAP_MIN_W, maxX + MAP_PAD);
    let h = Math.max(MAP_MIN_H, maxY + MAP_PAD);

    // Keep a consistent map aspect so uploaded backgrounds can fill the whole canvas.
    if (w / h > MAP_ASPECT) {
      h = Math.round(w / MAP_ASPECT);
    } else {
      w = Math.round(h * MAP_ASPECT);
    }

    return { w, h };
  }, [nodes]);

  const [view, setView] = useState<MapView>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (worldId && worldId !== currentWorldId) {
      enterWorld(worldId);
    }
  }, [worldId, currentWorldId, enterWorld]);

  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setView(getResetView(rect.width, rect.height, mapSize.w, mapSize.h));
    }
  }, [mapSize]);

  useEffect(() => {
    const handleResize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setView(prev => clampView(prev, rect.width, rect.height, mapSize.w, mapSize.h));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mapSize]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setHasMoved(false);
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    dismissHint();
  }, [dismissHint]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) setHasMoved(true);
    setView(prev => clampView(
      { ...prev, x: prev.x + dx, y: prev.y + dy },
      rect.width,
      rect.height,
      mapSize.w,
      mapSize.h,
    ));
  }, [isDragging, mapSize]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const factor = e.deltaY > 0 ? 0.92 : 1.08;

    setView(prev => {
      const minScale = getMinScale(rect.width, rect.height, mapSize.w, mapSize.h);
      const newScale = Math.min(3, Math.max(minScale, prev.scale * factor));
      const ratio = newScale / prev.scale;
      return clampView({
        x: mouseX - (mouseX - prev.x) * ratio,
        y: mouseY - (mouseY - prev.y) * ratio,
        scale: newScale,
      }, rect.width, rect.height, mapSize.w, mapSize.h);
    });
  }, [mapSize]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handleNodeClick = useCallback((nodeId: string) => {
    if (hasMoved) return;
    openNode(nodeId);
  }, [hasMoved, openNode]);

  const handleMapClick = useCallback(() => {
    if (hasMoved) return;
    selectNode(null);
  }, [hasMoved, selectNode]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) ?? null;

  if (!world) {
    return (
      <div className="not-found">
        <h2>世界不存在</h2>
        <button onClick={() => navigate('/')}>返回首頁</button>
      </div>
    );
  }

  const zoom = (factor: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setView(v => clampView({ ...v, scale: Math.min(3, Math.max(0.3, v.scale * factor)) }, rect.width, rect.height, mapSize.w, mapSize.h));
  };
  const resetView = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setView(getResetView(rect.width, rect.height, mapSize.w, mapSize.h));
  };

  return (
    <div className="map-page">
      {/* 左上角：返回 */}
      <button className="map-float-btn map-float-btn--back" onClick={() => navigate('/')}>
        ← 返回
      </button>

      {/* 頂部中央：世界名稱 */}
      <div className="map-world-title">
        <span>{world.world_name}</span>
        {world.tagline && <small>{world.tagline}</small>}
      </div>

      {/* 右上角：Wiki */}
      <button
        className={`map-float-btn map-float-btn--wiki ${wikiOpen ? 'active' : ''}`}
        onClick={openWiki}
      >
        ☰ 世界百科
      </button>

      {/* 左下角：貢獻內容 */}
      <button
        className="map-float-btn map-float-btn--contribute"
        onClick={() => setContributeOpen(true)}
      >
        ＋ 貢獻內容
      </button>

      <div
        className="map-container"
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleMapClick}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        <div
          className="map-canvas"
          style={{
            width: mapSize.w,
            height: mapSize.h,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            transformOrigin: '0 0',
            backgroundImage: world.map_background_url ? `url(${world.map_background_url})` : undefined,
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        >
          {!world.map_background_url && <div className="map-bg-pattern" />}

          {nodes.map(node => (
            <MapNode
              key={node.id}
              node={node}
              isSelected={node.id === selectedNodeId}
              onClick={() => handleNodeClick(node.id)}
            />
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedNode && (
          <NodePanel
            node={selectedNode}
            onClose={() => selectNode(null)}
            worldId={worldId}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {wikiOpen && <WikiSidebar onClose={() => setWikiOpen(false)} />}
      </AnimatePresence>

      {/* 右下角縮放控制 */}
      <div className="map-zoom-controls">
        <button onClick={() => zoom(1.2)} title="放大">＋</button>
        <button onClick={resetView} title="重置視角">⊙</button>
        <button onClick={() => zoom(0.8)} title="縮小">－</button>
      </div>

      {/* 底部操作提示（首次互動後淡出） */}
      <div className={`map-hint ${hintVisible ? '' : 'map-hint--hidden'}`}>
        滾輪縮放 · 拖曳移動 · 點擊節點探索
      </div>

      {/* 世界動態（底部滾動條） */}
      <WorldActivity worldId={worldId} />

      <AnimatePresence>
        {contributeOpen && (
          <ContributeModal worldId={worldId} onClose={() => setContributeOpen(false)} />
        )}
      </AnimatePresence>

    </div>
  );
}
