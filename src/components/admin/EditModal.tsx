import { useState } from 'react';

type EntityType = 'node' | 'character' | 'story';

interface Props {
  type: EntityType;
  data: Record<string, unknown> | null;
  nodes?: Record<string, unknown>[];
  worldId: string;
  onSave: (type: EntityType, data: Record<string, unknown>, isNew: boolean) => Promise<void>;
  onClose: () => void;
}

const NODE_TYPES = ['location', 'time', 'event', 'object', 'character', 'abstract'];
const NODE_STATES = ['locked', 'discovered', 'completed'];

export default function EditModal({ type, data, nodes, onSave, onClose }: Props) {
  const isNew = !data;
  const [form, setForm] = useState<Record<string, unknown>>(data ? { ...data } : getDefaults(type));
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState(JSON.stringify(data || getDefaults(type), null, 2));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key: string, value: unknown) => setForm(f => ({ ...f, [key]: value }));
  const str = (key: string) => String(form[key] ?? '');
  const num = (key: string) => Number(form[key] ?? 0);
  const pos = form.map_position as { x: number; y: number } | undefined;

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      let finalData = jsonMode ? JSON.parse(jsonText) : form;
      // 保底：確保 id 不為空
      if (!finalData.id) {
        const prefix = type === 'node' ? 'node' : type === 'character' ? 'char' : 'story';
        finalData = { ...finalData, id: genId(prefix) };
      }
      await onSave(type, finalData, isNew);
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  };

  const title = isNew
    ? `新增${typeLabel(type)}`
    : `編輯${typeLabel(type)}: ${str('name') || str('story_title') || str('id')}`;

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={e => e.stopPropagation()}>
        <div className="admin-modal__header">
          <h3>{title}</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label className="admin-toggle">
              <input type="checkbox" checked={jsonMode} onChange={e => {
                setJsonMode(e.target.checked);
                if (e.target.checked) setJsonText(JSON.stringify(form, null, 2));
              }} />
              <span>JSON</span>
            </label>
            <button className="admin-modal__close" onClick={onClose}>&times;</button>
          </div>
        </div>

        <div className="admin-modal__body">
          {jsonMode ? (
            <textarea
              className="admin-form__textarea admin-form__textarea--code"
              rows={20}
              value={jsonText}
              onChange={e => setJsonText(e.target.value)}
              spellCheck={false}
            />
          ) : (
            <>
              {type === 'node' && (
                <NodeForm form={form} set={set} str={str} num={num} pos={pos} />
              )}
              {type === 'character' && (
                <CharacterForm form={form} set={set} str={str} nodes={nodes} />
              )}
              {type === 'story' && (
                <StoryForm form={form} set={set} str={str} nodes={nodes} />
              )}
            </>
          )}
          {error && <div className="admin-error">{error}</div>}
        </div>

        <div className="admin-modal__footer">
          <button className="admin-btn" onClick={onClose}>取消</button>
          <button className="admin-btn admin-btn--primary" onClick={handleSave} disabled={saving}>
            {saving ? '儲存中...' : '儲存'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NodeForm({ form, set, str, num, pos }: {
  form: Record<string, unknown>;
  set: (k: string, v: unknown) => void;
  str: (k: string) => string;
  num: (k: string) => number;
  pos: { x: number; y: number } | undefined;
}) {
  return (
    <div className="admin-form">
      <Row label="ID">
        <input className="admin-form__input" value={str('id')} onChange={e => set('id', e.target.value)} placeholder="node_xxx" />
      </Row>
      <Row label="名稱">
        <input className="admin-form__input" value={str('name')} onChange={e => set('name', e.target.value)} />
      </Row>
      <Row label="類型">
        <select className="admin-form__input" value={str('node_type')} onChange={e => set('node_type', e.target.value)}>
          {NODE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </Row>
      <Row label="描述">
        <textarea className="admin-form__textarea" rows={3} value={str('description')} onChange={e => set('description', e.target.value)} />
      </Row>
      <div className="admin-form__row">
        <Row label="X 座標">
          <input className="admin-form__input" type="number" value={pos?.x ?? num('x')} onChange={e => set('map_position', { x: +e.target.value, y: pos?.y ?? 0 })} />
        </Row>
        <Row label="Y 座標">
          <input className="admin-form__input" type="number" value={pos?.y ?? num('y')} onChange={e => set('map_position', { x: pos?.x ?? 0, y: +e.target.value })} />
        </Row>
      </div>
      <Row label="狀態">
        <select className="admin-form__input" value={str('state')} onChange={e => set('state', e.target.value)}>
          {NODE_STATES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </Row>
      <Row label="節點圖片 URL">
        <input className="admin-form__input" value={str('image_url')} onChange={e => set('image_url', e.target.value)} />
      </Row>
      <Row label="地圖圖標 URL">
        <input className="admin-form__input" value={str('icon_url')} onChange={e => set('icon_url', e.target.value)} />
      </Row>
      <Row label="事件 (JSON)">
        <textarea
          className="admin-form__textarea admin-form__textarea--code"
          rows={4}
          value={JSON.stringify(form.events ?? [], null, 2)}
          onChange={e => { try { set('events', JSON.parse(e.target.value)); } catch { /* ignore parse errors while typing */ } }}
          spellCheck={false}
        />
      </Row>
    </div>
  );
}

function CharacterForm({ form, set, str, nodes }: {
  form: Record<string, unknown>;
  set: (k: string, v: unknown) => void;
  str: (k: string) => string;
  nodes?: Record<string, unknown>[];
}) {
  return (
    <div className="admin-form">
      <Row label="ID">
        <input className="admin-form__input" value={str('id')} onChange={e => set('id', e.target.value)} placeholder="char_xxx" />
      </Row>
      <Row label="名稱">
        <input className="admin-form__input" value={str('name')} onChange={e => set('name', e.target.value)} />
      </Row>
      <Row label="身份">
        <input className="admin-form__input" value={str('role')} onChange={e => set('role', e.target.value)} />
      </Row>
      <Row label="描述">
        <textarea className="admin-form__textarea" rows={3} value={str('description')} onChange={e => set('description', e.target.value)} />
      </Row>
      <Row label="角色頭像 URL">
        <input className="admin-form__input" value={str('avatar_url')} onChange={e => set('avatar_url', e.target.value)} />
      </Row>
      <Row label="角色立繪 URL">
        <input className="admin-form__input" value={str('portrait_url')} onChange={e => set('portrait_url', e.target.value)} />
      </Row>
      <Row label="所在節點">
        <select className="admin-form__input" value={str('current_node_id')} onChange={e => set('current_node_id', e.target.value)}>
          <option value="">無</option>
          {(nodes ?? []).map(n => <option key={String(n.id)} value={String(n.id)}>{String(n.name)} ({String(n.id)})</option>)}
        </select>
      </Row>
      <Row label="可聊天">
        <label className="admin-toggle">
          <input type="checkbox" checked={!!form.chat_enabled} onChange={e => set('chat_enabled', e.target.checked)} />
          <span>{form.chat_enabled ? '是' : '否'}</span>
        </label>
      </Row>
    </div>
  );
}

function StoryForm({ form, set, str, nodes }: {
  form: Record<string, unknown>;
  set: (k: string, v: unknown) => void;
  str: (k: string) => string;
  nodes?: Record<string, unknown>[];
}) {
  const arrStr = (key: string) => Array.isArray(form[key]) ? (form[key] as string[]).join(', ') : str(key);
  const setArr = (key: string, v: string) => set(key, v.split(',').map(s => s.trim()).filter(Boolean));

  return (
    <div className="admin-form">
      <Row label="ID">
        <input className="admin-form__input" value={str('id')} onChange={e => set('id', e.target.value)} placeholder="story_xxx" />
      </Row>
      <Row label="標題">
        <input className="admin-form__input" value={str('story_title')} onChange={e => set('story_title', e.target.value)} />
      </Row>
      <Row label="所在節點">
        <select className="admin-form__input" value={str('current_node_id')} onChange={e => set('current_node_id', e.target.value)}>
          <option value="">無</option>
          {(nodes ?? []).map(n => <option key={String(n.id)} value={String(n.id)}>{String(n.name)} ({String(n.id)})</option>)}
        </select>
      </Row>
      <Row label="故事類型 (逗號分隔)">
        <input className="admin-form__input" value={arrStr('story_type')} onChange={e => setArr('story_type', e.target.value)} placeholder="科幻, 懸疑" />
      </Row>
      <Row label="場景標籤 (逗號分隔)">
        <input className="admin-form__input" value={arrStr('script_scene_tags')} onChange={e => setArr('script_scene_tags', e.target.value)} />
      </Row>
      <Row label="故事標籤 (逗號分隔)">
        <input className="admin-form__input" value={arrStr('story_tag')} onChange={e => setArr('story_tag', e.target.value)} />
      </Row>
      <Row label="玩法">
        <select className="admin-form__input" value={str('gameplay_type')} onChange={e => set('gameplay_type', e.target.value)}>
          <option value="主叙事">主叙事</option>
          <option value="主互动">主互动</option>
        </select>
      </Row>
      <Row label="特殊規則">
        <input className="admin-form__input" value={str('story_rules')} onChange={e => set('story_rules', e.target.value)} />
      </Row>
      <Row label="開場白">
        <textarea className="admin-form__textarea" rows={5} value={str('story_opening')} onChange={e => set('story_opening', e.target.value)} />
      </Row>
      <Row label="內容">
        <textarea className="admin-form__textarea" rows={4} value={str('story_content')} onChange={e => set('story_content', e.target.value)} />
      </Row>
      <Row label="角色 / NPC (JSON)">
        <textarea
          className="admin-form__textarea admin-form__textarea--code"
          rows={5}
          value={JSON.stringify({ roles: form.roles ?? [], npcs: form.npcs ?? [] }, null, 2)}
          onChange={e => { try { const p = JSON.parse(e.target.value); set('roles', p.roles ?? []); set('npcs', p.npcs ?? []); } catch { /* ignore */ } }}
          spellCheck={false}
        />
      </Row>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="admin-form__group">
      <label className="admin-form__label">{label}</label>
      {children}
    </div>
  );
}

function typeLabel(t: EntityType) {
  return { node: '節點', character: '角色', story: '劇情' }[t];
}

function genId(prefix: string) {
  return `${prefix}_${Date.now()}`;
}

function getDefaults(t: EntityType): Record<string, unknown> {
  if (t === 'node') return { id: genId('node'), name: '', node_type: 'location', description: '', image_url: '', icon_url: '', map_position: { x: 500, y: 350 }, state: 'discovered', triggers: [], events: [] };
  if (t === 'character') return { id: genId('char'), name: '', role: '', description: '', avatar_url: '', portrait_url: '', current_node_id: '', chat_enabled: true };
  return { id: genId('story'), story_title: '', current_node_id: '', story_type: [], script_scene_tags: [], story_tag: [], gameplay_type: '主叙事', story_rules: '', story_opening: '', story_content: '', roles: [], npcs: [] };
}
