import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const DATA_DIR = join(__dirname, 'data', 'worlds');
const UPLOAD_DIR = join(__dirname, 'data', 'uploads');
const COMMENTS_DIR = join(__dirname, 'data', 'comments');
const ACTIVITY_DIR = join(__dirname, 'data', 'activity');
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });
if (!existsSync(COMMENTS_DIR)) mkdirSync(COMMENTS_DIR, { recursive: true });
if (!existsSync(ACTIVITY_DIR)) mkdirSync(ACTIVITY_DIR, { recursive: true });

// ---- Activity Log ----

interface ActivityEntry {
  id: string;
  type: 'node_added' | 'character_added' | 'story_added' | 'rule_added' | 'world_event';
  actor: string;
  label: string;
  detail: string;
  ts: number;
}

function readActivity(worldId: string): ActivityEntry[] {
  const fp = join(ACTIVITY_DIR, `${worldId}.json`);
  if (!existsSync(fp)) return [];
  try { return JSON.parse(readFileSync(fp, 'utf-8')); } catch { return []; }
}

function logActivity(worldId: string, entry: Omit<ActivityEntry, 'id' | 'ts'>) {
  const activities = readActivity(worldId);
  const newEntry: ActivityEntry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    ts: Date.now(),
    ...entry,
  };
  activities.unshift(newEntry);
  // keep latest 200
  writeFileSync(join(ACTIVITY_DIR, `${worldId}.json`), JSON.stringify(activities.slice(0, 200), null, 2), 'utf-8');
}

// ---- Comments helpers ----

interface Comment {
  id: string;
  author: string;
  text: string;
  image_url?: string;
  reactions: Record<string, number>;
  replies: Reply[];
  created_at: number;
}

interface Reply {
  id: string;
  author: string;
  text: string;
  image_url?: string;
  created_at: number;
}

function readComments(worldId: string, nodeId: string): Comment[] {
  const fp = join(COMMENTS_DIR, `${worldId}__${nodeId}.json`);
  if (!existsSync(fp)) return [];
  try { return JSON.parse(readFileSync(fp, 'utf-8')); } catch { return []; }
}

function writeComments(worldId: string, nodeId: string, data: Comment[]) {
  writeFileSync(join(COMMENTS_DIR, `${worldId}__${nodeId}.json`), JSON.stringify(data, null, 2), 'utf-8');
}

app.use('/uploads', express.static(UPLOAD_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});
const ALLOWED_IMAGE = /^image\/(jpeg|png|gif|webp|svg\+xml)$/;
const ALLOWED_AUDIO = /^audio\/(mpeg|ogg|wav|mp4|aac|flac|x-m4a|x-aiff|aiff|vnd\.wave|midi|x-midi)$|^video\/mp4$/;

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE.test(file.mimetype) || ALLOWED_AUDIO.test(file.mimetype)) cb(null, true);
    else cb(new Error(`不支援的文件格式：${file.mimetype}`));
  },
});

// ---- Upload ----

app.post('/api/upload', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: '未收到文件' });
    const url = `/uploads/${req.file.filename}`;
    res.json({ url, filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype });
  });
});

app.post('/api/upload/batch', (req, res, next) => {
  upload.array('files', 20)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const files = req.files as Express.Multer.File[];
    if (!files?.length) return res.status(400).json({ error: '未收到文件' });
    const results = files.map(f => ({ url: `/uploads/${f.filename}`, filename: f.filename, size: f.size, originalName: f.originalname }));
    res.json(results);
  });
});

app.delete('/api/upload/:filename', (req, res) => {
  const fp = join(UPLOAD_DIR, req.params.filename);
  if (existsSync(fp)) unlinkSync(fp);
  res.json({ message: 'File deleted' });
});

function readWorld(id: string) {
  const fp = join(DATA_DIR, `${id}.json`);
  if (!existsSync(fp)) return null;
  return JSON.parse(readFileSync(fp, 'utf-8'));
}

function writeWorld(id: string, data: Record<string, unknown>) {
  writeFileSync(join(DATA_DIR, `${id}.json`), JSON.stringify(data, null, 2), 'utf-8');
}

// ---- Worlds ----

app.get('/api/worlds', (_req, res) => {
  const files = readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
  const worlds = files.map(f => {
    const d = JSON.parse(readFileSync(join(DATA_DIR, f), 'utf-8'));
    const w = d.world || {};
    return {
      id: w.id || f.replace('.json', ''),
      world_name: w.world_name || '',
      tagline: w.tagline || '',
      genre: w.genre || '',
      tone: w.tone || '',
      premise: w.premise || '',
      cover_image_url: w.cover_image_url || '',
      map_background_url: w.map_background_url || '',
      core_rules: w.core_rules || [],
      node_count: (d.nodes || []).length,
      character_count: (d.characters || []).length,
      story_count: (d.stories || []).length,
    };
  });
  res.json(worlds);
});

app.get('/api/worlds/:id', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'World not found' });
  res.json(data);
});

app.post('/api/worlds', (req, res) => {
  const payload = req.body;
  const worldId = payload.world?.id || `world_${Date.now()}`;
  if (payload.world) payload.world.id = worldId;
  else payload.world = { id: worldId };
  if (!payload.nodes) payload.nodes = [];
  if (!payload.characters) payload.characters = [];
  if (!payload.stories) payload.stories = [];
  writeWorld(worldId, payload);
  res.json({ id: worldId, message: 'World created' });
});

app.put('/api/worlds/:id', (req, res) => {
  const data = req.body;
  if (data.world) data.world.id = req.params.id;
  writeWorld(req.params.id, data);
  res.json({ message: 'World updated' });
});

app.delete('/api/worlds/:id', (req, res) => {
  const fp = join(DATA_DIR, `${req.params.id}.json`);
  if (existsSync(fp)) unlinkSync(fp);
  res.json({ message: 'World deleted' });
});

app.patch('/api/worlds/:id/world', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  data.world = { ...data.world, ...req.body, id: req.params.id };
  writeWorld(req.params.id, data);
  res.json({ message: 'World info updated' });
});

// ---- Nodes ----

app.post('/api/worlds/:id/nodes', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  if (!data.nodes) data.nodes = [];
  const node = { ...req.body, id: req.body.id || `node_${Date.now()}` };
  data.nodes.push(node);
  writeWorld(req.params.id, data);
  logActivity(req.params.id, { type: 'node_added', actor: req.body.contributed_by || '匿名探索者', label: node.name, detail: node.node_type || 'location' });
  res.json({ message: 'Node added', node });
});

app.patch('/api/worlds/:id/nodes/:nid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  const idx = (data.nodes || []).findIndex((n: { id: string }) => n.id === req.params.nid);
  if (idx === -1) return res.status(404).json({ error: 'Node not found' });
  data.nodes[idx] = { ...data.nodes[idx], ...req.body, id: req.params.nid };
  writeWorld(req.params.id, data);
  res.json({ message: 'Node updated' });
});

app.delete('/api/worlds/:id/nodes/:nid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  data.nodes = (data.nodes || []).filter((n: { id: string }) => n.id !== req.params.nid);
  writeWorld(req.params.id, data);
  res.json({ message: 'Node deleted' });
});

// ---- Characters ----

app.post('/api/worlds/:id/characters', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  if (!data.characters) data.characters = [];
  const ch = { ...req.body, id: req.body.id || `char_${Date.now()}` };
  data.characters.push(ch);
  writeWorld(req.params.id, data);
  logActivity(req.params.id, { type: 'character_added', actor: req.body.contributed_by || '匿名探索者', label: ch.name, detail: ch.role || '' });
  res.json({ message: 'Character added', character: ch });
});

app.patch('/api/worlds/:id/characters/:cid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  const idx = (data.characters || []).findIndex((c: { id: string }) => c.id === req.params.cid);
  if (idx === -1) return res.status(404).json({ error: 'Character not found' });
  data.characters[idx] = { ...data.characters[idx], ...req.body, id: req.params.cid };
  writeWorld(req.params.id, data);
  res.json({ message: 'Character updated' });
});

app.delete('/api/worlds/:id/characters/:cid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  data.characters = (data.characters || []).filter((c: { id: string }) => c.id !== req.params.cid);
  writeWorld(req.params.id, data);
  res.json({ message: 'Character deleted' });
});

// ---- Stories ----

app.post('/api/worlds/:id/stories', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  if (!data.stories) data.stories = [];
  const st = { ...req.body, id: req.body.id || `story_${Date.now()}` };
  data.stories.push(st);
  writeWorld(req.params.id, data);
  logActivity(req.params.id, { type: 'story_added', actor: req.body.contributed_by || '匿名探索者', label: st.story_title, detail: (st.story_type || []).join(', ') });
  res.json({ message: 'Story added', story: st });
});

app.patch('/api/worlds/:id/stories/:sid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  const idx = (data.stories || []).findIndex((s: { id: string }) => s.id === req.params.sid);
  if (idx === -1) return res.status(404).json({ error: 'Story not found' });
  data.stories[idx] = { ...data.stories[idx], ...req.body, id: req.params.sid };
  writeWorld(req.params.id, data);
  res.json({ message: 'Story updated' });
});

app.delete('/api/worlds/:id/stories/:sid', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  data.stories = (data.stories || []).filter((s: { id: string }) => s.id !== req.params.sid);
  writeWorld(req.params.id, data);
  res.json({ message: 'Story deleted' });
});

// ---- Rules ----

app.post('/api/worlds/:id/rules', (req, res) => {
  const data = readWorld(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  if (!data.world) data.world = {};
  if (!data.world.core_rules) data.world.core_rules = [];
  const rule = req.body.content?.trim();
  if (!rule) return res.status(400).json({ error: '規則內容不能為空' });
  data.world.core_rules.push(rule);
  writeWorld(req.params.id, data);
  logActivity(req.params.id, { type: 'rule_added', actor: req.body.contributed_by || '匿名探索者', label: rule.slice(0, 30) + (rule.length > 30 ? '…' : ''), detail: '世界規則' });
  res.json({ message: 'Rule added', rule });
});

// ---- Comments ----

app.get('/api/worlds/:wid/nodes/:nid/comments', (req, res) => {
  res.json(readComments(req.params.wid, req.params.nid));
});

app.post('/api/worlds/:wid/nodes/:nid/comments', (req, res) => {
  const { author, text, image_url } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: '內容不能為空' });
  const comments = readComments(req.params.wid, req.params.nid);
  const comment: Comment = {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    author: author?.trim() || '匿名探索者',
    text: text.trim(),
    image_url: image_url || '',
    reactions: {},
    replies: [],
    created_at: Date.now(),
  };
  comments.unshift(comment);
  writeComments(req.params.wid, req.params.nid, comments);
  res.json({ comment });
});

app.post('/api/worlds/:wid/nodes/:nid/comments/:cid/replies', (req, res) => {
  const { author, text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: '內容不能為空' });
  const comments = readComments(req.params.wid, req.params.nid);
  const comment = comments.find(c => c.id === req.params.cid);
  if (!comment) return res.status(404).json({ error: '留言不存在' });
  const reply: Reply = {
    id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    author: author?.trim() || '匿名探索者',
    text: text.trim(),
    created_at: Date.now(),
  };
  comment.replies.push(reply);
  writeComments(req.params.wid, req.params.nid, comments);
  res.json({ reply });
});

app.post('/api/worlds/:wid/nodes/:nid/comments/:cid/react', (req, res) => {
  const { emoji } = req.body;
  if (!emoji) return res.status(400).json({ error: '缺少 emoji' });
  const comments = readComments(req.params.wid, req.params.nid);
  const comment = comments.find(c => c.id === req.params.cid);
  if (!comment) return res.status(404).json({ error: '留言不存在' });
  comment.reactions[emoji] = (comment.reactions[emoji] || 0) + 1;
  writeComments(req.params.wid, req.params.nid, comments);
  res.json({ reactions: comment.reactions });
});

// ---- Activity & Stats ----

app.get('/api/worlds/:id/activity', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  res.json(readActivity(req.params.id).slice(0, limit));
});

app.get('/api/worlds/:id/stats', (req, res) => {
  const activities = readActivity(req.params.id);
  const now = Date.now();
  const h48 = now - 48 * 3600 * 1000;
  const activity_48h = activities.filter(a => a.ts >= h48).length;

  // comment counts per node
  const commentFiles = readdirSync(COMMENTS_DIR).filter(f => f.startsWith(req.params.id + '__'));
  let hotNode = { name: '', count: 0 };
  const wData = readWorld(req.params.id);
  for (const f of commentFiles) {
    try {
      const comments = JSON.parse(readFileSync(join(COMMENTS_DIR, f), 'utf-8'));
      if (comments.length > hotNode.count) {
        const nodeId = f.replace(req.params.id + '__', '').replace('.json', '');
        const node = (wData?.nodes || []).find((n: { id: string; name: string }) => n.id === nodeId);
        hotNode = { name: node?.name || nodeId, count: comments.length };
      }
    } catch { /* skip */ }
  }

  res.json({
    activity_48h,
    total_contributions: activities.length,
    hottest_node: hotNode.count > 0 ? hotNode : null,
    last_activity_ts: activities[0]?.ts || null,
  });
});

// Production: serve frontend static files and handle SPA routing
if (process.env.NODE_ENV === 'production') {
  const DIST_DIR = join(__dirname, '..', 'dist');
  app.use(express.static(DIST_DIR));
  // Express 5 no longer supports bare '*' wildcard — use a param wildcard
  app.get('/{*path}', (_req, res) => {
    res.sendFile(join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  const count = readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).length;
  console.log(`\n  Worldcraft API: http://localhost:${PORT}`);
  console.log(`  Data directory: ${DATA_DIR}`);
  console.log(`  Worlds loaded: ${count}\n`);
});
