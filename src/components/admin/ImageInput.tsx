import { useState, useRef } from 'react';

interface Props {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export default function ImageInput({ value, onChange, label }: Props) {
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

  const handleRemove = () => {
    onChange('');
  };

  return (
    <div className="admin-form__group">
      {label && <label className="admin-form__label">{label}</label>}
      <div className="admin-image-input">
        {value ? (
          <div className="admin-image-input__preview">
            <img src={value} alt="" onError={e => (e.currentTarget.style.display = 'none')} />
            <div className="admin-image-input__actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={() => fileRef.current?.click()}>
                {uploading ? '上傳中...' : '更換'}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost admin-btn--danger-text" onClick={handleRemove}>移除</button>
            </div>
          </div>
        ) : (
          <div className="admin-image-input__empty" onClick={() => fileRef.current?.click()}>
            <div className="admin-image-input__icon">
              {uploading ? '⏳' : '🖼'}
            </div>
            <span>{uploading ? '上傳中...' : '點擊上傳圖片'}</span>
            <span className="admin-image-input__hint">JPG / PNG / GIF / WebP / SVG，最大 10MB</span>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
        <div className="admin-image-input__url-row">
          <input
            className="admin-form__input"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder="或直接貼上圖片 URL"
          />
        </div>
        {error && <div className="admin-error">{error}</div>}
      </div>
    </div>
  );
}
