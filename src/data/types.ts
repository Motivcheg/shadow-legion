export type SkillKind = 'aoe' | 'single' | 'multi' | 'heal' | 'shield' | 'weakest';

export type StatusKind = 'stun' | 'bleed';

export interface StatusDef {
  kind: StatusKind;
  /** stun: сколько действий пропускать; bleed: сколько тиков урона. */
  dur: number;
  /** bleed: доля атаки применяющего за тик (по умолчанию 0.4). */
  ratio?: number;
}

export interface SkillDef {
  name: string;
  kind: SkillKind;
  mult: number;
  hits?: number;
  txt?: string;
  status?: StatusDef;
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
