const BASE = '/api';

async function request<T = unknown>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `API ${res.status}`);
  }
  return res.json();
}

function body(data: unknown) {
  return JSON.stringify(data);
}

export const api = {
  listWorlds: () => request<WorldSummary[]>('/worlds'),
  getWorld: (id: string) => request<WorldFileData>(`/worlds/${id}`),
  createWorld: (data: unknown) => request('/worlds', { method: 'POST', body: body(data) }),
  updateWorld: (id: string, data: unknown) => request(`/worlds/${id}`, { method: 'PUT', body: body(data) }),
  deleteWorld: (id: string) => request(`/worlds/${id}`, { method: 'DELETE' }),
  updateWorldInfo: (id: string, data: unknown) => request(`/worlds/${id}/world`, { method: 'PATCH', body: body(data) }),

  addNode: (wid: string, data: unknown) => request(`/worlds/${wid}/nodes`, { method: 'POST', body: body(data) }),
  updateNode: (wid: string, nid: string, data: unknown) => request(`/worlds/${wid}/nodes/${nid}`, { method: 'PATCH', body: body(data) }),
  deleteNode: (wid: string, nid: string) => request(`/worlds/${wid}/nodes/${nid}`, { method: 'DELETE' }),

  addCharacter: (wid: string, data: unknown) => request(`/worlds/${wid}/characters`, { method: 'POST', body: body(data) }),
  updateCharacter: (wid: string, cid: string, data: unknown) => request(`/worlds/${wid}/characters/${cid}`, { method: 'PATCH', body: body(data) }),
  deleteCharacter: (wid: string, cid: string) => request(`/worlds/${wid}/characters/${cid}`, { method: 'DELETE' }),

  addStory: (wid: string, data: unknown) => request(`/worlds/${wid}/stories`, { method: 'POST', body: body(data) }),
  updateStory: (wid: string, sid: string, data: unknown) => request(`/worlds/${wid}/stories/${sid}`, { method: 'PATCH', body: body(data) }),
  deleteStory: (wid: string, sid: string) => request(`/worlds/${wid}/stories/${sid}`, { method: 'DELETE' }),

  addRule: (wid: string, content: string) => request(`/worlds/${wid}/rules`, { method: 'POST', body: body({ content }) }),
};

export interface WorldSummary {
  id: string;
  world_name: string;
  tagline: string;
  genre: string;
  tone: string;
  cover_image_url: string;
  node_count: number;
  character_count: number;
  story_count: number;
}

export interface WorldFileData {
  world: Record<string, unknown>;
  nodes: Record<string, unknown>[];
  characters: Record<string, unknown>[];
  stories: Record<string, unknown>[];
}
