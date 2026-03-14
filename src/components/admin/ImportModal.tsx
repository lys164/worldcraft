import { useState } from 'react';

interface Props {
  onClose: () => void;
  onImport: (data: unknown) => Promise<void>;
}

export default function ImportModal({ onClose, onImport }: Props) {
  const [json, setJson] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    setError('');
    try {
      const parsed = JSON.parse(json);
      if (!parsed.world?.world_name) {
        setError('JSON 必須包含 world.world_name 欄位');
        return;
      }
      setLoading(true);
      await onImport(parsed);
      onClose();
    } catch (e) {
      setError(e instanceof SyntaxError ? 'JSON 格式錯誤，請檢查語法' : String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setJson(reader.result as string);
    reader.readAsText(file);
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal admin-modal--wide" onClick={e => e.stopPropagation()}>
        <div className="admin-modal__header">
          <h3>匯入世界 JSON</h3>
          <button className="admin-modal__close" onClick={onClose}>&times;</button>
        </div>
        <div className="admin-modal__body">
          <p className="admin-hint">
            貼上完整的世界 JSON 數據，或上傳 .json 文件。格式需包含 world、nodes、characters、stories 欄位。
          </p>
          <div className="admin-form__group">
            <label className="admin-form__label">上傳文件</label>
            <input type="file" accept=".json" onChange={handleFile} className="admin-form__file" />
          </div>
          <div className="admin-form__group">
            <label className="admin-form__label">或直接貼上 JSON</label>
            <textarea
              className="admin-form__textarea admin-form__textarea--code"
              rows={18}
              value={json}
              onChange={e => setJson(e.target.value)}
              placeholder='{"world": {"world_name": "...", ...}, "nodes": [...], ...}'
              spellCheck={false}
            />
          </div>
          {error && <div className="admin-error">{error}</div>}
        </div>
        <div className="admin-modal__footer">
          <button className="admin-btn" onClick={onClose}>取消</button>
          <button className="admin-btn admin-btn--primary" onClick={handleImport} disabled={!json.trim() || loading}>
            {loading ? '匯入中...' : '匯入'}
          </button>
        </div>
      </div>
    </div>
  );
}
