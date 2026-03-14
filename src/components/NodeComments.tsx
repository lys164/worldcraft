import { useState, useEffect, useRef } from 'react';

interface Reply {
  id: string;
  author: string;
  text: string;
  created_at: number;
}

interface Comment {
  id: string;
  author: string;
  text: string;
  image_url?: string;
  reactions: Record<string, number>;
  replies: Reply[];
  created_at: number;
}

const EMOJIS = ['❤️', '😮', '🤔', '👻'];

const NICK_KEY = 'wc_nick';
function getNick() { return localStorage.getItem(NICK_KEY) || ''; }
function saveNick(n: string) { localStorage.setItem(NICK_KEY, n); }

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return '剛剛';
  if (s < 3600) return `${Math.floor(s / 60)} 分鐘前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小時前`;
  return `${Math.floor(s / 86400)} 天前`;
}

interface Props {
  worldId: string;
  nodeId: string;
}

export default function NodeComments({ worldId, nodeId }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [nick, setNick] = useState(getNick);
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const hotScore = (c: Comment) =>
    Object.values(c.reactions).reduce((s, n) => s + n, 0) + c.replies.length;

  const sortByHot = (list: Comment[]) =>
    list.slice().sort((a, b) => hotScore(b) - hotScore(a));

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/worlds/${worldId}/nodes/${nodeId}/comments`);
      if (res.ok) setComments(sortByHot(await res.json()));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [worldId, nodeId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      if (res.ok) { const d = await res.json(); setImageUrl(d.url); }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handlePost = async () => {
    if (!text.trim() || submitting) return;
    const n = nick.trim() || '匿名探索者';
    saveNick(n);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/worlds/${worldId}/nodes/${nodeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: n, text: text.trim(), image_url: imageUrl }),
      });
      if (res.ok) {
        setText(''); setImageUrl('');
        await load();
      }
    } finally { setSubmitting(false); }
  };

  const handleReply = async (commentId: string) => {
    if (!replyText.trim() || replySubmitting) return;
    const n = nick.trim() || '匿名探索者';
    saveNick(n);
    setReplySubmitting(true);
    try {
      const res = await fetch(`/api/worlds/${worldId}/nodes/${nodeId}/comments/${commentId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: n, text: replyText.trim() }),
      });
      if (res.ok) {
        setReplyText(''); setReplyTo(null);
        await load();
      }
    } finally { setReplySubmitting(false); }
  };

  const handleReact = async (commentId: string, emoji: string) => {
    const res = await fetch(`/api/worlds/${worldId}/nodes/${nodeId}/comments/${commentId}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emoji }),
    });
    if (res.ok) {
      const { reactions } = await res.json();
      setComments(cs => sortByHot(cs.map(c => c.id === commentId ? { ...c, reactions } : c)));
    }
  };

  return (
    <div className="nc">
      {/* 發帖框 */}
      <div className="nc-compose">
        <input
          className="nc-nick"
          placeholder="你的暱稱（選填）"
          value={nick}
          onChange={e => setNick(e.target.value)}
          onBlur={e => saveNick(e.target.value.trim())}
          maxLength={20}
        />
        <textarea
          className="nc-text"
          placeholder="分享你在這裡的所見所聞…"
          rows={3}
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={500}
        />
        {imageUrl && (
          <div className="nc-preview">
            <img src={imageUrl} alt="preview" />
            <button className="nc-preview__rm" onClick={() => setImageUrl('')}>✕</button>
          </div>
        )}
        <div className="nc-compose__actions">
          <button
            className="nc-icon-btn"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            title="上傳圖片"
          >
            {uploading ? '…' : '🖼'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
          <button
            className="nc-post-btn"
            onClick={handlePost}
            disabled={!text.trim() || submitting}
          >
            {submitting ? '發送中…' : '發帖'}
          </button>
        </div>
      </div>

      {/* 留言列表 */}
      <div className="nc-list">
        {loading && <div className="nc-empty">載入中…</div>}
        {!loading && comments.length === 0 && (
          <div className="nc-empty">還沒有留言，成為第一個探索者吧</div>
        )}
        {comments.map(c => (
          <div key={c.id} className="nc-item">
            <div className="nc-item__head">
              <span className="nc-author">{c.author}</span>
              <span className="nc-time">{timeAgo(c.created_at)}</span>
            </div>
            <p className="nc-item__text">{c.text}</p>
            {c.image_url && <img className="nc-item__img" src={c.image_url} alt="" />}

            {/* Emoji 反應 */}
            <div className="nc-reactions">
              {EMOJIS.map(e => (
                <button
                  key={e}
                  className={`nc-emoji-btn ${c.reactions[e] ? 'nc-emoji-btn--active' : ''}`}
                  onClick={() => handleReact(c.id, e)}
                >
                  {e}{c.reactions[e] ? <span className="nc-emoji-count">{c.reactions[e]}</span> : null}
                </button>
              ))}
              <button
                className="nc-reply-trigger"
                onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
              >
                {c.replies.length > 0 ? `${c.replies.length} 回覆` : '回覆'}
              </button>
            </div>

            {/* 回覆列表 */}
            {c.replies.length > 0 && (
              <div className="nc-replies">
                {c.replies.map(r => (
                  <div key={r.id} className="nc-reply">
                    <span className="nc-author nc-author--reply">{r.author}</span>
                    <span className="nc-reply__text">{r.text}</span>
                    <span className="nc-time nc-time--reply">{timeAgo(r.created_at)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* 回覆輸入框 */}
            {replyTo === c.id && (
              <div className="nc-reply-box">
                <input
                  className="nc-reply-input"
                  placeholder={`回覆 ${c.author}…`}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleReply(c.id); } }}
                  maxLength={200}
                  autoFocus
                />
                <button
                  className="nc-reply-send"
                  onClick={() => handleReply(c.id)}
                  disabled={!replyText.trim() || replySubmitting}
                >
                  {replySubmitting ? '…' : '送出'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
