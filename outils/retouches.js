/* Bouts de code écrits pour la grammaire française, avec leur version anglaise. « § » marque un texte déjà en anglais.
   Dans page : les textes de index.html qui vivent dans son script ou ses styles. */
const P = '${x}${/s$/.test(x) ? "§’" : "§’s"}', poss = `x => \`${P}\``;
const PCT = ["x.toFixed(3).replace('0.', ',').replace('1.', '1,')", "x.toFixed(3).replace(/^0/, '')"];
module.exports = {
  'reaction.js': [[`const PSEUDOS = ['BancDesPunitions', 'LaSurfaceuse', 'TuqueAuCoin', 'Section_312', 'MononcHockey', 'PoteauRentrant', 'Ginette_PP', 'LigneBleue77', 'AbonneDepuis92', 'LeGerantDeSalon', 'Mise_au_jeu', 'CasqueVintage', 'SoirDeGame', 'Stats_et_Poutine', 'LaGrandeSamantha', 'TiGuy_Defense', 'Filet_Desert', 'RondelleLibre', 'Hot_Dog_Rangee_K', 'ChandailTropPetit', 'Beau_Risque_88', 'GrandMaman_Lise', 'Radio_Dans_Le_Char', 'PatinsEmousses', 'Le_Troisieme_Trio', 'NachosFroids', 'Coach_De_Ruelle', 'Doum_Du_Lac', 'BatonCasse', 'Mitaine_Rapide', 'Surnombre', 'Josee_Prolongation', 'Le_Vrai_Sixieme', 'Glace_Noire', 'Papa_De_Trois', 'Tableau_Blanc', 'VoisinDuGerant', 'Clo_En_Echappee'];`, `const PSEUDOS = ['§PenaltyBoxBench', '§The_Ice_Machine', '§ToqueInTheCorner', '§Section_312', '§UncleHockey', '§OffThePostAndIn', '§Ginger_PP', '§BlueLine77', '§FanSince92', '§ArmchairGM', '§Puck_Drop', '§VintageBucket', '§GameNight', '§Stats_and_Fries', '§TheBigSamantha', '§LilGuy_Defense', '§Empty_Net', '§LoosePuck', '§Hot_Dog_Row_K', '§JerseyTooSmall', '§Good_Gamble_88', '§Grandma_Lise', '§Radio_In_The_Car', '§DullSkates', '§The_Third_Line', '§ColdNachos', '§Alley_Coach', '§Doug_By_The_Lake', '§BrokenStick', '§Quick_Mitt', '§TooManyMen', '§Overtime_Josie', '§The_Real_Sixth', '§Black_Ice', '§Dad_Of_Three', '§Whiteboard', '§GMsNeighbor', '§Clo_On_A_Breakaway'];`]],
  'chronique.js': [["toFixed(3).replace('0.', ',')", "toFixed(3).replace(/^0/, '')"]],
  'trophees.js': [["toFixed(3).replace('0.', ',')", "toFixed(3).replace(/^0/, '')"]],
  'news.js': [
    [".join(' contre ')", ".join('§ vs. ')"],
    ["x => (/^[aeiouhâàéèêîôû]/i.test(x) ? 'd’' : 'de ') + x", poss],
    ["pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`", "pl = (n, m) => `§${n} ${({ tir: '§shot', arrêt: '§save', occasion: '§chance', match: '§game', jour: '§day', passe: '§assist', but: '§goal' })[m] || m}${n !== 1 ? '§s' : ''}`"],
    ["['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']", "['§zero', '§one', '§two', '§three', '§four', '§five', '§six', '§seven', '§eight', '§nine', '§ten', '§eleven', '§twelve', '§thirteen', '§fourteen', '§fifteen', '§sixteen', '§seventeen', '§eighteen', '§nineteen']"],
    ["['', '', 'vingt', 'trente', 'quarante', 'cinquante']", "['', '', '§twenty', '§thirty', '§forty', '§fifty']"],
    ["(n % 10 === 1 ? ' et une' : n % 10 ? '-' + UNITES[n % 10] : '')", "(n % 10 ? '-' + UNITES[n % 10] : '')"],
    [".replace(/^une$/, 'un')", ''],
    ["enLettres(Math.max(1, pre[2])) === 'une'", "Math.max(1, pre[2]) === 1"],
  ],
  'courrier.js': [["'Dre Karine Phaneuf'", "'§Dr. Karine Phaneuf'"]],
  'relations.js': [
    ["`${t.getUTCDate() === 1 ? '1er' : t.getUTCDate()} ${[", "`${["], ["'décembre'][t.getUTCMonth()]}`", "'décembre'][t.getUTCMonth()]} ${t.getUTCDate()}`"],
    ["o[0] === S.yr ? `le ${date(o[0], o[1])}` : `la saison ${saison(o[0])}`", "o[0] === S.yr ? date(o[0], o[1]) : saison(o[0])"],
    ["o[0] === S.yr ? `du ${date(o[0], o[1])}` : `de ${saison(o[0])}`", "o[0] === S.yr ? `§on ${date(o[0], o[1])}` : `§in ${saison(o[0])}`"],
    ["'te le montrer', 'le leur montrer'", "'§show you', '§show them'"],
  ],
  'dehors.js': [["de = x => (/^[aeiouhâàéèêîôû]/i.test(x) ? 'd’' : 'de ') + x", 'de = x => x'], [".replace(/^1 /, '1er ')", '']],
  'vie.js': [
    ["{ return (/^[aeiouhâàéèêîôûáíóúøöåä]/i.test(x) ? 'd’' : 'de ') + x; }", `{ return \`${P}\`; }`],
    ["{ return /^Caroline$/.test(v) ? 'en Caroline' : `à ${v}`; }", "{ return `§in ${v}`; }"],
    ["`${String(Math.round(n / 100) * 100).replace(/\\B(?=(\\d{3})+$)/g, ' ')} $`", "`$${String(Math.round(n / 100) * 100).replace(/\\B(?=(\\d{3})+$)/g, ',')}`"],
    ["replace(/, ([^,]*)$/, ' et $1')", "replace(/, ([^,]*)$/, '§ and $1')"],
  ],
  'diagnostic.js': [["pl(un(-u.pm), 'but')", "pl(un(-u.pm), '§goal')"], ["pl(dnb, 'but')", "pl(dnb, '§goal')"], ["pl(p3[0], 'but')", "pl(p3[0], '§goal')"], ["['F', 'trio', 0], ['D', 'paire', 1]", "['F', '§line', 0], ['D', '§pair', 1]"]],
  'recits.js': [["replace(/, ([^,]*)$/, ' et $1')", "replace(/, ([^,]*)$/, '§ and $1')"]],
  'draft.js': [["`${/^[aeiouyéèêîôh]/i.test(p.f) ? 'd’' : 'de '}${p.f} ${p.l}`", "`${p.f} ${p.l}${/s$/.test(p.l) ? '§’' : '§’s'}`"]],
  'conseiller.js': [["'un an'", "'§a year'"], [".replace('Choix', 'un choix').replace(' conditionnel', '')", ".replace(/^20/, '§a 20').replace(/ \\(conditional\\)/, '')"],
    ["startsWith('surtout')", "startsWith('§especially')"]],
  'engine.js': [["${p.pays} ${p.p} ${n}`) h =", "${p.pays} ${p.p === '§LW' ? '§AG' : p.p === '§RW' ? '§AD' : p.p} ${n}`) h ="], ["amende de ${pick([2000, 3500, 5000])} $.", "amende de ${pick(['2,000', '3,500', '5,000'])} $."], [`t.replace(/([,[:])"LW"(?=[,\\]}])/g, '$1"AG"').replace(/([,[:])"RW"(?=[,\\]}])/g, '$1"AD"').replace(/,"PP",/g, ',"AN",').replace(/,"SH",/g, ',"IN",').replace(/,"EN",/g, ',"FD",').replace(/,"PS",/g, ',"TP",')`, `t.replace(/([,[:])"AG"(?=[,\\]}])/g, '$1"LW"').replace(/([,[:])"AD"(?=[,\\]}])/g, '$1"RW"').replace(/,"AN",/g, ',"PP",').replace(/,"IN",/g, ',"SH",').replace(/,"FD",/g, ',"EN",').replace(/,"TP",/g, ',"PS",')`],
    ["['obstruction', 'obstruction', 'horsjeu'", "['§obstruction', '§obstruction', 'horsjeu'"], ["startsWith('commotion')", "startsWith('§concussion')"], ["includes('commotion')", "includes('§concussion')"], ["/contre son camp/", '/in his own net/'], ["'Temps mort demandé'", "'§Timeout called'"], ["/^Blessure \\(/", '/^(Blessure|Injury) \\(/']],
  'contreoffre.js': [["? 'eux' : 'lui'", "? '§them' : '§him'"], ["? 'les' : 'le'", "? '§them' : '§him'"]],
  'discipline.js': [["/bâton|fauchage|dard|six-pouces|croc/", '/stick|slew|spear|butt-end|trip/']],
  'gestion.js': [["/ligament|entorse|épaule|labrum|ménisque|poignet|cheville/", '/ACL|MCL|ligament|sprain|shoulder|labrum|meniscus|wrist|ankle/'], ["/opéré|réparation|ablation/", '/surgically|repair|removal/']],
  'incertains.js': [
    ["/^commotion/", '/^concussion/'], ["[/cheville/,", '[/ankle/,'], ["/genou|ligament|ménisque/", '/knee|ACL|MCL|ligament|meniscus/'], ["/épaule|labrum|clavic|acromio/", '/shoulder|AC joint|collarbone/'], ["/poignet/", '/wrist/'], ["/main|doigt|pouce/", '/hand|finger|thumb/'], ["/dos|lombaire|hernie/", '/back|lumbar|hernia/'], ["/adducteur|aine|abdomin/", '/groin|abdom/'], ["/ischio|cuisse|quadriceps/", '/hamstring|thigh|quad/'], ["/côte|thorac/", '/rib|chest/'], ["/pied|orteil|métatars/", '/foot|toe|metatars/'], ["/coude/", '/elbow/'], ["/hanche/", '/hip/']],
  'draft_': [], 'draftroom.js': [["/^.*guérie\\. /", '/^.*healed\\. /']],
  'parcours.js': [["/^(?:Acquis par|Échangé à|Passe à) (.+?)(?: dans un échange avec (.+)| par une offre hostile)?$/", '/^(?:Acquired by|Traded to|Joins) (.+?)(?: in a trade with (.+)| on an offer sheet)?$/'], ["startsWith('Échangé')", "startsWith('§Traded')"]],
  'personnel.js': [
    ["g === 'f' ? 'Dre ' : 'Dr '", "g === 'f' ? '§Dr. ' : '§Dr. '"],
    [".replace(/\\bIl\\b/g, 'Elle').replace(/\\bil\\b/g, 'elle').replace(/sauf lui\\b/g, 'sauf elle').replace(/Habitué /g, 'Habituée ')", ".replace(/\\bHe\\b/g, '§She').replace(/\\bhe\\b/g, '§she').replace(/\\bhimself\\b/g, '§herself').replace(/\\bhim\\b/g, '§her').replace(/\\bHis\\b/g, '§Her').replace(/\\bhis\\b/g, '§her')"],
    [".replace(/^Il /, 'Elle ').replace(' il ', ' elle ')", ".replace(/\\bHe\\b/g, '§She').replace(/\\bhe\\b/g, '§she').replace(/\\bhis\\b/g, '§her').replace(/\\bhim\\b/g, '§her')"],
    ["/^(DEC|DEP|Dip)/", '/^(College|Trade|High|Sports med)/'],
    [".replace('Il te', accordF(p, 'Il te', 'Elle te')).replace('et il', accordF(p, 'et il', 'et elle'))", ".replace(/\\bHe\\b/g, accordF(p, '§He', '§She')).replace(/\\bhe\\b/g, accordF(p, '§he', '§she'))"]],
  'potentiel.js': [["`au club-école ${/^[aeiouyéèêîô]/i.test(c.ville) ? 'd’' : 'de '}` : 'à '", "'§on the farm team in ' : '§in '"]],
  'trade.js': [["D.enPhrase(S, x, 'un ')", "D.enPhrase(S, x, '§a ')"], ["/choix de (\\d)\\p{L}* ronde (20\\d\\d)/u.exec(art.corps.join(' '))", "(x => x && [x[0], x[2], x[1]])(/(20\\d\\d) (\\d)\\p{L}*-round/u.exec(art.corps.join(' ')))"]],
  'news_': [],
  'ui.js': [["'3e', '4e']", "'3e', '§4th']"], 
    ["} spectateurs${{ b: '. Les", "} fans${{ b: '. Les"],
    ["dol49 = n => n + ' $'", "dol49 = n => '$' + n"],
    ["air(x) ? 'dehors'", "air(x) ? '§outside'"],
    PCT,
    ["/(\\d)(?:re|e) ronde (\\d{4})/i.exec(e.choix || '')", "(x => x && [x[0], x[2], x[1]])(/(\\d{4}) (\\d)\\w\\w-round/i.exec(e.choix || ''))"],
    ["`Choix ${m[2]}${vrai ? ` de ${esc(vrai.city)}`.replace(/de (?=[AEIOUÉÈÎÔ])/, 'd’') : ''}`", "`§${vrai ? `§${esc(vrai.city)} ` : ''}${m[2]} pick`"],
    ["`${/^[aeiouyéèêîô]/i.test(c) ? 'd’' : 'de '}${esc(c)}`", "`§from ${esc(c)}`"],
    [".replace(/^choix de /, '').replace(' choix au total', ' au total')", ".replace(/(-round| overall) pick/, '$1')"],
    ["/^(Dre?) \\S+ /, '$1 '", "/^(Dre?)\\.? \\S+ /, 'Dr. '"],
    ["['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']", "['§Sun', '§Mon', '§Tue', '§Wed', '§Thu', '§Fri', '§Sat']"],
    ["['aucun', 'important', ", "['§none', '§important', "], ["v.cl || 'aucune'", "v.cl || '§none'"], ["<th>AN</th>", "<th>PP</th>"],
    ["${r === 'P' ? 'DP' : r}", "${{ V: '§W', D: '§L', P: '§OTL' }[r]}"],
    ["COUL28 = { excellente: '#5fb98a', bonne: '#5fb98a', moyenne: '#d6a549', faible: ", "COUL28 = { excellent: '#5fb98a', good: '#5fb98a', average: '#d6a549', weak: "],
    ["salle.pause ? 'Reprendre'", "salle.pause ? '§Resume'"], ["film.pause ? 'Reprendre'", "film.pause ? '§Resume'"], ["|| M.t ? 'Reprendre'", "|| M.t ? '§Resume'"], ["d > 0 ? 'Monter' : 'Baisser'", "d > 0 ? '§Raise' : '§Lower'"],
    ["'releve', 'Proposer', 1", "'releve', '§Suggest', 1"],
    ["[...a.n].reverse()).join(' contre ')", "[...a.n].reverse()).join('§-on-')"],
    ['data-a="chambre">Descendre<', 'data-a="chambre">§Go see them<'],
    ["tot(k) > 1 ? ' tirs' : ' tir'", "tot(k) === 1 ? '§ shot' : '§ shots'"],
    ["b - a).join(' à ')", "b - a).join('-')"],
    ["n(x.tenus, 'match')", "n(x.tenus, '§game')"], ["? ['V', 'v', 'victoire'] : b.x ? ['P', 'p', 'défaite en prolongation'] : ['D', '', 'défaite']", "? ['§W', 'v', '§win'] : b.x ? ['§O', 'p', '§overtime loss'] : ['§L', '', '§loss']"], ["j ? 'adjoint' : 'partant'", "j ? '§backup' : '§starter'"], ["p.p === 'D' ? 'la' : 'le'} ${x.place}", "'§the'} ${x.place}"],
    ["${w ? 'V' : b.x && !b.po ? 'DP' : 'D'}", "${w ? '§W' : b.x && !b.po ? '§OTL' : '§L'}"],
    ["n(x.tenus, 'victoire')", "n(x.tenus, '§win')"], ["n(x.reste, 'match')", "n(x.reste, '§game')"],
    ["s.mot === 'faible' ? -1 : s.mot === 'moyenne'", "s.mot === '§weak' ? -1 : s.mot === '§average'"],
    ["`${k} ${t}${k > 1 ? 's' : ''}` : ''; return l.length ? rangee34", "`${k} ${t}` : ''; return l.length ? rangee34"], ["[s(b, 'bonne'), s(m, 'difficile'), s(n, 'neutre')]", "[s(b, '§good'), s(m, '§tense'), s(n, '§neutral')]"],
    [".replace(/semaines?/, 'sem.')", ".replace(/weeks?/, '§wk')"],
    [".replace('il part', p => part.p.g === 'f' ? 'elle part' : p)", ".replace(/\\bhe (?=says|leaves)/g, p => part.p.g === 'f' ? '§she ' : p).replace('§His contract', p => part.p.g === 'f' ? '§Her contract' : p)"],
    ["/^(Son contrat|Ton offre)$/", '/^(His contract|Your offer)$/'],
    ["/^Blessure \\(/", '/^(Blessure|Injury) \\(/'], ["/^Blessure \\((.*)\\), environ /", '/^(?:Blessure|Injury) \\((.*)\\), (?:environ|about) /'],
    ["`${String(n).replace(/\\B(?=(\\d{3})+$)/g, '\\u00a0')}\\u00a0$`", "`$${String(n).replace(/\\B(?=(\\d{3})+$)/g, ',')}`"],
    ["startsWith('Salaire retenu')", "startsWith('§Retained salary')"],
    ["w.includes('opéré') || w.includes('réparation') || w.includes('ablation')", "/surgically|repair|removal/.test(w)"], ["w.includes('commotion')", "w.includes('§concussion')"],
    ["/^(Signature|Contrat|Prolongation|Ballottage)\\b/", '/^(Signing|Contract|Extension|Waivers)\\b/'],
    ["/contrat|négociation|renégoci|\\bprolonger?\\b|à échéance|[sl]a prolongation offerte/i", '/contract|negotiat|\\bextend|\\bextension\\b|\\bexpir/i'],
    ["/^Négociation/", '/^Negotiation/'], ["startsWith('Ballottage')", "startsWith('§Waivers')"], ["/ obtient /", '/ gets | acquires? /'], ["/embauche|choisit/", '/ signs | picks /'], ["/pour de bon/", '/for good/'],
    ["/région/.test(m.suj)", '/region/.test(m.suj)'], ["/veut parler/", '/wants to talk/'],
    ["/^(.+), (\\S+) : potentiel (\\S(?: à \\S)?) \\((.+)\\), rang (\\d+)(, encore peu vu)?\\.$/", '/^(.+), (\\S+): potential (\\S(?: to \\S)?) \\((.+)\\), ranked (\\d+)(, .+)?\\.$/'],
    ["e.nom.replace(/^Doctorat en médecine, (médecine )?/, (x, m) => m ? 'médecine ' : 'médecine, ')", 'e.nom'], ["e.plus.replace(/^Formation en /, '')", "e.plus.replace(/ training$/, '')"],
    [".replace('antage numérique', 'antage num.')", ''], ["n.replace('antage numérique', 'antage num.')", 'n'],
    ["`de ${aides.join(' et ')}`", "`§from ${aides.join(' and ')}`"],
    ["E.sv(x.s).toFixed(3).replace('0.', ',')", "E.sv(x.s).toFixed(3).replace(/^0/, '')"],
    ["fetch('index.html', { cache", "fetch('en.html', { cache"], ["`nouveautes.json?v=${v}`", "`en/nouveautes.json?v=${v}`"], ['href="confidentialite.html"', 'href="en/privacy.html"'],
  ],
  page: [
    ['href="manifest.webmanifest"', 'href="en/manifest.webmanifest"'],
    ['content="fr_CA"', 'content="en_US"'], ["'War Room : panne'", "'War Room: crash'"], ['`Ce que je faisais :', '`What I was doing:'], ["'Courriel prêt' : 'Limite atteinte'", "'Email ready' : 'Limit reached'"], ["'INCONNU'", "'UNKNOWN'"],
    ["content:'Demande : '", "content:'Asking: '"], ['script[src^="jeu.js"]', 'script[src^="en/jeu.js"]'],
  ],
};
// Les colonnes de statistiques : même code, autres abréviations
{ const T = { V: 'W', D: 'L', DP: 'OTL', B: 'G', BL: 'SO', TB: 'BLK', '3B': 'HAT', BPR: 'OTG', PIN: 'SHA', '%V': 'W%' }, l = require('fs').readFileSync(require('path').join(__dirname, '../src/ui.js'), 'utf8').split('\n');
  for (const x of l.filter(x => /^  const COLS_[PG] = |^    [pg]: \[\['(Points|Fiche)'/.test(x))) module.exports['ui.js'].push([x, x.replace(/'(V|D|DP|B|BL|TB|3B|BPR|PIN|%V)'(?=[,\]])/g, (_, a) => `'§${T[a]}'`)]); }
// Les notes de version : seulement les dernières, en anglais (outils/nouveautes-en.json)
{ const code = require('fs').readFileSync(require('path').join(__dirname, '../src/ui.js'), 'utf8'), d = code.indexOf('  const NOUVEAUTES = ['), f = code.indexOf('\n  ];', d) + 5;
  module.exports['ui.js'].push([code.slice(d, f), `  const NOUVEAUTES = ${JSON.stringify(require('./nouveautes-en.json').historique.map(([v, l]) => [v, l.map(x => '§' + x)]))};`]); }
// ,912 devient .912
for (const f of require('fs').readdirSync(require('path').join(__dirname, '../src')).filter(f => f.endsWith('.js'))) if (require('fs').readFileSync(require('path').join(__dirname, '../src', f), 'utf8').includes(',${String(Math.round(')) (module.exports[f] ||= []).push([',${String(Math.round(', '.${String(Math.round(']);
for (const f of ['draft_', 'news_']) delete module.exports[f];
module.exports['ui.js'] = module.exports['ui.js'].filter(([a]) => a !== "n.replace('antage numérique', 'antage num.')");
module.exports['ui.js'].push(["[['BP', 'BC', 'Diff', 'PTS']", "[['§GF', '§GA', '§Diff', '§PTS']"], ["[['Dom.', 'Étr.', '5 derniers']", "[['§Home', '§Away', '§Last 5']"],
  ["['', 'PJ', 'NOTE', 'B', 'A', 'PTS', '+/-', 'PUN', 'BAN', 'TG/PJ']", "['', '§GP', '§RTG', '§G', '§A', '§PTS', '+/-', '§PIM', '§PPG', '§TOI/G']"], ['return `<h2>Choix au repêchage</h2>', 'return `<h2>§Draft picks</h2>']);
module.exports['ui.js'].push([`'<p class="mut">Personne.</p>'`, `'<p class="mut">§None.</p>'`]);
module.exports['ui.js'].push(["? 'gaucher' : 'droitier'", "? '§lefty' : '§righty'"]);
module.exports['ui.js'].push(["p.p === 'D' ? 'D' + E.MAIN(p)", "p.p === 'D' ? (E.MAIN(p) === 'G' ? '§LD' : '§RD')"]);
module.exports['ui.js'].push(['>Fiche</button>', '>§Profile</button>']);
module.exports['ui.js'].push(["'Prol.': [x => pts45", "'§OT': [x => pts45"], ["'Serrés', 'Prol.']", "'§Close', '§OT']"], ["`${-n} D` : '-'", "`${-n} §L` : '-'"],
  ["'Buts en avantage': 'BAN', 'Buts gagnants': 'BG', Tirs: 'TIR', 'Temps de glace': 'TG', Punitions: 'PUN'", "'§Power-play goals': '§PPG', '§Game winners': '§GWG', '§Shots': '§S', '§Ice time': '§TOI', '§Penalties': '§PIM'"]);
(module.exports['room.js'] ||= []).push(['`à ${joueur.l}`', 'joueur.l']);
