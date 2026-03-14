import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type UserActivityType = 'node_added' | 'character_added' | 'story_added' | 'rule_added';
type WorldEventType = 'world_event';
type ActivityType = UserActivityType | WorldEventType;

interface ActivityEntry {
  id: string;
  type: ActivityType;
  actor: string;
  label: string;
  detail: string;
  ts: number;
}

const USER_TYPE_CONFIG: Record<UserActivityType, { icon: string; verb: string; color: string }> = {
  node_added:      { icon: '📍', verb: '記錄了地點', color: '#78b4dc' },
  character_added: { icon: '👤', verb: '立傳了角色', color: '#dc78b4' },
  story_added:     { icon: '📖', verb: '寫入了劇情', color: '#b4dc78' },
  rule_added:      { icon: '⚖️', verb: '立下了法則', color: '#dcb478' },
};

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return '剛剛';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

function isWorldEvent(type: ActivityType): type is WorldEventType {
  return type === 'world_event';
}

interface Props { worldId: string }

export default function WorldActivity({ worldId }: Props) {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/worlds/${worldId}/activity?limit=30`);
      if (res.ok) setEntries(await res.json());
    } catch { /* silent */ }
  }, [worldId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  // 點外部關閉
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  // ESC 關閉
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  const latest = entries[0];
  const latestIsEvent = latest && isWorldEvent(latest.type);

  return (
    <div ref={containerRef} className={`wa ${open ? 'wa--open' : ''}`}>
      <AnimatePresence mode="wait">
        {!open ? (
          /* 收起態：Ticker */
          <motion.button
            key="ticker"
            className="wa-ticker"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
          >
            <span className={`wa-ticker__dot ${latestIsEvent ? 'wa-ticker__dot--event' : ''}`} />
            {latest ? (
              latestIsEvent ? (
                <>
                  <span className="wa-ticker__breaking">世界快訊</span>
                  <span className="wa-ticker__label">{latest.label}</span>
                  <span className="wa-ticker__time">{timeAgo(latest.ts)}</span>
                </>
              ) : (
                <>
                  <span className="wa-ticker__actor">{latest.actor}</span>
                  <span className="wa-ticker__verb">{USER_TYPE_CONFIG[latest.type as UserActivityType].verb}</span>
                  <span className="wa-ticker__label">「{latest.label}」</span>
                  <span className="wa-ticker__time">{timeAgo(latest.ts)}</span>
                </>
              )
            ) : (
              <span className="wa-ticker__label">世界動態</span>
            )}
            <span className="wa-ticker__expand">↑</span>
          </motion.button>
        ) : (
          /* 展開態：面板 */
          <motion.div
            key="panel"
            className="wa-panel"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            <div className="wa-panel__head">
              <span className="wa-panel__title">世界動態</span>
              <button className="wa-panel__close" onClick={() => setOpen(false)} title="收起 (Esc)">↓</button>
            </div>
            <div className="wa-panel__list">
              {entries.length === 0 && (
                <div className="wa-panel__empty">暫無動態——成為第一位歷史書寫者</div>
              )}
              {entries.map((e, i) => {
                if (isWorldEvent(e.type)) {
                  return (
                    <motion.div
                      key={e.id}
                      className="wa-entry wa-entry--event"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.025, duration: 0.2 }}
                    >
                      <span className="wa-entry__event-bar" />
                      <div className="wa-entry__body">
                        <span className="wa-entry__breaking-tag">世界快訊</span>
                        <span className="wa-entry__event-label">{e.label}</span>
                        {e.detail && <span className="wa-entry__event-detail">{e.detail}</span>}
                      </div>
                      <span className="wa-entry__time">{timeAgo(e.ts)}</span>
                    </motion.div>
                  );
                }
                const cfg = USER_TYPE_CONFIG[e.type as UserActivityType];
                return (
                  <motion.div
                    key={e.id}
                    className="wa-entry"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.025, duration: 0.2 }}
                  >
                    <span className="wa-entry__icon" style={{ color: cfg.color }}>{cfg.icon}</span>
                    <div className="wa-entry__body">
                      <span className="wa-entry__actor">{e.actor}</span>
                      <span className="wa-entry__verb">{cfg.verb}</span>
                      <span className="wa-entry__label">「{e.label}」</span>
                      {e.detail && <span className="wa-entry__detail">{e.detail}</span>}
                    </div>
                    <span className="wa-entry__time">{timeAgo(e.ts)}</span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
