import type { ReactNode } from 'react';
import type { Emblem } from '../engine/names';
import type { Team } from '../engine/types';

const SHIELD = 'M5 5h54v32c0 14-12 24-27 29C17 61 5 51 5 37z';

/** Emblèmes dessinés : `c` est la couleur de l'équipe, `a` sa couleur d'accent. */
const EMBLEMS: Record<Emblem, (c: string, a: string) => ReactNode> = {
  owl: (c, a) => (<><path d="M17 17l7 6h16l7-6v20c0 10-7 16-15 19-8-3-15-9-15-19z" fill={a} /><circle cx="25" cy="31" r="6.5" fill="#fff" /><circle cx="39" cy="31" r="6.5" fill="#fff" /><circle cx="26" cy="31" r="3" fill="#15181d" /><circle cx="38" cy="31" r="3" fill="#15181d" /><path d="M29 36h6l-3 7z" fill={c} /></>),
  tram: (c, a) => (<><path d="M32 9v6M25 9h14" stroke={a} strokeWidth="2.5" /><rect x="18" y="15" width="28" height="32" rx="6" fill={a} /><rect x="22" y="20" width="20" height="12" rx="2" fill={c} /><circle cx="24" cy="40" r="3" fill={c} /><circle cx="40" cy="40" r="3" fill={c} /><path d="M23 48l-4 6M41 48l4 6" stroke={a} strokeWidth="3" /></>),
  wind: (_, a) => (<g fill="none" stroke={a} strokeWidth="4.6" strokeLinecap="round"><path d="M13 25h24a6 6 0 1 0-6-7" /><path d="M13 34h32a6.5 6.5 0 1 1-6 9" /><path d="M17 43h12a5 5 0 1 1-5 6" /></g>),
  anvil: (_, a) => (<><path d="M11 23h42v6c-7 0-12 3-13 8v4l6 7H18l6-7v-4c-1-5-6-6-13-9z" fill={a} /><path d="M29 9l3 6 6-3-3 7h-9z" fill="#ffd9a8" /></>),
  claw: (_, a) => (<g fill={a}><path d="M20 12c5 12 4 26-3 40-1-14-1-27 3-40z" /><path d="M32 10c5 14 4 30-3 46-1-16-1-31 3-46z" /><path d="M44 12c5 12 4 26-3 40-1-14-1-27 3-40z" /></g>),
  ship: (c, a) => (<><path d="M32 12l16 10-7 24H23l-7-24z" fill={a} /><path d="M32 12v34" stroke={c} strokeWidth="2" /><path d="M12 50l8-5 6 5 6-5 6 5 6-5 8 5-20 8z" fill="#fff" /></>),
  gannet: (_, a) => (<><path d="M32 56l-5-16C18 36 12 27 11 15c8 2 14 7 18 13l3-4 3 4c4-6 10-11 18-13-1 12-7 21-16 25z" fill="#fff" /><path d="M27 40l5 16 5-16-5-5z" fill={a} /></>),
  beaver: (c, a) => (<><circle cx="19" cy="21" r="6" fill={a} /><circle cx="45" cy="21" r="6" fill={a} /><path d="M16 31c0-10 7-15 16-15s16 5 16 15-7 18-16 18-16-8-16-18z" fill={a} /><circle cx="25" cy="29" r="2.6" fill="#15181d" /><circle cx="39" cy="29" r="2.6" fill="#15181d" /><ellipse cx="32" cy="35" rx="5" ry="3.6" fill={c} /><path d="M28 40h8v10h-8z" fill="#fff" /></>),
  crane: (c, a) => (<><path d="M20 54V14h5v40zM14 54h18v-4H14z" fill={a} /><path d="M12 14h40v5H12z" fill={a} /><path d="M45 19v14" stroke="#fff" strokeWidth="2" /><rect x="38" y="33" width="14" height="10" fill="#fff" /><path d="M38 38h14" stroke={c} strokeWidth="1.5" /></>),
  ferry: (c, a) => (<><path d="M24 17h16v9H24z" fill={a} /><path d="M18 26h28v11H18z" fill={a} /><path d="M22 29h5v5h-5zM30 29h5v5h-5zM38 29h5v5h-5z" fill={c} /><path d="M11 37h42l-7 11H18z" fill="#fff" /><path d="M12 54q5-4 10 0t10 0 10 0 10 0" fill="none" stroke={a} strokeWidth="2.5" /></>),
  axe: (_, a) => (<><path d="M41 14l5 3-24 40-5-3z" fill={a} /><path d="M31 12c8-2 18 4 20 14l-8-2-4 7-12-8z" fill="#fff" /></>),
  pick: (_, a) => (<><path d="M29 18h6v38h-6z" fill="#fff" /><path d="M10 30c6-14 17-18 22-18s16 4 22 18c-8-7-15-9-22-9s-14 2-22 9z" fill={a} /></>),
  moose: (c, a) => (<><path d="M9 14c2 12 9 17 19 17v-5c-4 0-5-3-5-8l-4 6c-1-3-1-7 0-10l-5 7-1-9zM55 14c-2 12-9 17-19 17v-5c4 0 5-3 5-8l4 6c1-3 1-7 0-10l5 7 1-9z" fill={a} /><path d="M24 30h16l-3 20-5 6-5-6z" fill={a} /><circle cx="28" cy="37" r="2" fill={c} /><circle cx="36" cy="37" r="2" fill={c} /></>),
  rivers: (_, a) => (<g fill="none" stroke={a} strokeWidth="5" strokeLinecap="round"><path d="M13 22q9-8 19 0t19 0" /><path d="M13 34q9-8 19 0t19 0" /><path d="M13 46q9-8 19 0t19 0" /></g>),
  anchor: (_, a) => (<g fill="none" stroke={a} strokeWidth="4.5" strokeLinecap="round"><circle cx="32" cy="16" r="5" /><path d="M32 21v34M22 28h20M14 39c1 10 9 16 18 16s17-6 18-16" /></g>),
  snow: (c) => (<><path d="M17 20c5-8 25-8 30 0v16c0 10-7 17-15 20-8-3-15-10-15-20z" fill="#fff" /><circle cx="25" cy="31" r="5" fill="#ffd23f" /><circle cx="39" cy="31" r="5" fill="#ffd23f" /><circle cx="25" cy="31" r="2.4" fill="#15181d" /><circle cx="39" cy="31" r="2.4" fill="#15181d" /><path d="M29 37h6l-3 7z" fill={c} /></>),
};

export function Crest({ team, size = 28 }: { team: Team; size?: number }) {
  return (
    <svg className="crest" viewBox="0 0 64 70" width={size} height={(size * 70) / 64} aria-hidden="true">
      <path d={SHIELD} fill={team.color} stroke="#fff" strokeWidth="3" />
      {EMBLEMS[team.emblem](team.color, team.accent)}
    </svg>
  );
}
