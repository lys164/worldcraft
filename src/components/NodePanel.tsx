import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { MapNode } from '../types';
import { useWorldStore } from '../store/useWorldStore';
import EventCard from './EventCard';
import NodeComments from './NodeComments';

interface Props {
  node: MapNode;
  onClose: () => void;
  worldId: string;
}

function isUsableAsset(url?: string) {
  return !!url && !url.includes('example.com');
}

const NODE_TYPE_LABELS: Record<string, string> = {
  location: '地點',
  time: '時間',
  event: '事件',
  object: '物品',
  character: '人物',
  abstract: '概念',
};

export default function NodePanel({ node, onClose, worldId }: Props) {
  const characters = useWorldStore(s => s.characters);
  const stories = useWorldStore(s => s.stories);
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);

  // 切換節點時滾回頂部
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [node.id]);

  const nodeCharacters = characters.filter(c => c.current_node_id === node.id);

  const handleEventClick = (event: { type: string; content_id: string }) => {
    if (event.type === 'story') {
      const story = stories.find(s => s.id === event.content_id);
      if (story) navigate(`/world/${worldId}/story/${story.id}`);
    }
  };

  const typeLabel = NODE_TYPE_LABELS[node.node_type] ?? node.node_type;

  return (
    <motion.div
      className="node-panel"
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      ref={scrollRef}
    >
      <button className="node-panel__close" onClick={onClose}>✕</button>

      <div className="node-panel__header">
        <span className="node-panel__type">{typeLabel}</span>
        <h2>{node.name}</h2>
      </div>

      {isUsableAsset(node.image_url) && (
        <div
          className="node-panel__image"
          style={{ backgroundImage: `url(${node.image_url})` }}
        />
      )}

      <p className="node-panel__description">{node.description || '暫無描述'}</p>

      {nodeCharacters.length > 0 && (
        <div className="node-panel__characters">
          <h3>在場角色</h3>
          {nodeCharacters.map(char => (
            <div key={char.id} className="character-chip">
              <div className="character-chip__avatar">
                {isUsableAsset(char.avatar_url)
                  ? <img src={char.avatar_url} alt={char.name} />
                  : <span>{char.name[0]}</span>
                }
              </div>
              <div>
                <div className="character-chip__name">{char.name}</div>
                <div className="character-chip__role">{char.role}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {node.events.length > 0 && (
        <div className="node-panel__events">
          <h3>可探索事件</h3>
          {node.events.map(event => (
            <EventCard
              key={event.id}
              event={event}
              onClick={() => handleEventClick(event)}
            />
          ))}
        </div>
      )}

      {nodeCharacters.length === 0 && node.events.length === 0 && (
        <div className="node-panel__empty">此地點暫無角色或事件</div>
      )}

      {/* Backlinks: 以此節點為發生地的故事 */}
      {(() => {
        const nodeStories = stories.filter(s =>
          s.current_node_id === node.id ||
          ((s as unknown as Record<string, unknown>).related_node_ids as string[] || []).includes(node.id)
        );
        if (!nodeStories.length) return null;
        return (
          <div className="node-panel__backlinks">
            <h3>發生在這裡的故事</h3>
            {nodeStories.map(s => (
              <div
                key={s.id}
                className="backlink-chip"
                onClick={() => navigate(`/world/${worldId}/story/${s.id}`)}
              >
                <span className="backlink-chip__icon">📖</span>
                <span className="backlink-chip__name">{s.story_title}</span>
                {s.story_type?.length > 0 && (
                  <span className="backlink-chip__tag">{s.story_type[0]}</span>
                )}
              </div>
            ))}
          </div>
        );
      })()}

      <div className="node-panel__comments">
        <h3 className="node-panel__comments-title">探索留言</h3>
        <NodeComments worldId={worldId} nodeId={node.id} />
      </div>
    </motion.div>
  );
}
