import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../api/client';
import { useWorldStore } from '../store/useWorldStore';

type TabKey = 'node' | 'character' | 'story' | 'rule';

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'node',      label: '地點',  icon: '📍' },
  { key: 'character', label: '角色',  icon: '👤' },
  { key: 'story',     label: '劇情',  icon: '📖' },
  { key: 'rule',      label: '世界規則', icon: '⚖️' },
];

const NODE_TYPES = [
  { value: 'location',  label: '地點' },
  { value: 'event',     label: '事件' },
  { value: 'character', label: '人物' },
  { value: 'object',    label: '物品' },
  { value: 'time',      label: '時間' },
  { value: 'abstract',  label: '概念' },
];

interface Props {
  worldId: string;
  onClose: () => void;
}

export default function ContributeModal({ worldId, onClose }: Props) {
  const [tab, setTab] = useState<TabKey>('node');

  return (
    <motion.div
      className="contribute-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="contribute-modal"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.97 }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="contribute-modal__header">
          <div className="contribute-modal__title">
            <span className="contribute-modal__icon">✦</span>
            <h3>為世界貢獻內容</h3>
          </div>
          <button className="contribute-modal__close" onClick={onClose}>✕</button>
        </div>

        <div className="contribute-modal__tabs">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`contribute-tab ${tab === t.key ? 'contribute-tab--active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="contribute-modal__body">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {tab === 'node'      && <NodeForm      worldId={worldId} onClose={onClose} />}
              {tab === 'character' && <CharacterForm  worldId={worldId} onClose={onClose} />}
              {tab === 'story'     && <StoryForm      worldId={worldId} onClose={onClose} />}
              {tab === 'rule'      && <RuleForm       worldId={worldId} onClose={onClose} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── 通用 hooks ── */
function useSubmit(worldId: string, onClose: () => void) {
  const fetchWorldData = useWorldStore(s => s.fetchWorldData);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (fn: () => Promise<unknown>) => {
    setError('');
    setSaving(true);
    try {
      await fn();
      await fetchWorldData(worldId);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : '提交失敗，請稍後再試');
    } finally {
      setSaving(false);
    }
  };

  return { saving, error, submit };
}

/* ── 地點表單 ── */
function NodeForm({ worldId, onClose }: { worldId: string; onClose: () => void }) {
  const { saving, error, submit } = useSubmit(worldId, onClose);
  const [form, setForm] = useState({
    name: '',
    node_type: 'location',
    description: '',
    map_position_x: 500,
    map_position_y: 350,
    state: 'discovered',
  });
  const s = (k: keyof typeof form, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => submit(() => api.addNode(worldId, {
    id: `node_${Date.now()}`,
    name: form.name,
    node_type: form.node_type,
    description: form.description,
    map_position: { x: form.map_position_x, y: form.map_position_y },
    state: form.state,
    image_url: '',
    icon_url: '',
    triggers: [],
    events: [],
  }));

  return (
    <div className="contribute-form">
      <Field label="地點名稱" required>
        <input className="c-input" value={form.name} onChange={e => s('name', e.target.value)} placeholder="例：廢棄圖書館" />
      </Field>
      <Field label="地點類型">
        <select className="c-input" value={form.node_type} onChange={e => s('node_type', e.target.value)}>
          {NODE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </Field>
      <Field label="描述" required>
        <textarea className="c-input c-textarea" rows={4} value={form.description} onChange={e => s('description', e.target.value)} placeholder="描述這個地點的外觀、氛圍和背景故事…" />
      </Field>
      <div className="c-row">
        <Field label="地圖 X 座標">
          <input className="c-input" type="number" value={form.map_position_x} onChange={e => s('map_position_x', +e.target.value)} />
        </Field>
        <Field label="地圖 Y 座標">
          <input className="c-input" type="number" value={form.map_position_y} onChange={e => s('map_position_y', +e.target.value)} />
        </Field>
      </div>
      <Field label="初始狀態">
        <select className="c-input" value={form.state} onChange={e => s('state', e.target.value)}>
          <option value="discovered">已發現</option>
          <option value="locked">鎖定</option>
        </select>
      </Field>
      <FormFooter saving={saving} error={error} disabled={!form.name || !form.description} onSubmit={handleSubmit} />
    </div>
  );
}

/* ── 角色表單 ── */
function CharacterForm({ worldId, onClose }: { worldId: string; onClose: () => void }) {
  const { saving, error, submit } = useSubmit(worldId, onClose);
  const nodes = useWorldStore(s => s.nodes);
  const [form, setForm] = useState({
    name: '',
    role: '',
    description: '',
    current_node_id: '',
    chat_enabled: true,
  });
  const s = (k: keyof typeof form, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => submit(() => api.addCharacter(worldId, {
    id: `char_${Date.now()}`,
    name: form.name,
    role: form.role,
    description: form.description,
    current_node_id: form.current_node_id,
    chat_enabled: form.chat_enabled,
    avatar_url: '',
    portrait_url: '',
  }));

  return (
    <div className="contribute-form">
      <Field label="角色名稱" required>
        <input className="c-input" value={form.name} onChange={e => s('name', e.target.value)} placeholder="例：神秘旅人" />
      </Field>
      <Field label="角色身份 / 職業" required>
        <input className="c-input" value={form.role} onChange={e => s('role', e.target.value)} placeholder="例：前情報員、鍊金術師" />
      </Field>
      <Field label="角色描述" required>
        <textarea className="c-input c-textarea" rows={4} value={form.description} onChange={e => s('description', e.target.value)} placeholder="描述角色的外貌、性格、背景故事及秘密…" />
      </Field>
      <Field label="所在地點">
        <select className="c-input" value={form.current_node_id} onChange={e => s('current_node_id', e.target.value)}>
          <option value="">無固定地點</option>
          {nodes.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
        </select>
      </Field>
      <Field label="可聊天互動">
        <div className="c-radio-group">
          {[{ val: true, label: '是' }, { val: false, label: '否' }].map(opt => (
            <label key={String(opt.val)} className="c-radio">
              <input type="radio" checked={form.chat_enabled === opt.val} onChange={() => s('chat_enabled', opt.val)} />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </Field>
      <FormFooter saving={saving} error={error} disabled={!form.name || !form.role || !form.description} onSubmit={handleSubmit} />
    </div>
  );
}

/* ── 多選 Tag 組件 ── */
function MultiSelect({ options, selected, onChange, placeholder }: {
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  return (
    <div className="c-multiselect">
      {options.length === 0 && <span className="c-multiselect__empty">{placeholder || '暫無可選項'}</span>}
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          className={`c-ms-tag ${selected.includes(o.id) ? 'c-ms-tag--on' : ''}`}
          onClick={() => toggle(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── 劇情表單 ── */
function StoryForm({ worldId, onClose }: { worldId: string; onClose: () => void }) {
  const { saving, error, submit } = useSubmit(worldId, onClose);
  const nodes = useWorldStore(s => s.nodes);
  const characters = useWorldStore(s => s.characters);
  const [form, setForm] = useState({
    story_title: '',
    current_node_id: '',
    story_type: '',
    gameplay_type: '主叙事',
    story_opening: '',
    story_content: '',
    story_rules: '',
  });
  const [relatedNodes, setRelatedNodes] = useState<string[]>([]);
  const [relatedChars, setRelatedChars] = useState<string[]>([]);
  const s = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => submit(() => api.addStory(worldId, {
    id: `story_${Date.now()}`,
    story_title: form.story_title,
    current_node_id: form.current_node_id,
    story_type: form.story_type ? form.story_type.split(',').map(x => x.trim()).filter(Boolean) : [],
    gameplay_type: form.gameplay_type,
    story_opening: form.story_opening,
    story_content: form.story_content,
    story_rules: form.story_rules,
    script_scene_tags: [],
    story_tag: [],
    roles: [],
    npcs: [],
    related_node_ids: relatedNodes,
    related_character_ids: relatedChars,
  }));

  return (
    <div className="contribute-form">
      <Field label="劇情標題" required>
        <input className="c-input" value={form.story_title} onChange={e => s('story_title', e.target.value)} placeholder="例：失落的遺囑" />
      </Field>
      <Field label="主要發生地點">
        <select className="c-input" value={form.current_node_id} onChange={e => s('current_node_id', e.target.value)}>
          <option value="">無固定地點</option>
          {nodes.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
        </select>
      </Field>
      <Field label="還涉及哪些地點？">
        <MultiSelect
          options={nodes.map(n => ({ id: n.id, label: n.name }))}
          selected={relatedNodes}
          onChange={setRelatedNodes}
          placeholder="暫無地點可選"
        />
      </Field>
      <Field label="涉及哪些角色？">
        <MultiSelect
          options={characters.map(c => ({ id: c.id, label: c.name }))}
          selected={relatedChars}
          onChange={setRelatedChars}
          placeholder="暫無角色可選"
        />
      </Field>
      <div className="c-row">
        <Field label="故事類型（逗號分隔）">
          <input className="c-input" value={form.story_type} onChange={e => s('story_type', e.target.value)} placeholder="懸疑, 冒險" />
        </Field>
        <Field label="玩法">
          <select className="c-input" value={form.gameplay_type} onChange={e => s('gameplay_type', e.target.value)}>
            <option value="主叙事">主敘事</option>
            <option value="主互动">主互動</option>
          </select>
        </Field>
      </div>
      <Field label="開場白" required>
        <textarea className="c-input c-textarea" rows={4} value={form.story_opening} onChange={e => s('story_opening', e.target.value)} placeholder="用第一人稱或旁白描述玩家進入劇情的第一幕場景…" />
      </Field>
      <Field label="劇情概要">
        <textarea className="c-input c-textarea" rows={3} value={form.story_content} onChange={e => s('story_content', e.target.value)} placeholder="簡述這條劇情的走向和核心衝突…" />
      </Field>
      <Field label="特殊規則（選填）">
        <input className="c-input" value={form.story_rules} onChange={e => s('story_rules', e.target.value)} placeholder="本劇情特有的遊玩規則或限制" />
      </Field>
      <FormFooter saving={saving} error={error} disabled={!form.story_title || !form.story_opening} onSubmit={handleSubmit} />
    </div>
  );
}

/* ── 世界規則表單 ── */
function RuleForm({ worldId, onClose }: { worldId: string; onClose: () => void }) {
  const { saving, error, submit } = useSubmit(worldId, onClose);
  const [content, setContent] = useState('');

  const handleSubmit = () => submit(() => api.addRule(worldId, content));

  return (
    <div className="contribute-form">
      <div className="c-rule-hint">
        世界規則定義了這個世界的運行法則——物理定律、社會契約、魔法限制，或任何讓這個世界與眾不同的核心設定。
      </div>
      <Field label="規則內容" required>
        <textarea
          className="c-input c-textarea"
          rows={5}
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="例：任何人死亡後，記憶將被轉移至最親近的人，直到被遺忘為止。"
        />
      </Field>
      <FormFooter saving={saving} error={error} disabled={!content.trim()} onSubmit={handleSubmit} />
    </div>
  );
}

/* ── 子組件 ── */
function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="c-field">
      <label className="c-label">{label}{required && <span className="c-required"> *</span>}</label>
      {children}
    </div>
  );
}

function FormFooter({ saving, error, disabled, onSubmit }: {
  saving: boolean; error: string; disabled: boolean; onSubmit: () => void;
}) {
  return (
    <div className="c-footer">
      {error && <div className="c-error">{error}</div>}
      <button
        className="c-submit"
        onClick={onSubmit}
        disabled={saving || disabled}
      >
        {saving ? '提交中…' : '✦ 提交'}
      </button>
    </div>
  );
}
