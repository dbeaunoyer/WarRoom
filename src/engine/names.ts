/** Ligue fictive : toute ressemblance avec une équipe ou un joueur réel est fortuite. */
export const FIRST_NAMES = [
  'Alexis', 'Antoine', 'Charles', 'Cédric', 'David', 'Dominic', 'Émile', 'Étienne', 'Félix', 'Francis',
  'Frédérik', 'Gabriel', 'Guillaume', 'Jérémy', 'Jonathan', 'Justin', 'Kevin', 'Marc-André', 'Mathieu', 'Maxime',
  'Mikaël', 'Nicolas', 'Olivier', 'Pascal', 'Philippe', 'Pier-Luc', 'Raphaël', 'Samuel', 'Sébastien', 'Simon',
  'Thomas', 'Vincent', 'William', 'Xavier', 'Yannick', 'Zachary', 'Tyler', 'Dylan', 'Mikko', 'Anton',
];

export const LAST_NAMES = [
  'Tremblay', 'Gagnon', 'Roy', 'Côté', 'Bouchard', 'Gauthier', 'Morin', 'Lavoie', 'Fortin', 'Gagné',
  'Ouellet', 'Pelletier', 'Bélanger', 'Lévesque', 'Bergeron', 'Leblanc', 'Paquette', 'Girard', 'Simard', 'Boucher',
  'Caron', 'Beaulieu', 'Cloutier', 'Dubé', 'Poirier', 'Fournier', 'Lapointe', 'Leclerc', 'Lefebvre', 'Poulin',
  'Thibault', 'Dufour', 'Nadeau', 'Martel', 'Lachance', 'Arsenault', 'Bilodeau', 'Desrosiers', 'Grenier', 'Proulx',
  'Turcotte', 'Vachon', 'Villeneuve', 'Deschênes', 'Lemieux', 'Rousseau', 'Michaud', 'Hébert', 'Sirois', 'Jalbert',
];

export type Emblem =
  | 'owl' | 'tram' | 'wind' | 'anvil' | 'claw' | 'ship' | 'gannet' | 'beaver'
  | 'crane' | 'ferry' | 'axe' | 'pick' | 'moose' | 'rivers' | 'anchor' | 'snow';

/** Les 8 premières forment la conférence Ouest, les 8 autres la conférence Est. */
export const TEAM_SEEDS: { city: string; name: string; abbr: string; color: string; accent: string; emblem: Emblem }[] = [
  { city: 'Montréal', name: 'Tramways', abbr: 'MTL', color: '#a3202b', accent: '#f7ead0', emblem: 'tram' },
  { city: 'Sainte-Julie', name: 'Grands-Ducs', abbr: 'STJ', color: '#0c4f57', accent: '#ffb14a', emblem: 'owl' },
  { city: 'Gatineau', name: 'Castors', abbr: 'GAT', color: '#1f5b34', accent: '#f3d9ae', emblem: 'beaver' },
  { city: 'Laval', name: 'Bâtisseurs', abbr: 'LAV', color: '#33507a', accent: '#ffc93c', emblem: 'crane' },
  { city: 'Longueuil', name: 'Traversiers', abbr: 'LGL', color: '#0b5d7a', accent: '#ffffff', emblem: 'ferry' },
  { city: 'Saint-Jérôme', name: 'Bûcherons', abbr: 'SJE', color: '#7a1f1f', accent: '#e9c98f', emblem: 'axe' },
  { city: 'Rouyn-Noranda', name: 'Prospecteurs', abbr: 'ROU', color: '#6a5200', accent: '#ffe27a', emblem: 'pick' },
  { city: 'Sherbrooke', name: 'Orignaux', abbr: 'SHE', color: '#46301f', accent: '#e8c9a0', emblem: 'moose' },
  { city: 'Québec', name: 'Bourrasque', abbr: 'QUE', color: '#1b3f9c', accent: '#bfe3ff', emblem: 'wind' },
  { city: 'Drummondville', name: 'Forgerons', abbr: 'DRU', color: '#2b2b30', accent: '#ff7a33', emblem: 'anvil' },
  { city: 'Saguenay', name: 'Carcajous', abbr: 'SAG', color: '#5a3417', accent: '#ffd27a', emblem: 'claw' },
  { city: 'Rimouski', name: 'Brise-Glace', abbr: 'RIM', color: '#006f9e', accent: '#ffffff', emblem: 'ship' },
  { city: 'Gaspé', name: 'Fous de Bassan', abbr: 'GAS', color: '#4a2a73', accent: '#ffe08a', emblem: 'gannet' },
  { city: 'Trois-Rivières', name: 'Papetiers', abbr: 'TRV', color: '#215c6b', accent: '#e4f4f0', emblem: 'rivers' },
  { city: 'Lévis', name: 'Corsaires', abbr: 'LEV', color: '#14243f', accent: '#e8b44a', emblem: 'anchor' },
  { city: 'Baie-Comeau', name: 'Harfangs', abbr: 'BCO', color: '#3d5a80', accent: '#ffffff', emblem: 'snow' },
];
