// Campaign Types based on schemas/campaign.schema.json

export type ConditionType =
  | 'stat_gte'
  | 'stat_lte'
  | 'resource_gte'
  | 'resource_lte'
  | 'reputation_gte'
  | 'has_item'
  | 'not_has_item'
  | 'has_status'
  | 'not_has_status'
  | 'flag_is';

export type EffectType =
  | 'modify_stat'
  | 'modify_resource'
  | 'modify_reputation'
  | 'add_item'
  | 'remove_item'
  | 'add_status'
  | 'remove_status'
  | 'set_flag'
  | 'roll_table'
  | 'message';

export type StatType = 'might' | 'agility' | 'intellect' | 'willpower' | 'tech';

export interface Condition {
  type: ConditionType;
  key?: string;
  stat?: string;
  value?: number | boolean | string;
  faction?: string;
  id?: string;
  item?: string;
  status?: string;
  flag?: string;
  all?: Condition[];
  any?: Condition[];
  not?: Condition;
}

export interface Effect {
  type: EffectType;
  key?: string;
  stat?: string;
  delta?: number;
  faction?: string;
  id?: string;
  item?: string;
  status?: string;
  flag?: string;
  value?: boolean | number | string;
  table?: string;
  text?: string;
}

export interface SkillCheck {
  type?: 'skill_check';
  stat: StatType;
  dc: number;
  on_fail?: Effect[];
  on_success?: Effect[];
}

export interface Goto {
  next?: string;
  success?: string;
  fail?: string;
}

export interface Action {
  checks?: SkillCheck[];
  effects?: Effect[];
  goto?: Goto;
}

export interface Option {
  id?: string;
  label: string;
  conditions?: Condition[];
  action?: Action;
}

export interface CampaignNode {
  text: string | string[];
  image?: string;
  on_enter?: Effect[];
  options?: Option[];
  tags?: string[];
  // Editor-specific: position for React Flow
  _position?: { x: number; y: number };
}

export interface ItemDefinition {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
}

export interface LootEntry {
  weight: number;
  effects: Effect[];
}

export interface CampaignMeta {
  id: string;
  title: string;
  version?: string;
  author?: string;
  description?: string;
  setting?: string;
}

export interface CampaignDefinitions {
  stats?: string[];
  resources?: string[];
  factions?: string[];
  items?: Record<string, ItemDefinition>;
}

export interface CampaignManifest {
  campaign: CampaignMeta;
  start_node: string;
  definitions?: CampaignDefinitions;
}

export interface Campaign {
  id: string;
  manifest: CampaignManifest;
  nodes: Record<string, CampaignNode>;
  items: Record<string, ItemDefinition>;
  tables: Record<string, LootEntry[]>;
}

// API response types
export interface CampaignListItem {
  id: string;
  title: string;
  description?: string;
}
