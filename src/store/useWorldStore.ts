import { create } from 'zustand';
import type { World, MapNode, Character, Story, WikiEntry, WorldData } from '../types';

interface WorldState {
  worlds: World[];
  worldDataMap: Record<string, WorldData>;

  currentWorldId: string | null;
  nodes: MapNode[];
  characters: Character[];
  stories: Story[];
  wiki: WikiEntry[];

  selectedNodeId: string | null;
  wikiOpen: boolean;

  fetchWorlds: () => Promise<void>;
  fetchWorldData: (worldId: string) => Promise<void>;
  enterWorld: (worldId: string) => void;
  leaveWorld: () => void;
  selectNode: (nodeId: string | null) => void;
  toggleWiki: () => void;
  setWikiOpen: (open: boolean) => void;
  unlockNode: (nodeId: string) => void;
  voteWiki: (entryId: string, voteType: 'like' | 'dislike') => void;
}

function buildWiki(world: Record<string, unknown>, _nodes: MapNode[], _characters: Character[]): WikiEntry[] {
  const rules = Array.isArray(world.core_rules) ? world.core_rules as string[] : [];
  const creator = String(world.creator ?? '鹿鹿');
  return rules.map((rule, i) => ({
    id: `wiki_rule_${i}`,
    category: 'core_rules' as const,
    title: rule,
    content: rule,
    likes: 0,
    dislikes: 0,
    creator,
  }));
}

export const useWorldStore = create<WorldState>((set, get) => ({
  worlds: [],
  worldDataMap: {},
  currentWorldId: null,
  nodes: [],
  characters: [],
  stories: [],
  wiki: [],
  selectedNodeId: null,
  wikiOpen: false,

  fetchWorlds: async () => {
    try {
      const res = await fetch('/api/worlds');
      if (!res.ok) return;
      const data = await res.json();
      const worlds: World[] = data.map((w: Record<string, unknown>) => ({
        id: String(w.id ?? ''),
        world_name: String(w.world_name ?? ''),
        tagline: String(w.tagline ?? ''),
        premise: String(w.premise ?? ''),
        genre: String(w.genre ?? ''),
        tone: String(w.tone ?? ''),
        cover_image_url: String(w.cover_image_url ?? ''),
        map_background_url: String(w.map_background_url ?? ''),
        background_music_url: String(w.background_music_url ?? ''),
        core_rules: Array.isArray(w.core_rules) ? w.core_rules : [],
        creator: String(w.creator ?? '鹿鹿'),
        node_count: Number(w.node_count ?? 0),
        character_count: Number(w.character_count ?? 0),
        story_count: Number(w.story_count ?? 0),
      }));
      set({ worlds });
    } catch {
      // API unavailable
    }
  },

  fetchWorldData: async (worldId: string) => {
    try {
      const res = await fetch(`/api/worlds/${worldId}`);
      if (!res.ok) return;
      const raw = await res.json();

      const nodes: MapNode[] = (raw.nodes || []).map((n: Record<string, unknown>) => ({
        id: String(n.id ?? ''),
        name: String(n.name ?? ''),
        node_type: String(n.node_type ?? 'location') as MapNode['node_type'],
        description: String(n.description ?? ''),
        image_url: String(n.image_url ?? ''),
        icon_url: String(n.icon_url ?? ''),
        map_position: (n.map_position as { x: number; y: number }) || { x: 0, y: 0 },
        state: String(n.state ?? 'discovered') as MapNode['state'],
        triggers: Array.isArray(n.triggers) ? n.triggers : [],
        events: Array.isArray(n.events) ? n.events : [],
      }));

      const characters: Character[] = (raw.characters || []).map((c: Record<string, unknown>) => ({
        id: String(c.id ?? ''),
        name: String(c.name ?? ''),
        role: String(c.role ?? ''),
        description: String(c.description ?? ''),
        avatar_url: String(c.avatar_url ?? ''),
        portrait_url: String(c.portrait_url ?? ''),
        current_node_id: String(c.current_node_id ?? ''),
        chat_enabled: c.chat_enabled !== false,
      }));

      const stories: Story[] = (raw.stories || []).map((s: Record<string, unknown>) => ({
        id: String(s.id ?? ''),
        story_title: String(s.story_title ?? ''),
        current_node_id: String(s.current_node_id ?? ''),
        story_type: Array.isArray(s.story_type) ? s.story_type : [],
        script_scene_tags: Array.isArray(s.script_scene_tags) ? s.script_scene_tags : [],
        story_tag: Array.isArray(s.story_tag) ? s.story_tag : [],
        gameplay_type: String(s.gameplay_type ?? ''),
        story_rules: String(s.story_rules ?? ''),
        story_opening: String(s.story_opening ?? ''),
        story_content: String(s.story_content ?? ''),
        roles: Array.isArray(s.roles) ? s.roles : [],
        npcs: Array.isArray(s.npcs) ? s.npcs : [],
      }));

      const wiki = buildWiki(raw.world || {}, nodes, characters);
      const worldData: WorldData = { nodes, characters, stories, wiki };

      // 同步更新 worlds 陣列裡對應 world 的最新屬性（封面、地圖背景等）
      const rw = (raw.world || {}) as Record<string, unknown>;
      const freshWorld: World = {
        id: String(rw.id ?? worldId),
        world_name: String(rw.world_name ?? ''),
        tagline: String(rw.tagline ?? ''),
        premise: String(rw.premise ?? ''),
        genre: String(rw.genre ?? ''),
        tone: String(rw.tone ?? ''),
        cover_image_url: String(rw.cover_image_url ?? ''),
        map_background_url: String(rw.map_background_url ?? ''),
        background_music_url: String(rw.background_music_url ?? ''),
        core_rules: Array.isArray(rw.core_rules) ? rw.core_rules : [],
        creator: String(rw.creator ?? '鹿鹿'),
      };

      set(s => ({
        currentWorldId: worldId,
        ...worldData,
        worldDataMap: { ...s.worldDataMap, [worldId]: worldData },
        worlds: s.worlds.map(w => w.id === worldId ? freshWorld : w),
        selectedNodeId: null,
        wikiOpen: false,
      }));
    } catch {
      set({ currentWorldId: worldId, selectedNodeId: null, wikiOpen: false });
    }
  },

  enterWorld: (worldId) => {
    const data = get().worldDataMap[worldId];
    if (data) {
      set({
        currentWorldId: worldId,
        nodes: data.nodes,
        characters: data.characters,
        stories: data.stories,
        wiki: data.wiki,
        selectedNodeId: null,
        wikiOpen: false,
      });
    }
    get().fetchWorldData(worldId);
  },

  leaveWorld: () => set({ currentWorldId: null, selectedNodeId: null, wikiOpen: false }),

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  toggleWiki: () => set((s) => ({ wikiOpen: !s.wikiOpen })),
  setWikiOpen: (open) => set({ wikiOpen: open }),

  unlockNode: (nodeId) => set((s) => ({
    nodes: s.nodes.map(n =>
      n.id === nodeId ? { ...n, state: 'discovered' as const } : n
    ),
  })),

  voteWiki: (entryId, voteType) => set((s) => ({
    wiki: s.wiki.map(e =>
      e.id === entryId
        ? { ...e, likes: e.likes + (voteType === 'like' ? 1 : 0), dislikes: e.dislikes + (voteType === 'dislike' ? 1 : 0) }
        : e
    ),
  })),
}));
