import { useState, useRef } from 'react';

interface Props {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export default function AudioInput({ value, onChange, label }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '上傳失敗' }));
        throw new Error(err.error);
      }
      const data = await res.json();
      onChange(data.url);
    } catch (err) {
      setError(String(err instanceof Error ? err.message : '上傳失敗'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const filename = value ? value.split('/').pop() : '';

  return (
    <div className="admin-form__group">
      {label && <label className="admin-form__label">{label}</label>}
      <div className="admin-audio-input">
        <div className="admin-audio-input__body">
          <div className="admin-audio-input__icon">🎵</div>
          <div className="admin-audio-input__info">
            {value ? (
              <>
                <span className="admin-audio-input__name">{filename}</span>
                {value && <audio controls src={value} className="admin-audio-input__player" />}
              </>
            ) : (
              <span className="admin-audio-input__placeholder">未配置背景音樂</span>
            )}
          </div>
          <div className="admin-audio-input__actions">
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? '上傳中...' : value ? '更換' : '上傳'}
            </button>
            {value && (
              <button type="button" className="admin-btn admin-btn--ghost admin-btn--danger-text" onClick={() => onChange('')}>
                移除
              </button>
            )}
          </div>
        </div>
        <div className="admin-audio-input__url-row">
          <input
            className="admin-form__input"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder="或貼上音頻 URL（mp3 / ogg / m4a）"
          />
        </div>
        <input ref={fileRef} type="file" accept="audio/*" onChange={handleUpload} style={{ display: 'none' }} />
        {error && <div className="admin-error">{error}</div>}
      </div>
    </div>
  );
}
