export type SkillKind = 'aoe' | 'single' | 'multi' | 'heal' | 'shield' | 'weakest';

export interface SkillDef {
  name: string;
  kind: SkillKind;
  mult: number;
  hits?: number;
  txt?: string;
}

export interface UnitDef {
  id: string;
  name: string;
  cls: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  color: string;
  skill: SkillDef;
  skill2?: SkillDef;
  passive?: { name: string; txt: string; kind?: 'brave' | 'focus' | 'echo' };
}
