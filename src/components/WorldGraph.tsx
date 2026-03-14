import { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { useWorldStore } from '../store/useWorldStore';

interface GNode {
  id: string;
  label: string;
  kind: 'node' | 'character' | 'story';
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

interface GLink {
  source: string | GNode;
  target: string | GNode;
  rel: string;
}

const KIND_COLOR: Record<GNode['kind'], string> = {
  node:      '#78b4dc',
  character: '#dc78b4',
  story:     '#b4dc78',
};

const KIND_LABEL: Record<GNode['kind'], string> = {
  node:      '地點',
  character: '角色',
  story:     '劇情',
};

interface Props { onClose: () => void }

export default function WorldGraph({ onClose }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const nodes = useWorldStore(s => s.nodes);
  const characters = useWorldStore(s => s.characters);
  const stories = useWorldStore(s => s.stories);

  const buildGraph = useCallback(() => {
    const gnodes: GNode[] = [];
    const glinks: GLink[] = [];

    nodes.forEach(n => gnodes.push({ id: n.id, label: n.name, kind: 'node' }));
    characters.forEach(c => {
      gnodes.push({ id: c.id, label: c.name, kind: 'character' });
      if (c.current_node_id) glinks.push({ source: c.id, target: c.current_node_id, rel: '在此' });
    });
    stories.forEach(s => {
      gnodes.push({ id: s.id, label: s.story_title, kind: 'story' });
      if (s.current_node_id) glinks.push({ source: s.id, target: s.current_node_id, rel: '發生於' });
      // related_character_ids from contrib form
      ((s as unknown as Record<string, unknown>).related_character_ids as string[] || []).forEach(cid => {
        glinks.push({ source: s.id, target: cid, rel: '涉及' });
      });
    });

    return { gnodes, glinks };
  }, [nodes, characters, stories]);

  useEffect(() => {
    const svg = d3.select(svgRef.current!);
    svg.selectAll('*').remove();

    const container = svgRef.current!.parentElement!;
    const W = container.clientWidth || 800;
    const H = container.clientHeight || 600;

    svg.attr('width', W).attr('height', H);

    const { gnodes, glinks } = buildGraph();
    if (gnodes.length === 0) return;

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', e => g.attr('transform', e.transform));

    svg.call(zoom as d3.ZoomBehavior<SVGSVGElement, unknown>);

    const g = svg.append('g');

    // arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 18).attr('refY', 0)
      .attr('markerWidth', 6).attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', 'rgba(255,255,255,0.2)');

    const sim = d3.forceSimulation<GNode>(gnodes)
      .force('link', d3.forceLink<GNode, GLink>(glinks).id(d => d.id).distance(90))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide(30));

    const link = g.append('g').selectAll('line')
      .data(glinks).join('line')
      .attr('stroke', 'rgba(255,255,255,0.12)')
      .attr('stroke-width', 1.5)
      .attr('marker-end', 'url(#arrow)');

    const linkLabel = g.append('g').selectAll('text')
      .data(glinks).join('text')
      .attr('font-size', 9)
      .attr('fill', 'rgba(255,255,255,0.3)')
      .attr('text-anchor', 'middle')
      .text(d => d.rel);

    const nodeG = g.append('g').selectAll('g')
      .data(gnodes).join('g')
      .attr('cursor', 'pointer')
      .call(
        d3.drag<SVGGElement, GNode>()
          .on('start', (event, d) => { if (!event.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
          .on('drag',  (event, d) => { d.fx = event.x; d.fy = event.y; })
          .on('end',   (event, d) => { if (!event.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }) as unknown as (s: d3.Selection<d3.BaseType | SVGGElement, GNode, SVGGElement, unknown>) => void
      );

    nodeG.append('circle')
      .attr('r', d => d.kind === 'node' ? 14 : 10)
      .attr('fill', d => KIND_COLOR[d.kind])
      .attr('fill-opacity', 0.85)
      .attr('stroke', d => KIND_COLOR[d.kind])
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.4);

    nodeG.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', 26)
      .attr('font-size', 10)
      .attr('fill', 'rgba(255,255,255,0.75)')
      .text(d => d.label.length > 8 ? d.label.slice(0, 8) + '…' : d.label);

    sim.on('tick', () => {
      link
        .attr('x1', d => (d.source as GNode).x!)
        .attr('y1', d => (d.source as GNode).y!)
        .attr('x2', d => (d.target as GNode).x!)
        .attr('y2', d => (d.target as GNode).y!);
      linkLabel
        .attr('x', d => ((d.source as GNode).x! + (d.target as GNode).x!) / 2)
        .attr('y', d => ((d.source as GNode).y! + (d.target as GNode).y!) / 2);
      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => { sim.stop(); };
  }, [buildGraph]);

  return (
    <motion.div
      className="wg-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="wg-modal">
        <div className="wg-header">
          <div className="wg-title">世界關係圖</div>
          <div className="wg-legend">
            {Object.entries(KIND_COLOR).map(([k, c]) => (
              <span key={k} className="wg-legend-item">
                <span className="wg-legend-dot" style={{ background: c }} />
                {KIND_LABEL[k as GNode['kind']]}
              </span>
            ))}
          </div>
          <button className="wg-close" onClick={onClose}>✕</button>
        </div>
        <div className="wg-canvas">
          <svg ref={svgRef} />
        </div>
        <div className="wg-hint">可拖拽節點 · 滾輪縮放</div>
      </div>
    </motion.div>
  );
}
