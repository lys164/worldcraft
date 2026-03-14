import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useWorldStore } from '../store/useWorldStore';

export default function StoryPage() {
  const { worldId = '', storyId = '' } = useParams();
  const navigate = useNavigate();
  const story = useWorldStore(s => s.stories.find(st => st.id === storyId));

  if (!story) {
    return (
      <div className="not-found">
        <h2>劇情未找到</h2>
        <button onClick={() => navigate(`/world/${worldId}`)}>返回地圖</button>
      </div>
    );
  }

  return (
    <div className="story-page">
      <button className="story-back" onClick={() => navigate(`/world/${worldId}`)}>
        &larr; 返回地圖
      </button>

      <motion.div
        className="story-container"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <h1 className="story-title">{story.story_title}</h1>

        <div className="story-tags">
          {story.story_type.map(t => (
            <span key={t} className="story-tag">{t}</span>
          ))}
          {story.script_scene_tags.map(t => (
            <span key={t} className="story-tag story-tag--scene">{t}</span>
          ))}
        </div>

        <div className="story-opening">
          {story.story_opening.split('\n').map((line, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.3 }}
            >
              {line}
            </motion.p>
          ))}
        </div>

        {story.roles.length > 0 && (
          <div className="story-roles">
            <h3>角色</h3>
            {story.roles.map(role => (
              <div key={role.role_name} className="story-role">
                <div className="story-role__name">{role.role_name}</div>
                <div className="story-role__identity">
                  {role.role_identity.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="story-coming-soon">
          <p>互動劇情系統開發中⋯⋯</p>
          <div className="story-choices">
            <button className="story-choice" onClick={() => navigate(`/world/${worldId}`)}>
              【返回地圖】
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
