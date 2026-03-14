import { motion } from 'framer-motion';
import type { WorldEvent } from '../types';

const EVENT_ICONS: Record<string, string> = {
  story: '📖',
  chat: '💬',
  puzzle: '🧩',
};

interface Props {
  event: WorldEvent;
  onClick?: () => void;
}

export default function EventCard({ event, onClick }: Props) {
  return (
    <motion.div
      className="event-card"
      whileHover={{ x: 4 }}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <span className="event-card__icon">{EVENT_ICONS[event.type] || '📌'}</span>
      <div className="event-card__content">
        <div className="event-card__title">{event.title}</div>
        <div className="event-card__type">{event.type}</div>
        {event.trigger_condition && (
          <div className="event-card__condition">條件: {event.trigger_condition}</div>
        )}
      </div>
      <span className="event-card__arrow">&rarr;</span>
    </motion.div>
  );
}
