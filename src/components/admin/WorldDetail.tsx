import { useState } from 'react';
import { api } from '../../api/client';
import EditModal from './EditModal';
import ImageInput from './ImageInput';
import AudioInput from './AudioInput';

type EntityType = 'node' | 'character' | 'story';

interface Props {
  worldId: string;
  data: { world: Record<string, unknown>; nodes: Record<string, unknown>[]; characters: Record<string, unknown>[]; stories: Record<string, unknown>[] };
  onRefresh: () => void;
  onDelete: () => void;
}

const TABS = [
  { key: 'info', label: '基本信息' },
  { key: 'assets', label: '素材' },
  { key: 'nodes', label: '節點' },
  { key: 'characters', label: '角色' },
  { key: 'stories', label: '劇情' },
  { key: 'json', label: 'JSON' },
] as const;

export default function WorldDetail({ worldId, data, onRefresh, onDelete }: Props) {
  const [tab, setTab] = useState('info');
  const [editType, setEditType] = useState<EntityType | null>(null);
  const [editData, setEditData] = useState<Record<string, unknown> | null>(null);
  const [toast, setToast] = useState('');

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  const handleEdit = (type: EntityType, item: Record<string, unknown> | null) => {
    setEditType(type);
    setEditData(item);
  };

  const handleSave = async (type: EntityType, item: Record<string, unknown>, isNew: boolean) => {
    if (type === 'node') {
      if (isNew) await api.addNode(worldId, item);
      else await api.updateNode(worldId, String(item.id), item);
    } else if (type === 'character') {
      if (isNew) await api.addCharacter(worldId, item);
      else await api.updateCharacter(worldId, String(item.id), item);
    } else {
      if (isNew) await api.addStory(worldId, item);
      else await api.updateStory(worldId, String(item.id), item);
    }
    flash('已儲存');
    onRefresh();
  };

  const handleDeleteEntity = async (type: EntityType, id: string) => {
    if (!confirm(`確定要刪除嗎？`)) return;
    if (type === 'node') await api.deleteNode(worldId, id);
    else if (type === 'character') await api.deleteCharacter(worldId, id);
    else await api.deleteStory(worldId, id);
    flash('已刪除');
    onRefresh();
  };

  return (
    <div className="admin-detail">
      {toast && <div className="admin-toast">{toast}</div>}

      <div className="admin-detail__header">
        <h2>{String(data.world.world_name || '未命名世界')}</h2>
        <div className="admin-tabs">
          {TABS.map(t => (
            <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-detail__body">
        {tab === 'info' && <InfoTab worldId={worldId} world={data.world} onRefresh={onRefresh} onDelete={onDelete} flash={flash} />}
        {tab === 'assets' && <AssetsTab worldId={worldId} data={data} onRefresh={onRefresh} flash={flash} />}
        {tab === 'nodes' && <EntityTable type="node" items={data.nodes} onEdit={item => handleEdit('node', item)} onAdd={() => handleEdit('node', null)} onDelete={id => handleDeleteEntity('node', id)} />}
        {tab === 'characters' && <EntityTable type="character" items={data.characters} onEdit={item => handleEdit('character', item)} onAdd={() => handleEdit('character', null)} onDelete={id => handleDeleteEntity('character', id)} />}
        {tab === 'stories' && <EntityTable type="story" items={data.stories} onEdit={item => handleEdit('story', item)} onAdd={() => handleEdit('story', null)} onDelete={id => handleDeleteEntity('story', id)} />}
        {tab === 'json' && <JsonTab worldId={worldId} data={data} onRefresh={onRefresh} flash={flash} />}
      </div>

      {editType && (
        <EditModal
          type={editType}
          data={editData}
          nodes={data.nodes}
          worldId={worldId}
          onSave={handleSave}
          onClose={() => { setEditType(null); setEditData(null); }}
        />
      )}
    </div>
  );
}

/* ---- Info Tab ---- */
function InfoTab({ worldId, world, onRefresh, onDelete, flash }: {
  worldId: string; world: Record<string, unknown>; onRefresh: () => void; onDelete: () => void; flash: (m: string) => void;
}) {
  const [form, setForm] = useState({ ...world });
  const [saving, setSaving] = useState(false);
  const s = (k: string) => String(form[k] ?? '');
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  const rules = Array.isArray(form.core_rules) ? form.core_rules as string[] : [];

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateWorldInfo(worldId, form);
      flash('已儲存');
      onRefresh();
    } finally { setSaving(false); }
  };

  return (
    <div className="admin-form">
      <div className="admin-form__group">
        <label className="admin-form__label">世界名稱</label>
        <input className="admin-form__input" value={s('world_name')} onChange={e => set('world_name', e.target.value)} />
      </div>
      <div className="admin-form__group">
        <label className="admin-form__label">一句話介紹</label>
        <input className="admin-form__input" value={s('tagline')} onChange={e => set('tagline', e.target.value)} />
      </div>
      <div className="admin-form__row">
        <div className="admin-form__group">
          <label className="admin-form__label">類型</label>
          <input className="admin-form__input" value={s('genre')} onChange={e => set('genre', e.target.value)} />
        </div>
        <div className="admin-form__group">
          <label className="admin-form__label">氛圍</label>
          <input className="admin-form__input" value={s('tone')} onChange={e => set('tone', e.target.value)} />
        </div>
      </div>
      <div className="admin-form__group">
        <label className="admin-form__label">背景設定</label>
        <textarea className="admin-form__textarea" rows={4} value={s('premise')} onChange={e => set('premise', e.target.value)} />
      </div>
      <div className="admin-form__group">
        <label className="admin-form__label">世界規則</label>
        {rules.map((r, i) => (
          <div key={i} className="admin-form__list-item">
            <input className="admin-form__input" value={r} onChange={e => { const a = [...rules]; a[i] = e.target.value; set('core_rules', a); }} />
            <button className="admin-btn admin-btn--ghost" onClick={() => set('core_rules', rules.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button className="admin-btn admin-btn--ghost" onClick={() => set('core_rules', [...rules, ''])}>+ 新增規則</button>
      </div>
      <div className="admin-form__actions">
        <button className="admin-btn admin-btn--primary" onClick={handleSave} disabled={saving}>{saving ? '儲存中...' : '儲存'}</button>
        <button className="admin-btn admin-btn--danger" onClick={() => { if (confirm('確定要刪除此世界？所有數據將永久丟失。')) onDelete(); }}>刪除世界</button>
      </div>
    </div>
  );
}

function AssetsTab({ worldId, data, onRefresh, flash }: {
  worldId: string;
  data: { world: Record<string, unknown>; nodes: Record<string, unknown>[]; characters: Record<string, unknown>[]; stories: Record<string, unknown>[] };
  onRefresh: () => void;
  flash: (m: string) => void;
}) {
  const [worldForm, setWorldForm] = useState({ ...data.world });
  const [nodesForm, setNodesForm] = useState(data.nodes.map(item => ({ ...item })));
  const [charactersForm, setCharactersForm] = useState(data.characters.map(item => ({ ...item })));
  const [saving, setSaving] = useState(false);

  const setWorld = (key: string, value: unknown) => setWorldForm(prev => ({ ...prev, [key]: value }));
  const setNode = (id: string, key: string, value: unknown) => {
    setNodesForm(prev => prev.map(item => String(item.id) === id ? { ...item, [key]: value } : item));
  };
  const setCharacter = (id: string, key: string, value: unknown) => {
    setCharactersForm(prev => prev.map(item => String(item.id) === id ? { ...item, [key]: value } : item));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateWorldInfo(worldId, worldForm);
      await Promise.all([
        ...nodesForm.map(item => api.updateNode(worldId, String(item.id), item)),
        ...charactersForm.map(item => api.updateCharacter(worldId, String(item.id), item)),
      ]);
      flash('素材已儲存');
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-assets">
      <div className="admin-hint">
        所有圖片素材都集中在這裡管理。地圖背景建議使用 16:9 圖片，遊玩頁會按固定畫布比例鋪滿整張地圖。
      </div>

      <section className="admin-assets__section">
        <div className="admin-assets__section-head">
          <h3>世界素材</h3>
        </div>
        <div className="admin-assets__world-grid">
          <div className="admin-assets__card">
            <div className="admin-assets__meta">
              <strong>封面圖</strong>
              <span>首頁世界卡片與入口展示</span>
            </div>
            <ImageInput label="封面圖片" value={String(worldForm.cover_image_url ?? '')} onChange={v => setWorld('cover_image_url', v)} />
          </div>
          <div className="admin-assets__card">
            <div className="admin-assets__meta">
              <strong>地圖背景</strong>
              <span>遊玩頁主畫布背景，建議 16:9</span>
            </div>
            <ImageInput label="地圖背景" value={String(worldForm.map_background_url ?? '')} onChange={v => setWorld('map_background_url', v)} />
          </div>
        </div>
      </section>

      <section className="admin-assets__section">
        <div className="admin-assets__section-head">
          <h3>背景音樂</h3>
          <span>進入世界後自動循環播放</span>
        </div>
        <div className="admin-assets__music-area">
          <AudioInput
            label="背景音樂"
            value={String(worldForm.background_music_url ?? '')}
            onChange={v => setWorld('background_music_url', v)}
          />
        </div>
      </section>

      <section className="admin-assets__section">
        <div className="admin-assets__section-head">
          <h3>節點素材</h3>
          <span>{nodesForm.length} 個節點</span>
        </div>
        <div className="admin-assets__list">
          {nodesForm.map(item => (
            <div key={String(item.id)} className="admin-assets__item">
              <div className="admin-assets__meta">
                <strong>{String(item.name || item.id)}</strong>
                <span>{String(item.id)}</span>
              </div>
              <div className="admin-assets__inputs">
                <ImageInput label="節點圖片" value={String(item.image_url ?? '')} onChange={v => setNode(String(item.id), 'image_url', v)} />
                <ImageInput label="地圖圖標" value={String(item.icon_url ?? '')} onChange={v => setNode(String(item.id), 'icon_url', v)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-assets__section">
        <div className="admin-assets__section-head">
          <h3>角色素材</h3>
          <span>{charactersForm.length} 個角色</span>
        </div>
        <div className="admin-assets__list">
          {charactersForm.map(item => (
            <div key={String(item.id)} className="admin-assets__item">
              <div className="admin-assets__meta">
                <strong>{String(item.name || item.id)}</strong>
                <span>{String(item.id)}</span>
              </div>
              <div className="admin-assets__inputs">
                <ImageInput label="角色頭像" value={String(item.avatar_url ?? '')} onChange={v => setCharacter(String(item.id), 'avatar_url', v)} />
                <ImageInput label="角色立繪" value={String(item.portrait_url ?? '')} onChange={v => setCharacter(String(item.id), 'portrait_url', v)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-form__actions">
        <button className="admin-btn admin-btn--primary" onClick={handleSave} disabled={saving}>
          {saving ? '儲存中...' : '儲存全部素材'}
        </button>
      </div>
    </div>
  );
}

/* ---- Entity Table ---- */
function EntityTable({ type, items, onEdit, onAdd, onDelete }: {
  type: EntityType; items: Record<string, unknown>[]; onEdit: (item: Record<string, unknown>) => void; onAdd: () => void; onDelete: (id: string) => void;
}) {
  const columns = getColumns(type);
  return (
    <div>
      <div className="admin-table-header">
        <span>{items.length} 個{typeLabel(type)}</span>
        <button className="admin-btn admin-btn--primary" onClick={onAdd}>+ 新增</button>
      </div>
      {items.length === 0 ? (
        <div className="admin-empty">暫無數據，點擊「新增」開始建立</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              {columns.map(c => <th key={c.key}>{c.label}</th>)}
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={String(item.id)}>
                {columns.map(c => <td key={c.key}>{c.render ? c.render(item) : String(item[c.key] ?? '')}</td>)}
                <td className="admin-table__actions">
                  <button className="admin-btn admin-btn--ghost" onClick={() => onEdit(item)}>編輯</button>
                  <button className="admin-btn admin-btn--ghost admin-btn--danger-text" onClick={() => onDelete(String(item.id))}>刪除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ---- JSON Tab ---- */
function JsonTab({ worldId, data, onRefresh, flash }: {
  worldId: string; data: Record<string, unknown>; onRefresh: () => void; flash: (m: string) => void;
}) {
  const [json, setJson] = useState(JSON.stringify(data, null, 2));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const parsed = JSON.parse(json);
      await api.updateWorld(worldId, parsed);
      flash('已儲存');
      onRefresh();
    } catch (e) {
      setError(e instanceof SyntaxError ? 'JSON 格式錯誤' : String(e));
    } finally { setSaving(false); }
  };

  const handleDownload = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${worldId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-json-tab">
      {error && <div className="admin-error">{error}</div>}
      <textarea
        className="admin-form__textarea admin-form__textarea--code admin-form__textarea--full"
        value={json}
        onChange={e => setJson(e.target.value)}
        spellCheck={false}
      />
      <div className="admin-form__actions">
        <button className="admin-btn admin-btn--primary" onClick={handleSave} disabled={saving}>{saving ? '儲存中...' : '儲存 JSON'}</button>
        <button className="admin-btn" onClick={handleDownload}>下載 JSON</button>
      </div>
    </div>
  );
}

/* ---- Helpers ---- */
function typeLabel(t: EntityType) {
  return { node: '節點', character: '角色', story: '劇情' }[t];
}

interface ColDef {
  key: string;
  label: string;
  render?: (item: Record<string, unknown>) => string;
}

function getColumns(type: EntityType): ColDef[] {
  if (type === 'node') return [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名稱' },
    { key: 'node_type', label: '類型' },
    { key: 'state', label: '狀態' },
    { key: 'map_position', label: '位置', render: (n) => { const p = n.map_position as { x: number; y: number } | undefined; return p ? `${p.x}, ${p.y}` : ''; } },
    { key: 'events', label: '事件', render: (n) => `${(Array.isArray(n.events) ? n.events : []).length}` },
  ];
  if (type === 'character') return [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名稱' },
    { key: 'role', label: '身份' },
    { key: 'current_node_id', label: '所在節點' },
  ];
  return [
    { key: 'id', label: 'ID' },
    { key: 'story_title', label: '標題' },
    { key: 'gameplay_type', label: '玩法' },
    { key: 'current_node_id', label: '所在節點' },
    { key: 'story_type', label: '類型', render: (s) => Array.isArray(s.story_type) ? (s.story_type as string[]).join(', ') : '' },
  ];
}
