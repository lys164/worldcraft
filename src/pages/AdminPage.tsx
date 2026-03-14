import { useState, useEffect, useCallback } from 'react';
import { api, type WorldSummary, type WorldFileData } from '../api/client';
import WorldDetail from '../components/admin/WorldDetail';
import ImportModal from '../components/admin/ImportModal';

export default function AdminPage() {
  const [worlds, setWorlds] = useState<WorldSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [worldData, setWorldData] = useState<WorldFileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showImport, setShowImport] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const flash = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadWorlds = useCallback(async () => {
    try {
      const list = await api.listWorlds();
      setWorlds(list);
    } catch (e) {
      flash(`無法連接伺服器: ${e}`, 'err');
      setWorlds([]);
    } finally {
      setLoading(false);
    }
  }, [flash]);

  const loadWorldData = useCallback(async (id: string) => {
    try {
      const data = await api.getWorld(id);
      setWorldData(data);
    } catch {
      setWorldData(null);
    }
  }, []);

  useEffect(() => { loadWorlds(); }, [loadWorlds]);

  useEffect(() => {
    if (selectedId) loadWorldData(selectedId);
    else setWorldData(null);
  }, [selectedId, loadWorldData]);

  const handleCreate = async () => {
    const name = prompt('世界名稱：');
    if (!name) return;
    try {
      const result = await api.createWorld({
        world: { world_name: name, tagline: '', premise: '', genre: '', tone: '', cover_image_url: '', map_background_url: '', core_rules: [] },
        nodes: [], characters: [], stories: [],
      }) as { id: string };
      flash('世界已建立');
      await loadWorlds();
      setSelectedId(result.id);
    } catch (e) {
      flash(`建立失敗: ${e}`, 'err');
    }
  };

  const handleImport = async (data: unknown) => {
    try {
      const result = await api.createWorld(data) as { id: string };
      flash('匯入成功');
      await loadWorlds();
      setSelectedId(result.id);
    } catch (e) {
      flash(`匯入失敗: ${e}`, 'err');
    }
  };

  const handleDelete = async (id?: string) => {
    const target = id || selectedId;
    if (!target) return;
    const world = worlds.find(w => w.id === target);
    if (!confirm(`確定要刪除「${world?.world_name || target}」？所有數據將永久丟失。`)) return;
    try {
      await api.deleteWorld(target);
      if (selectedId === target) {
        setSelectedId(null);
        setWorldData(null);
      }
      flash('世界已刪除');
      await loadWorlds();
    } catch (e) {
      flash(`刪除失敗: ${e}`, 'err');
    }
  };

  const handleRefresh = () => {
    if (selectedId) loadWorldData(selectedId);
    loadWorlds();
  };

  return (
    <div className="admin">
      {toast && (
        <div className={`admin-toast ${toast.type === 'err' ? 'admin-toast--err' : ''}`}>
          {toast.msg}
        </div>
      )}

      <div className="admin-sidebar">
        <div className="admin-sidebar__header">
          <h1>管理後台</h1>
          <a href="/" target="_blank" className="admin-sidebar__link">前台 &rarr;</a>
        </div>

        <div className="admin-sidebar__list">
          {loading ? (
            <div className="admin-sidebar__loading">載入中...</div>
          ) : worlds.length === 0 ? (
            <div className="admin-sidebar__loading">暫無世界</div>
          ) : (
            worlds.map(w => (
              <div
                key={w.id}
                className={`admin-world-item ${selectedId === w.id ? 'admin-world-item--active' : ''}`}
                onClick={() => setSelectedId(w.id)}
              >
                <div className="admin-world-item__top">
                  <div className="admin-world-item__name">{w.world_name || '未命名'}</div>
                  <button
                    className="admin-world-item__del"
                    title="刪除"
                    onClick={e => { e.stopPropagation(); handleDelete(w.id); }}
                  >✕</button>
                </div>
                <div className="admin-world-item__meta">
                  {w.genre}{w.genre && ' · '}{w.node_count}節點 · {w.character_count}角色 · {w.story_count}劇情
                </div>
              </div>
            ))
          )}
        </div>

        <div className="admin-sidebar__actions">
          <button className="admin-btn admin-btn--primary admin-btn--full" onClick={handleCreate}>+ 新增世界</button>
          <button className="admin-btn admin-btn--full" onClick={() => setShowImport(true)}>匯入 JSON</button>
        </div>
      </div>

      <div className="admin-content">
        {worldData && selectedId ? (
          <WorldDetail
            worldId={selectedId}
            data={worldData}
            onRefresh={handleRefresh}
            onDelete={() => handleDelete()}
          />
        ) : (
          <div className="admin-empty-state">
            <div className="admin-empty-state__icon">&#x1F30D;</div>
            <h2>選擇一個世界開始編輯</h2>
            <p>從左側列表選擇，或新增 / 匯入世界</p>
          </div>
        )}
      </div>

      {showImport && (
        <ImportModal onClose={() => setShowImport(false)} onImport={handleImport} />
      )}
    </div>
  );
}
