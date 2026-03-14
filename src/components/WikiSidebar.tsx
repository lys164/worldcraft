import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useWorldStore } from '../store/useWorldStore';
import type { WikiEntry } from '../types';

const CATEGORIES = [
  { key: 'timeline',   label: '時間線' },
  { key: 'core_rules', label: '世界規則' },
] as const;

type CatKey = typeof CATEGORIES[number]['key'];

interface Props {
  onClose: () => void;
}

export default function WikiSidebar({ onClose }: Props) {
  const wiki = useWorldStore(s => s.wiki);
  const voteWiki = useWorldStore(s => s.voteWiki);
  const [activeCategory, setActiveCategory] = useState<CatKey>('core_rules');

  const filteredEntries = wiki
    .filter(e => e.category === activeCategory)
    .slice()
    .sort((a, b) => (b.likes - b.dislikes) - (a.likes - a.dislikes));

  return (
    <motion.div
      className="wiki-sidebar"
      initial={{ x: '-100%' }}
      animate={{ x: 0 }}
      exit={{ x: '-100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
    >
      <div className="wiki-sidebar__header">
        <h2>世界百科</h2>
        <button onClick={onClose}>&#x2715;</button>
      </div>

      <div className="wiki-sidebar__tabs">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            className={`wiki-tab ${activeCategory === cat.key ? 'wiki-tab--active' : ''}`}
            onClick={() => setActiveCategory(cat.key)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="wiki-sidebar__content">
        {filteredEntries.length === 0 ? (
          <div className="wiki-empty">暫無條目</div>
        ) : activeCategory === 'core_rules' ? (
          <RulesList entries={filteredEntries} onVote={voteWiki} />
        ) : (
          filteredEntries.map(entry => (
            <WikiEntryCard key={entry.id} entry={entry} onVote={voteWiki} />
          ))
        )}
      </div>
    </motion.div>
  );
}

/* 規則直接外顯，帶點贊/踩和創建者 */
function RulesList({ entries, onVote }: { entries: WikiEntry[]; onVote: (id: string, vt: 'like' | 'dislike') => void }) {
  return (
    <div className="wiki-rules">
      {entries.map((entry, i) => (
        <div key={entry.id} className="wiki-rule">
          <div className="wiki-rule__top">
            <span className="wiki-rule__num">{i + 1}</span>
            <p className="wiki-rule__text">{entry.content}</p>
          </div>
          <div className="wiki-rule__footer">
            <span className="wiki-entry__creator">{entry.creator}</span>
            <div className="wiki-entry__votes">
              <button className="vote-btn vote-btn--like" onClick={() => onVote(entry.id, 'like')}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2L10 9H2L6 2Z" fill="currentColor"/></svg>
                {entry.likes}
              </button>
              <button className="vote-btn vote-btn--dislike" onClick={() => onVote(entry.id, 'dislike')}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 10L2 3H10L6 10Z" fill="currentColor"/></svg>
                {entry.dislikes}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function WikiEntryCard({ entry, onVote }: { entry: WikiEntry; onVote: (id: string, vt: 'like' | 'dislike') => void }) {
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (bodyRef.current) setHeight(expanded ? bodyRef.current.scrollHeight : 0);
  }, [expanded]);

  return (
    <div className={`wiki-entry ${expanded ? 'wiki-entry--expanded' : ''}`}>
      <div className="wiki-entry__header" onClick={() => setExpanded(v => !v)}>
        <h4>{entry.title}</h4>
        <span className="wiki-entry__toggle" style={{ transform: expanded ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'transform 0.25s' }}>＋</span>
      </div>
      <div className="wiki-entry__body-wrap" style={{ height, overflow: 'hidden', transition: 'height 0.3s cubic-bezier(0.4,0,0.2,1)' }}>
        <div ref={bodyRef} className="wiki-entry__body">
          <p>{entry.content}</p>
          <div className="wiki-entry__meta">
            <span className="wiki-entry__creator">{entry.creator}</span>
            <div className="wiki-entry__votes">
              <button className="vote-btn vote-btn--like" onClick={e => { e.stopPropagation(); onVote(entry.id, 'like'); }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2L10 9H2L6 2Z" fill="currentColor"/></svg>
                {entry.likes}
              </button>
              <button className="vote-btn vote-btn--dislike" onClick={e => { e.stopPropagation(); onVote(entry.id, 'dislike'); }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 10L2 3H10L6 10Z" fill="currentColor"/></svg>
                {entry.dislikes}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
