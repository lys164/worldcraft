export type NodeType = 'location' | 'time' | 'event' | 'object' | 'character' | 'abstract';
export type NodeState = 'locked' | 'discovered' | 'completed';
export type EventType = 'story' | 'chat' | 'puzzle';

export interface World {
  id: string;
  world_name: string;
  tagline: string;
  premise: string;
  genre: string;
  tone: string;
  cover_image_url: string;
  map_background_url: string;
  background_music_url: string;
  core_rules: string[];
  creator?: string;
  node_count?: number;
  character_count?: number;
  story_count?: number;
}

export interface WorldEvent {
  id: string;
  type: EventType;
  title: string;
  trigger_condition: string;
  content_id: string;
}

export interface MapNode {
  id: string;
  name: string;
  node_type: NodeType;
  description: string;
  image_url: string;
  icon_url: string;
  map_position: { x: number; y: number };
  state: NodeState;
  triggers: string[];
  events: WorldEvent[];
}

export interface Character {
  id: string;
  name: string;
  role: string;
  description: string;
  avatar_url: string;
  portrait_url: string;
  current_node_id: string;
  chat_enabled: boolean;
}

export interface StoryRole {
  role_name: string;
  role_identity: string[];
  role_background: string;
  role_secret: string;
  role_goal: string;
}

export interface StoryNPC {
  npc_name: string;
  npc_identity: string[];
  npc_background: string;
  npc_secret: string;
}

export interface Story {
  id: string;
  story_title: string;
  current_node_id: string;
  story_type: string[];
  script_scene_tags: string[];
  story_tag: string[];
  gameplay_type: string;
  story_rules: string;
  story_opening: string;
  story_content: string;
  roles: StoryRole[];
  npcs: StoryNPC[];
}

export interface WikiEntry {
  id: string;
  category: 'characters' | 'locations' | 'timeline' | 'core_rules' | 'notes';
  title: string;
  content: string;
  likes: number;
  dislikes: number;
  creator: string;         // 創建者名稱
}

export interface WorldData {
  nodes: MapNode[];
  characters: Character[];
  stories: Story[];
  wiki: WikiEntry[];
}

export interface WorldImportPayload {
  world: {
    world_name: string;
    tagline: string;
    premise: string;
    genre: string;
    tone: string;
    cover_image_url: string;
    map_background_url: string;
    core_rules: string[];
  };
  nodes: Array<{
    id: string;
    name: string;
    node_type: string;
    description: string;
    image_url: string;
    icon_url: string;
    map_position: { x: number; y: number };
    state: string;
    triggers: string[];
  }>;
  characters: Array<{
    id: string;
    name: string;
    role: string;
    description: string;
    avatar_url: string;
    portrait_url: string;
    current_node_id: string;
  }>;
  stories: Array<{
    story_title: string;
    current_node_id: string;
    story_type: string[];
    script_scene_tags: string[];
    story_tag: string[];
    gameplay_type: string;
    story_rules: string;
    story_opening: string;
    story_content: string;
    roles: StoryRole[];
    npcs: StoryNPC[];
  }>;
}
