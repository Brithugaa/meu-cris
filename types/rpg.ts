export type RuleCategory =
  | 'origem'
  | 'classe'
  | 'trilha'
  | 'poder'
  | 'ritual'
  | 'item'
  | 'ameaca';

export interface Book {
  id: string;
  title: string;
  slug: string;
  description?: string;
  is_official: boolean;
}

export interface RuleModifier {
  target: 'pv' | 'pe' | 'san' | 'defesa' | 'pericia' | 'atributo';
  key?: string;
  value: number;
  condition?: string;
}

export interface RuleRequirement {
  nex?: number;
  atributos?: Partial<Record<'agi' | 'for' | 'int' | 'pre' | 'vig', number>>;
  pericias?: Record<string, number>;
  poderes?: string[];
}

export interface RuleContent {
  id: string;
  book_id: string;
  campaign_id?: string | null;
  type: RuleCategory;
  name: string;
  description: string;
  requirements: RuleRequirement;
  modifiers: RuleModifier[];
  metadata?: Record<string, unknown>;
}

export interface CharacterStats {
  nex: number;
  atributos: {
    agi: number;
    for: number;
    int: number;
    pre: number;
    vig: number;
  };
  pv: { atual: number; max: number };
  pe: { atual: number; max: number };
  san: { atual: number; max: number };
  defesa: number;
  pericias: Record<string, number>;
}
