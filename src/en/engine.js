/* Fabriqué par outils/anglais.js à partir de src/engine.js : ne pas modifier ici. */
/* Moteur de la ligue War Room : génération, matchs, calendrier, séries.
   Aucun accès à la page : tout passe par l'objet S (la partie), qui est du JSON simple. */
const E = (() => {
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const N = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2832 * R());
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const wpick = (a, w) => { const ws = a.map(w); let r = R() * ws.reduce((x, y) => x + y, 0); for (let i = 0; i < a.length; i++) if ((r -= ws[i]) <= 0) return a[i]; return a[a.length - 1]; };

  const SK = ['Shot', 'Pass', 'Stickhandling', 'Vision', 'Skating', 'Endurance', 'Strength', 'Hitting', 'Defensive play', 'Shot blocking', 'Faceoffs', 'Discipline', 'Compete level'];
  const GK = ['Reflexes', 'Positioning', 'Glove', 'Blocker', 'Rebound control', 'Consistency', 'Endurance'];
  // Écarts par rapport au talent de base, dans l'ordre de SK
  const ROLES = {
    F: {
      'Sniper': [3, 0, 1, 0, 1, 0, 0, -2, -2, -3, 0, 0, -2],
      'Playmaker': [-1, 3, 2, 3, 1, 0, -2, -3, -1, -3, 0, 1, -3],
      'Power forward': [2, 0, 0, 0, -1, 0, 3, 3, -1, -1, 0, -2, 2],
      'Two-way forward': [0, 0, 0, 1, 1, 1, 0, 0, 2, 0, 1, 1, -1],
      'Energy player': [-1, -2, -2, -1, 2, 2, 1, 3, 1, 1, 0, -2, 3],
      'Defensive specialist': [-2, -1, -2, 0, 0, 1, 1, 1, 4, 3, 2, 1, 0]
    },
    D: {
      'Offensive defenseman': [2, 3, 2, 2, 2, 0, -2, -2, -1, -2, 0, 0, -2],
      'Two-way defenseman': [0, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, -1],
      'Defensive defenseman': [-2, -1, -2, 0, 0, 1, 1, 1, 3, 3, 0, 1, 0],
      'Physical defenseman': [-1, -2, -2, -1, -1, 0, 3, 4, 1, 1, 0, -3, 4]
    },
    G: { 'Butterfly style': [0, 2, 0, 0, 1, 0, 0], 'Hybrid style': [0, 0, 0, 0, 0, 1, 1], 'Athletic style': [2, -2, 1, 1, -1, -1, 0] }
  };
  // Noms inventés par combinaison, selon la nationalité : [code, poids, prénoms, noms de famille]
  const NATIONS = {
    qc: ['CAN', 11, 'Alexis,Antoine,Cédric,Charles,David,Émile,Félix,Francis,Gabriel,Guillaume,Hugo,Jérémie,Justin,Louis,Mathis,Maxime,Olivier,Raphaël,Samuel,Xavier,Zachary,Mikaël', 'Arcand,Aubin,Beauregard,Bélair,Blanchette,Boisclair,Brisebois,Charlebois,Chartrand,Corriveau,Desrosiers,Dubuc,Dufresne,Falardeau,Gervais,Gingras,Hamelin,Joyal,Lachapelle,Lamontagne,Lussier,Mailloux,Fecteau,Lespérance,Tremblay,Gagnon,Roy,Côté,Bouchard,Gauthier,Morin,Lavoie,Fortin,Gagné,Ouellet,Pelletier,Bélanger,Lévesque,Bergeron,Leblanc,Paquette,Langlois,Desjardins,Dubé,Thibault,Lapointe,Poirier,Béliveau,Lessard,Charron,Dion,Nadeau,Lafrenière,Rochon,Hébert,Simard,Lemieux,Lachance,Girard,Bilodeau,Turcotte,Riopel,Marchand,Sauvé,Vézina,Cloutier,Bissonnette,Ménard,Boucher,Ducharme,Harvey,Labelle,Major,Renaud,Allaire,Amyot,Archambault,Asselin,Auclair,Audet,Ayotte,Barrette,Beaudoin,Beaulne,Bédard,Bellefeuille,Bellemare,Bernatchez,Berthiaume,Bérubé,Biron,Blouin,Boily,Boisvert,Bolduc,Boivin,Bourassa,Bourdages,Bourque,Brodeur,Brouillette,Brunelle,Bussières,Cadieux,Cadorette,Cantin,Caouette,Cardinal,Carignan,Champoux,Charette,Chouinard,Clermont,Cormier,Courchesne,Courtemanche,Cousineau,Crépeau,Cyr,Daigle,Dallaire,Daoust,Demers,Deschênes,Deslauriers,Desmarais,Desrochers,Dionne,Doucet,Doyon,Drolet,Drouin,Duchesne,Dufour,Dugas,Duguay,Dumais,Dumoulin,Dupéré,Duquette,Durocher,Dussault,Éthier,Favreau,Filion,Fiset,Fontaine,Forget,Frenette,Gaboury,Gadbois,Galarneau,Gariépy,Gélinas,Gendron,Giguère,Godin,Gosselin,Goulet,Grenier,Grondin,Guérette,Guilbault,Guimond,Houde,Huard,Hudon,Huot,Imbeault,Jalbert,Jobin,Jolicoeur,Jutras,Labonté,Labrecque,Labrie,Lacasse,Lacombe,Laflamme,Laforest,Laframboise,Lalonde,Laliberté,Lamarche,Lanctôt,Landry,Lanthier,Larocque,Larouche,Latulippe,Laurin,Lauzon,Laverdière,Leduc,Legault,Lépine,Letendre,Lortie,Magnan,Malenfant,Marcotte,Marcoux,Martel,Massicotte,Mercure,Michaud,Mongeau,Montpetit,Moreau,Morissette,Normand,Ouimet,Pagé,Papineau,Paradis,Paré,Parenteau,Patenaude,Pellerin,Perreault,Picard,Piché,Pineault,Plamondon,Plante,Plourde,Poitras,Poulin,Prévost,Primeau,Provencher,Quesnel,Quirion,Racicot,Racine,Rancourt,Raymond,Rhéaume,Richer,Robitaille,Rondeau,Rousselle,Sabourin,Savard,Savoie,Séguin,Sénécal,Sirois,Soucy,St-Amand,St-Cyr,St-Laurent,St-Onge,Surprenant,Talbot,Tanguay,Tardif,Tessier,Tétreault,Théberge,Thériault,Therrien,Toupin,Tourigny,Tousignant,Trépanier,Trottier,Trudeau,Trudel,Turgeon,Vachon,Vaillancourt,Valiquette,Verreault,Viau,Viens,Villeneuve,Vincent'],
    ca: ['CAN', 30, 'Liam,Carter,Brayden,Nolan,Tanner,Cole,Dawson,Riley,Mason,Kyle,Brett,Shane,Jordan,Connor,Tyson,Easton,Reid,Gavin,Logan,Ty,Keaton,Brody', 'MacKenzie,Sutherland,Kowalchuk,Fraser,Bergstrom,McAllister,Thiessen,Hollingsworth,Dunlop,Pruden,Wiebe,Carmichael,Lindgren,Radchuk,Osborne,Gillis,Penner,Kerr,Whitlock,Drummond,Sawatzky,Boyd,Langille,Hartwell,Campbell,Stewart,Hunter,Murray,Gillies,Ritchie,Bowman,Lowry,Barker,Sinclair,Hartley,Dyck,Reimer,Kostiuk,Olafson,Gordon,Hiebert,Brooks,Stamler,Cavanagh,Lundgren,Brewer,Wolfe,Harrow,Crowder,Pearce,Mitchell,Haigh,Carmody,Galloway,Pollock,Marsh,Dunbar,Teske,Nordstrom,Kenney,Ruddick,Whitehead,Yates,Lockhart,Forbes,Abernethy,Aldridge,Allanson,Amundson,Applegarth,Armitage,Ashworth,Atchison,Auld,Bagnall,Bainbridge,Balfour,Bannerman,Barclay,Baxendale,Beattie,Beckwith,Bellamy,Birchall,Blackwood,Blakely,Borden,Braithwaite,Brannigan,Bridgeman,Buchanan,Burgess,Burnett,Cairns,Calder,Callbeck,Cartwright,Chalmers,Chisholm,Clayworth,Cochrane,Colville,Comeau,Corrigan,Coulter,Craigie,Cranston,Crawley,Crosbie,Cruickshank,Dalgleish,Darrow,Dempster,Derksen,Dobson,Doerksen,Dolan,Drysdale,Duguid,Dyer,Eastman,Eckford,Edmonds,Elford,Ellsworth,Engen,Enns,Epp,Everts,Fairbairn,Falconer,Farquhar,Fenwick,Findlay,Finnie,Firth,Fitzhugh,Foley,Friesen,Froese,Funk,Galbraith,Garrick,Geddes,Gilchrist,Giesbrecht,Gladstone,Goertzen,Goodale,Gourlay,Grainger,Greenwood,Greer,Grierson,Guenther,Guthrie,Haldane,Halliday,Hanrahan,Harcourt,Hargrave,Harkness,Hastings,Hawryluk,Hayward,Heaslip,Hendry,Heppner,Hildebrand,Hnatiuk,Hollis,Holowaty,Honeyman,Hrycay,Huculak,Hutchings,Inglis,Ironside,Isbister,Jamieson,Janzen,Jardine,Jessop,Kaminski,Keddy,Kehler,Kendrick,Kilgour,Kinnaird,Kirkwood,Klassen,Klymchuk,Kozak,Krahn,Kroeker,Lachlan,Laidlaw,Lamont,Langford,Latimer,Lawlor,Leach,Leckie,Leitch,Lennox,Lesyk,Loewen,Lothian,Lytle,MacAulay,MacCallum,MacDougall,MacEachern,MacIsaac,MacLellan,MacPhail,MacQuarrie,Maitland,Malcolm,Manning,Mazur,McAdam,McBride,McCallum,McClure,McCrae,McDermid,McEwan,McFadden,McGarry,McGillivray,McInnis,McIntosh,McKellar,McKinnon,McLaren,McNair,McNaughton,McPhee,McTaggart,Melnyk,Menzies,Milburn,Moffat,Monkman,Muirhead,Neufeld,Nicholls,Nickel,Ogilvie,Oleksiuk,Orr,Paisley,Panchuk,Pankratz,Partridge,Patton,Peddie,Pennington,Peters,Petrie,Pickering,Plett,Porteous,Prentice,Purvis,Quigley,Radford,Rafuse,Ramsay,Redekop,Rempel,Renwick,Romaniuk,Rutherford,Sadler,Sangster,Sawchyn,Schellenberg,Selkirk,Semchuk,Shewchuk,Shields,Siemens,Skene,Slobodian,Snodgrass,Somerville,Spence,Stadnyk,Stanfield,Stefanyk,Stobbe,Storey,Strachan,Strang,Tait,Tattersall,Tkachyk,Toews,Topley,Trask,Tulloch,Unger,Urquhart,Voth,Waddell,Wainwright,Wakefield,Wardlaw,Warkentin,Wasylyk,Weir,Westgate,Whyte,Wilkie,Willms,Winslow,Woodley,Yaremko,Yeomans,Zacharias,Zelinski'],
    us: ['USA', 27, 'Jack,Tyler,Ryan,Matt,Brock,Cutter,Zach,Trevor,Casey,Dylan,Hunter,Blake,Austin,Cody,Chase,Luke,Owen,Brady,Jake,Tanner,Wyatt,Colin', 'Sullivan,Kowalski,Brennan,Halverson,Mercer,Donovan,Lindquist,Pratt,Vanderberg,Callahan,Novak,Ostrowski,Gallagher,Whitman,Reinholt,Delaney,Schaefer,Kincaid,Maguire,Thorsen,Bradshaw,Ferraro,Stanwick,Corbett,Brandt,Gustafson,Hughes,Keller,Lang,Madden,Mullaney,Nolan,Pinelli,Rourke,Tierney,Walsh,Yurcak,Zanetti,Bozak,Cumming,Donnelly,Fitzgerald,Gilroy,Halpern,Ingram,Kubiak,Lundquist,Morrow,Oakley,Quinn,Sheehan,Tobin,Upshaw,Vogel,Whalen,Wasserman,Bradley,Carlisle,Dietrich,Emery,Flynn,Rafferty,Sawyer,Strickland,Thornton,Ventura,Wexler,Abbott,Ackerman,Aldrich,Ambrose,Amato,Anselmo,Arneson,Atwater,Baldwin,Bancroft,Barlow,Barone,Beckett,Bellino,Benedetto,Bensen,Bianchi,Birkeland,Bishop,Blanchard,Boland,Boone,Bowden,Boylan,Brackett,Brannon,Bremer,Brickley,Broderick,Bruno,Buckley,Burbank,Burke,Cafferty,Calloway,Cantwell,Caputo,Carmine,Caruso,Cassidy,Castellano,Chadwick,Clancy,Clifford,Colburn,Colletti,Conklin,Connolly,Conroy,Costello,Coughlin,Cronin,Crowley,Cullen,Cunningham,Curtin,Czarnecki,Dahlberg,Dawes,DeAngelis,Decker,DeLuca,Dempsey,Devlin,DiMarco,Dombrowski,Doyle,Driscoll,Duffy,Dunleavy,Dwyer,Eckert,Egan,Ellingson,Erdmann,Fallon,Farnsworth,Farrell,Feeney,Felton,Finnegan,Fiorello,Fitzpatrick,Flaherty,Fogarty,Forsythe,Franzen,Frazier,Friedman,Gaffney,Garrity,Garvey,Gearhart,Geary,Genovese,Gentry,Gibbons,Gillespie,Glavin,Goodwin,Grabowski,Granger,Grasso,Grimaldi,Haberman,Hackett,Haggerty,Hallock,Halvorsen,Hammond,Hanlon,Hanley,Harrigan,Haverford,Hawthorne,Healy,Heffernan,Hegstrom,Hennessey,Hogan,Holbrook,Holcomb,Hovland,Hoyt,Huffman,Huntley,Iverson,Janowski,Jarvis,Jorgenson,Kaczmarek,Karlstad,Kasprzak,Kearney,Keating,Keegan,Kelleher,Kendall,Kenneally,Kerrigan,Kilbride,Kimball,Kirkpatrick,Knudson,Koenig,Kowalczyk,Kozlowski,Krause,Kruger,Lafferty,Lambrecht,Landis,Larkspur,Lathrop,Lawson,Leary,Lombardi,Lonergan,Loomis,Lorenzo,Lowell,Lundeen,Lynch,Mahoney,Malloy,Mancini,Mangan,Marchetti,Marino,Markham,Marston,Mazzeo,McCabe,McCarthy,McCormack,McDonough,McGrath,McGuire,McKenna,McManus,McNamara,McNulty,McShane,Merriman,Middleton,Monahan,Montague,Moran,Moretti,Moriarty,Mulcahy,Mulligan,Mulvaney,Murtagh,Napoli,Neary,Newcomb,Nichols,Nowicki,Nygaard,Ogden,Olmstead,Palermo,Palumbo,Parrish,Pawlak,Pellegrino,Perrault,Petrosky,Pomeroy,Prescott,Purcell,Radke,Ramsey,Randazzo,Reardon,Redmond,Regan,Reilly,Renner,Ricci,Riordan,Romano,Rooney,Rosenthal,Rossi,Ruggiero,Salvatore,Santoro,Savage,Scanlon,Schroeder,Schultz,Sexton,Shaughnessy,Shepard,Sikorski,Skelly,Slattery,Sorenson,Spaulding,Stafford,Stahl,Stockwell,Swanson,Sweeney,Sweetland,Szymanski,Talbott,Thorpe,Tillman,Torgerson,Tracy,Truesdale,Tuttle,Underhill,Vaccaro,Valentine,Vance,Wadsworth,Wagoner,Waldron,Wentworth,Westbrook,Whitaker,Whitcomb,Wilcox,Winthrop,Wisniewski,Wojcik,Woodard,Wyckoff,Zawacki,Zielinski'],
    se: ['SWE', 10.5, 'Erik,Anton,Linus,Oskar,Viktor,Rasmus,Filip,Elias,Hampus,Jonas,Albin,Nils,Axel,Ludvig,Gustav,Isak', 'Lindahl,Bergqvist,Ekström,Sandqvist,Holmberg,Nyström,Wallin,Sjöberg,Åkerlund,Dahlgren,Engvall,Strömberg,Hedlund,Norberg,Lundell,Sundin,Berglund,Sjöström,Eriksson,Johansson,Persson,Lundqvist,Holm,Ljungberg,Nyman,Rydén,Söderberg,Dahlin,Gustafsson,Björk,Åhlund,Kjellberg,Lindberg,Hellström,Öberg,Svensson,Mattsson,Rosén,Wikström,Edlund,Lindqvist,Carlsson,Brodin,Stenberg,Frykman,Abrahamsson,Ahlgren,Almqvist,Alm,Andersson,Asplund,Axelsson,Backman,Bengtsson,Berggren,Berglöf,Bergström,Björklund,Björkman,Blom,Blomqvist,Bodin,Bohlin,Borg,Boström,Brännström,Broberg,Burman,Byström,Claesson,Dahlström,Edström,Eklund,Ekman,Elfström,Eliasson,Engberg,Engström,Falk,Fagerberg,Fagerström,Forsman,Forslund,Fransson,Fredriksson,Friberg,Frisk,Granberg,Granqvist,Grönlund,Grönvall,Gunnarsson,Hagberg,Hagström,Hallberg,Hammar,Hansson,Hedberg,Hedin,Hellgren,Henriksson,Hermansson,Högberg,Höglund,Holmgren,Holmqvist,Hultgren,Håkansson,Isaksson,Israelsson,Jakobsson,Jansson,Jonasson,Jönsson,Karlberg,Kihlström,Klang,Källström,Lagerqvist,Leander,Lilja,Lindblad,Lindblom,Lindell,Lindmark,Lindroth,Lindskog,Lindström,Ljung,Löfgren,Löfström,Lövgren,Lundberg,Lundin,Lundmark,Lundström,Magnusson,Malmberg,Malmström,Melin,Moberg,Molin,Månsson,Nordin,Nordlund,Nordqvist,Norén,Norling,Olofsson,Olsson,Palm,Palmqvist,Ringström,Rosengren,Rosenqvist,Sandberg,Sandin,Sandell,Selander,Sjögren,Sjölund,Skoglund,Stenman,Ståhl,Strandberg,Ström,Sundberg,Sundström,Svedberg,Söderlund,Söderström,Thorén,Tingström,Törnqvist,Wahlberg,Wahlström,Westerlund,Westberg,Westman,Wiberg,Widell,Wiklund,Winberg,Zetterlund,Åberg,Åström,Ödman,Öhman,Österlund,Östlund,Östman'],
    fi: ['FIN', 5, 'Mikko,Juho,Aleksi,Eetu,Joonas,Teemu,Ville,Lauri,Niko,Sami,Antti,Kasper,Roope,Topi', 'Korhonen,Virtanen,Lahtinen,Niemelä,Heikkinen,Rantala,Mäkinen,Salminen,Kettunen,Peltonen,Hakala,Laaksonen,Ahonen,Jokinen,Saarinen,Koivisto,Kinnunen,Uusitalo,Pirttimäki,Hietanen,Ojala,Vainio,Sirén,Tuominen,Rautio,Laine,Nurmi,Eskola,Pulkkinen,Riikonen,Hämäläinen,Ruotsalainen,Aaltonen,Alanen,Anttila,Autio,Forsström,Haapala,Haapasalo,Halonen,Harju,Hautala,Heino,Helminen,Hiltunen,Hirvonen,Huttunen,Hyvönen,Hyvärinen,Ikonen,Jaakkola,Jalonen,Joensuu,Juntunen,Jääskeläinen,Kallio,Kangas,Karhu,Karjalainen,Karppinen,Kauppinen,Kemppainen,Keränen,Kiiskinen,Kokkonen,Kolehmainen,Komulainen,Kosonen,Koskela,Koskinen,Kuusisto,Kärkkäinen,Laakso,Lampinen,Lappalainen,Lehtinen,Lehto,Leinonen,Lepistö,Leppänen,Liimatainen,Lindroos,Lipponen,Luoma,Manninen,Mattila,Miettinen,Mikkola,Moilanen,Mustonen,Myllymäki,Mäkelä,Mäntylä,Nevalainen,Nieminen,Niskala,Nousiainen,Nykänen,Oksanen,Ollikainen,Paananen,Pajunen,Parviainen,Partanen,Pasanen,Pesonen,Pitkänen,Pohjola,Puolakka,Räisänen,Rajala,Rinne,Rissanen,Saastamoinen,Salo,Salmela,Savolainen,Seppälä,Sihvonen,Sillanpää,Suominen,Suutari,Takala,Tamminen,Tanskanen,Tiainen,Toivonen,Tolonen,Turunen,Tuovinen,Vartiainen,Vesterinen,Viitala,Vuorinen,Väisänen,Väyrynen,Ylönen,Ylitalo'],
    ru: ['RUS', 7, 'Ivan,Dmitri,Nikita,Kirill,Maxim,Artem,Yegor,Pavel,Andrei,Matvei,Daniil,Vasili', 'Volkov,Sokolov,Morozov,Orlov,Zaitsev,Belov,Karpov,Gusev,Tarasov,Vinogradov,Frolov,Komarov,Nesterov,Zhukov,Kuzmin,Lebedev,Smirnov,Petrov,Rudakov,Gromov,Medvedev,Fedorov,Shevchenko,Solovyov,Bogdanov,Kalinin,Ustinov,Pavlov,Rozanov,Chernov,Ilyin,Yakovlev,Seleznev,Gorbunov,Abramov,Agapov,Akimov,Aksyonov,Antipov,Arkhipov,Astakhov,Baranov,Belousov,Bezrukov,Biryukov,Blinov,Borisov,Bulgakov,Burmistrov,Chekhov,Cherkasov,Danilov,Davydov,Denisenko,Dolgov,Drozdov,Dyomin,Efimov,Eliseyev,Emelyanov,Ermakov,Filatov,Filippov,Fomin,Galkin,Gavrilov,Gerasimov,Golovin,Golubev,Goncharov,Gorshkov,Grachev,Gurov,Isakov,Kabanov,Kalashnikov,Kharitonov,Khokhlov,Kiselyov,Klimov,Kolesnikov,Kolosov,Kondratyev,Konovalov,Korolev,Koshelev,Kotov,Kravtsov,Krylov,Kryukov,Kudryashov,Kulikov,Lapin,Larin,Lavrentyev,Loginov,Lukin,Makarov,Maltsev,Markelov,Martynov,Maslov,Matveyev,Melnikov,Mironov,Mukhin,Nazarov,Nekrasov,Nikiforov,Nosov,Osipov,Ovchinnikov,Panfilov,Panov,Pankratov,Permyakov,Platonov,Polyakov,Ponomarev,Potapov,Rogov,Rodionov,Rybakov,Ryabov,Samoilov,Savin,Sazonov,Semyonov,Shilov,Shubin,Sidorov,Simonov,Sitnikov,Smolin,Sobolev,Stepanov,Strelkov,Sukhanov,Suvorov,Sychev,Terentyev,Tikhomirov,Titov,Trofimov,Tsvetkov,Uvarov,Vasnetsov,Vlasov,Vorobyov,Voronin,Yefremov,Yermolov,Yudin,Zakharov,Zhdanov,Zimin,Zotov,Zuev'],
    cz: ['CZE', 2.5, 'Tomáš,Jakub,Ondřej,Martin,David,Filip,Lukáš,Radek,Vojtěch,Michal,Adam,Matěj', 'Novotný,Svoboda,Dvořák,Černý,Procházka,Kučera,Veselý,Horák,Němec,Pokorný,Hájek,Král,Beneš,Kubát,Hrubý,Šimek,Malý,Staněk,Zeman,Bartoš,Fiala,Kolář,Tichý,Vávra,Ryšavý,Sedláček,Hanzal,Kadlec,Pavelka,Ondráček,Vondra,Adámek,Bárta,Bednář,Bílek,Blažek,Brabec,Burda,Bureš,Čapek,Čermák,Černohorský,Doležal,Doubek,Doubrava,Dušek,Fousek,Franc,Havlíček,Havránek,Holub,Hora,Hruška,Janda,Janoušek,Jelínek,Kašpar,Kolařík,Kopřiva,Kos,Kratochvíl,Kraus,Krejza,Křivánek,Krupa,Kubíček,Kubelka,Kvapil,Liška,Macháček,Mareš,Mašek,Matoušek,Moravec,Mráz,Musil,Navrátil,Nováček,Pavlík,Pecka,Pešek,Pospíšil,Přibyl,Říha,Rezek,Růžek,Schwarz,Skála,Slavík,Smetana,Souček,Soukup,Šafránek,Šebesta,Šindelář,Štěpánek,Švec,Tesař,Tománek,Trnka,Urban,Vacek,Vaněk,Vaníček,Vlček,Vlk,Zelenka,Zemánek,Žák,Žižka'],
    ch: ['SUI', 1.5, 'Nico,Timo,Kevin,Romain,Janis,Sven,Luca,Yannick,Dario', 'Ammann,Bühler,Fischbacher,Gerber,Zurbriggen,Kessler,Wyss,Fontana,Aebischer,Steiner,Schläpfer,Muller,Roth,Zimmermann,Brunner,Hürlimann,Lehmann,Baumann,Keller,Meier,Nussbaumer,Rüegg,Heim,Bättig,Frei,Rohrbach,Aeschlimann,Allemann,Amstutz,Bachmann,Baumgartner,Berchtold,Bischof,Blaser,Bollinger,Bucher,Caduff,Camenzind,Christen,Egli,Eichenberger,Engeler,Flückiger,Furrer,Gasser,Gisler,Graf,Grünenfelder,Hofstetter,Huwiler,Imhof,Isler,Jenni,Käser,Kälin,Kaufmann,Kunz,Leuenberger,Lüscher,Lüthi,Marti,Moosmann,Nägeli,Niederberger,Oberholzer,Odermatt,Ott,Pfister,Portmann,Ryser,Sager,Schaub,Schenk,Scherrer,Stalder,Stucki,Studer,Sutter,Tanner,Tobler,Von Allmen,Wenger,Wüthrich,Zaugg,Zumstein'],
    de: ['GER', 1, 'Moritz,Lukas,Leon,Tim,Jan,Florian,Niklas', 'Becker,Hoffmann,Wagner,Schreiber,Brandt,Vogel,Krämer,Sturm,Kreis,Braun,Schneider,Fischer,Richter,Lange,Hartmann,Strobl,Mayer,Kuhn,Ritter,Berger,Wolf,Koch,Schulz,Herrmann,Ackermann,Albrecht,Arnold,Böhm,Busch,Dietz,Ebert,Eichhorn,Engel,Fink,Fuchs,Götz,Haas,Heinrich,Hermann,Hirsch,Huth,Jäger,Kaiser,Keil,Kirsch,Köhler,Krüger,Lindner,Lorenz,Ludwig,Metzger,Möller,Neumann,Otto,Pfeiffer,Pohl,Reinhardt,Sauer,Schäfer,Scholz,Seidel,Stein,Thiel,Ullrich,Voigt,Walter,Weber,Winkler,Ziegler,Zimmer'],
    sk: ['SVK', 1, 'Juraj,Šimon,Marek,Samuel,Martin,Erik,Peter', 'Kováč,Horváth,Baláž,Molnár,Tóth,Šutor,Hudec,Gajdoš,Kuzma,Strba,Lenhart,Zelenak,Kopecký,Macko,Kubinec,Varga,Dzurilla,Kolesár,Svitek,Galo,Gabriel,Adamčík,Babiak,Balog,Bartko,Beňo,Bielik,Bystrický,Danko,Demko,Ďurica,Ďuriš,Fabian,Ferenc,Fedorko,Gregor,Hanák,Hlinka,Hrivnák,Ivančo,Kasala,Klimko,Kmeť,Kollár,Krajčír,Kučma,Lacko,Lukáč,Majerčík,Mihálik,Mišík,Oravec,Palko,Pavúk,Petráš,Rusnák,Sabol,Sloboda,Straka,Štefánik,Timko,Urbančok,Valach,Vrábel,Zajac,Žilka'],
    // Le reste du monde, environ 3 % de la ligue
    lv: ['LAT', .7, 'Rihards,Kristers,Artūrs,Elvis,Teodors,Uvis,Mārtiņš,Jānis,Edgars,Roberts,Raivis,Oskars', 'Bērziņš,Kalniņš,Ozoliņš,Liepiņš,Krūmiņš,Vītols,Ābele,Ozols,Zariņš,Siliņš,Kārkliņš,Rozītis,Zemgals,Upītis,Krūze,Vīksna,Bārda,Ābols,Dambis,Lapiņš,Āboliņš,Balodis,Briedis,Dreimanis,Eglītis,Freimanis,Grīnbergs,Jansons,Kronbergs,Lācis,Lūsis,Meļņiks,Pētersons,Priede,Skujiņš,Strazdiņš,Vanags,Zālītis,Zvirbulis,Āzis'],
    dk: ['DEN', .7, 'Mads,Frederik,Nikolaj,Oliver,Lars,Mikkel,Jonas,Emil,Rasmus,Simon,Kasper,Asger', 'Kjeldsen,Møller,Østergaard,Bruun,Toft,Vestergaard,Jensen,Hansen,Rasmussen,Nielsen,Poulsen,Christensen,Lund,Schmidt,Pedersen,Kristensen,Andersen,Larsen,Sørensen,Madsen,Holm,Kjær,Eriksen,Iversen,Christoffersen,Aagaard,Bjerregaard,Bach,Bertelsen,Dalgaard,Frandsen,Gregersen,Henriksen,Jespersen,Juhl,Kofoed,Laursen,Lauritsen,Lorentzen,Mortensen,Munk,Nørgaard,Petersen,Ravn,Riis,Skov,Thomsen,Winther'],
    at: ['AUT', .4, 'Marco,Vinzenz,David,Thimo,Benjamin,Lukas,Florian,Patrick,Raphael,Dominik,Tobias', 'Huber,Pichler,Steiner,Moser,Leitner,Gruber,Mayr,Wimmer,Hofer,Egger,Bauer,Schnabel,Rauch,Lercher,Wallner,Kainz,Hauser,Nemec,Pöck,Weiss,Grill,Kirchner,Reiter,Aigner,Brandstätter,Ebner,Eder,Fuchsberger,Haider,Hölzl,Kofler,Lackner,Lechner,Pfeifer,Plank,Posch,Reisinger,Schuster,Stadler,Strasser,Thaler,Unterberger,Winter'],
    no: ['NOR', .4, 'Emil,Mats,Tobias,Sondre,Håkon,Jonas,Kristian,Andreas,Martin,Sindre,Eirik', 'Haugen,Bakken,Solberg,Lunde,Strand,Dahl,Berg,Hansen,Aas,Moen,Nilsen,Vik,Nygård,Holmen,Rognmo,Stenersen,Solheim,Jakobsen,Berge,Sæther,Kvalvik,Ruud,Mikkelsen,Hetland,Aasen,Amundsen,Bjerke,Eide,Ellingsen,Fjeld,Gundersen,Hauge,Helland,Isaksen,Johansen,Knutsen,Lie,Myhre,Myklebust,Nordli,Paulsen,Rønning,Skaar,Tangen,Tveit,Ødegaard,Østby'],
    fr: ['FRA', .4, 'Alexandre,Stéphane,Pierre,Valentin,Hugo,Thomas,Julien,Nicolas,Mathieu,Antoine,Lucas,Baptiste,Romain,Théo,Clément', 'Perret,Guyot,Lecomte,Chauvet,Delorme,Aubert,Bertrand,Mercier,Fabre,Rouvière,Castan,Vidal,Roux,Teissier,Gasparini,Imbert,Lacroix,Garnier,Rousseau,Faure,Mallet,Bonnet,Giraud,Renaud,Benoît,Marchal,Gautier,Chevalier,Vasseur,Serres,Combes,Rigaud,Pujol,Salvat,Bastide,Alzieu'],
    by: ['BLR', .4, 'Egor,Aliaksei,Ilya,Yahor,Vladislav,Dzmitry,Pavel,Siarhei,Andrei,Mikita', 'Hrytsuk,Zhuk,Shostak,Baranau,Lisouski,Kovalenka,Sakalouski,Mikhalevich,Yurevich,Kasperovich,Hrynevich,Kazlou,Pilipenka,Savitski,Lukashevich,Ivanou,Sokalau,Boika,Kuzmich,Dzyanisau,Astapenka,Bandarenka,Bialou,Dubrouski,Hancharou,Harbachou,Haurylau,Kamarou,Karalenka,Klimovich,Krauchanka,Makarevich,Marozau,Navitski,Panamarenka,Rusakovich,Shyshko,Stankevich,Varabei,Zhdanovich'],
  };
  const PAYS = { CAN: 'Canada', USA: 'United States', SWE: 'Sweden', FIN: 'Finland', RUS: 'Russia', CZE: 'Czechia', SUI: 'Switzerland', GER: 'Germany', SVK: 'Slovakia', LAT: 'Latvia', DEN: 'Denmark', AUT: 'Austria', NOR: 'Norway', FRA: 'France', BLR: 'Belarus' };
  // Des combinaisons à ne jamais tirer : ce sont de vrais joueurs, ou presque, et des gens connus
  const VRAIS = new Set('Alexis Lafrenière,Samuel Girard,Cédric Paquette,Louis Leblanc,Xavier Ouellet,Raphaël Lavoie,Jérémie Poirier,Émile Poirier,Guillaume Brisebois,Samuel Morin,Olivier Roy,Maxime Ouellet,Félix Girard,Samuel Harvey,Brett Murray,Brett Ritchie,Shane Gillis,Jack Hughes,Luke Hughes,Ryan Hughes,Tyler Bozak,Casey Fitzgerald,Ryan Fitzgerald,Jack Quinn,Ryan Callahan,Tyler Madden,Matt Gilroy,Owen Nolan,Matt Donovan,Ryan Walsh,Erik Gustafsson,Filip Gustafsson,Jonas Gustafsson,Erik Carlsson,Nils Lundqvist,Rasmus Dahlin,Anton Lundell,Jonas Brodin,Isak Rosén,Anton Johansson,Filip Johansson,Viktor Persson,Ville Peltonen,Antti Laaksonen,Teemu Pulkkinen,Ville Sirén,Topi Niemelä,Dmitri Orlov,Nikita Gusev,Daniil Tarasov,Nikita Nesterov,Nikita Zaitsev,Yegor Zaitsev,Yegor Sokolov,Ivan Morozov,Kirill Petrov,Daniil Medvedev,Dmitri Medvedev,Nikita Medvedev,Andrei Shevchenko,Martin Hanzal,Radek Dvořák,Filip Král,Ondřej Němec,Martin Ryšavý,Timo Meier,Frederik Andersen,Francis Lessard,Francis Bélanger,Gabriel Gagné,Charles Hudon,David Savard,Gabriel Bourque,Louis Robitaille,Maxime Talbot,Olivier Nadeau,Olivier Archambault,Olivier Magnan,Raphaël Bussières,Samuel Poulin,Samuel Houde,Samuel Savoie,Zachary Bolduc,Justin Trudeau,Justin Bourque,Justin Fontaine,Alexis Gendron,Francis Paré,Olivier Labelle,Jordan Spence,Jordan Hendry,Tyson Kozak,Tyson Strachan,Kyle McLaren,Liam Stewart,Dawson Mercer,Matt Bradley,Matt Cullen,Matt Hackett,Jack Dempsey,Jack Lynch,Jack Egan,Zach Redmond,Hunter Shepard,Jake McCabe,Jake Middleton,Luke Burbank,Colin Farrell,Ty Conklin,Erik Brännström,Anton Wahlberg,Linus Öberg,Linus Eriksson,Linus Sandin,Linus Lindström,Viktor Söderström,Oskar Lindblom,Viktor Svedberg,Viktor Eklund,Rasmus Andersson,Rasmus Sandin,Rasmus Asplund,Rasmus Bergqvist,Filip Westerlund,Filip Lindberg,Filip Sandberg,Filip Berglund,Jonas Johansson,Jonas Andersson,Jonas Höglund,Jonas Bergqvist,Jonas Björkman,Erik Andersson,Albin Eriksson,Nils Ekman,Ludvig Jansson,Gustav Lindström,Gustav Olofsson,Mikko Koskinen,Mikko Kokkonen,Mikko Luoma,Mikko Mäkelä,Mikko Hirvonen,Aleksi Mustonen,Joonas Kemppainen,Ville Nieminen,Niko Mikkola,Sami Salo,Sami Lepistö,Antti Miettinen,Juho Keränen,Ivan Vorobyov,Dmitri Kulikov,Dmitri Kalinin,Dmitri Mironov,Dmitri Ovchinnikov,Dmitri Sychev,Nikita Filatov,Kirill Kabanov,Kirill Semyonov,Maxim Kondratyev,Maxim Goncharov,Maxim Zhukov,Yegor Sidorov,Yegor Yakovlev,Pavel Vorobyov,Andrei Mironov,Andrei Nazarov,Andrei Makarov,Vasili Ponomarev,Martin Procházka,David Musil,David Moravec,Lukáš Kašpar,Radek Štěpánek,Adam Musil,Adam Svoboda,Sven Ryser,Sven Leuenberger,Dario Rohrbach,Jan Ullrich,Florian Busch,Jānis Kalniņš,Simon Kjær,Mads Christensen,Mikkel Hansen,Martin Ødegaard'.split(','));
  // Donne un nom et un pays au joueur ; `parmi` restreint les réservoirs (dépistage par région)
  const LETTRES = 'JMPADLRCSTEBGNHFVKW';
  const initiale = (f, l, used) => { for (const x of LETTRES) if (!used.has(`=${f} ${x}. ${l}`)) return `${f} ${x}.`; return f; };
  // Les parties déjà commencées : les homonymes reçoivent une initiale, le plus connu garde son nom
  function distinguer(P) {
    const rang = p => (p.t >= 0 ? 3000 : p.t === -4 ? 2000 : p.t === -2 ? 0 : 1000) + (p.a ? p.a.reduce((s, x) => s + x, 0) : 0);
    const vus = new Map();
    for (const p of P) { const k = `${p.f} ${p.l}`; vus.has(k) ? vus.get(k).push(p) : vus.set(k, [p]); }
    const pris_ = new Set([...vus.keys()].map(k => `=${k}`));
    for (const l of vus.values()) if (l.length > 1) for (const p of l.sort((a, b) => rang(b) - rang(a) || a.i - b.i).slice(1)) { p.f = initiale(p.f, p.l, pris_); pris_.add(`=${p.f} ${p.l}`); }
  }
  function nommer(p, used, parmi) {
    const [code, , prenoms, familles] = NATIONS[wpick(parmi || Object.keys(NATIONS), k => NATIONS[k][1])], P1 = prenoms.split(','), P2 = familles.split(',');
    let f, l; let essais = 0; // après bien des essais, un homonyme vaut mieux qu'une recherche sans fin
    // Un nom de famille reste dans un seul pays : deux homonymes peuvent ainsi être parents
    const ailleurs = () => used.has('@' + l) && !used.has(`@${l}|${code}`);
    // On garde le nom de famille le moins porté parmi une quarantaine de tirages : les homonymes restent rares et bien répartis
    const n9 = used.n ||= new Map(); let choix = null, porte = Infinity;
    for (let bons = 0; essais < 200 && bons < 40 && porte; essais++) {
      f = pick(P1); l = pick(P2); if (VRAIS.has(`${f} ${l}`) || used.has(l + f[0]) || ailleurs()) continue;
      bons++; const n = n9.get(l) || 0; if (n < porte) { porte = n; choix = [f, l]; }
    }
    if (choix) [f, l] = choix;
    // Réservoir épuisé : au moins le nom complet reste unique, quitte à ajouter une initiale
    for (let n = 0; (used.has(`=${f} ${l}`) || VRAIS.has(`${f} ${l}`)) && n < 200; n++) { f = pick(P1); l = pick(P2); }
    if (used.has(`=${f} ${l}`)) f = initiale(f, l, used);
    used.add(l + f[0]); used.add('@' + l); used.add(`@${l}|${code}`); used.add(`=${f} ${l}`); n9.set(l, (n9.get(l) || 0) + 1);
    p.f = f; p.l = l; p.pays = code;
    return p;
  }

  // Les noms déjà pris dans une ligue, pour en tirer de nouveaux
  const pris = P => {
    const s = new Set(); s.n = new Map();
    for (const p of P) { s.add(p.l + p.f[0]).add('@' + p.l).add(`@${p.l}|${p.pays}`).add(`=${p.f} ${p.l}`); if (p.t !== -2) s.n.set(p.l, (s.n.get(p.l) || 0) + 1); }
    return s;
  };
  // La réserve d'où vient un nom : un Québécois et un Albertain ont le même pays, pas les mêmes noms
  const bassin = p => Object.keys(NATIONS).find(k => NATIONS[k][0] === p.pays && `,${NATIONS[k][3]},`.includes(`,${p.l},`));
  // Une ligue neuve a ses familles : une douzaine de paires de frères, la moitié dans le même club
  function semerFreres(S) {
    const l = S.P.filter(p => p.t >= 0), noms = new Set(l.map(p => `${p.f} ${p.l}`));
    for (let n = 0, g = 0; n < 12 && g < 600; g++) {
      const a = pick(l), b = pick(l);
      if (a === b || (a.t === b.t) !== n % 2 < 1 || bassin(a) !== bassin(b) || Math.abs(a.age - b.age) > 7 || a.l === b.l || a.f[0] === b.f[0] || a.frere !== undefined || b.frere !== undefined || VRAIS.has(`${b.f} ${a.l}`) || noms.has(`${b.f} ${a.l}`)) continue;
      b.l = a.l; jumeler(a, b); n++;
    }
  }
  /* Les parties commencées avec la petite réserve de noms : jusqu'à quinze joueurs portaient le même. Une seule fois,
     les moins connus changent de nom de famille. Ne bougent pas : les vedettes, mes joueurs, mes espoirs, mes suivis, les frères, les
     retraités et tous ceux que le journal ou le courrier nomment déjà. p.og garde l'ancien nom : les tirages faits à
     partir du nom (habiletés, caractère) restent les mêmes. */
  const MEME = [2, 3]; // au plus deux homonymes dans la grande ligue, trois en tout
  function varier(S) {
    S.noms = 1; const actifs = S.P.filter(p => p.t !== -2 && p.f && p.l), parNom = new Map();
    for (const p of actifs) parNom.has(p.l) ? parNom.get(p.l).push(p) : parNom.set(p.l, [p]);
    if (![...parNom.values()].some(l => l.length > MEME[0])) return;
    const textes = [], lire = o => { if (typeof o === 'string') { if (o.length > 6) textes.push(o); } else if (o && typeof o === 'object') for (const k in o) lire(o[k]); };
    lire(S); const tout = textes.join('\n');
    const gardes = new Set([...(S.suivis || []), ...S.P.slice(0, 8).map(p => p.i)]);
    const fixe = p => gardes.has(p.i) || p.t >= 0 && ovr(p) >= 80 || p.frere !== undefined || mien(p, S) || tout.includes(`${p.f} ${p.l}`);
    const rang = p => (p.t >= 0 ? 3000 : p.t === -4 ? 2000 : 1000) + p.a.reduce((s, x) => s + x, 0) / p.a.length;
    const used = pris(S.P), de = {}; for (const k in NATIONS) (de[NATIONS[k][0]] ||= []).push([k, NATIONS[k][3].split(',')]);
    for (const l of [...parNom.values()]) {
      const f = new Map(l.map(p => [p, fixe(p)])); let grande = 0, total = 0;
      for (const p of l) if (f.get(p)) { total++; if (p.t >= 0) grande++; }
      for (const p of l.filter(p => !f.get(p)).sort((a, b) => rang(b) - rang(a) || a.i - b.i)) {
        if (total < MEME[1] && (p.t < 0 || grande < MEME[0])) { total++; if (p.t >= 0) grande++; continue; }
        const r = de[p.pays]; if (!r) continue;
        // Même origine que son ancien nom : un Tremblay ne devient pas un Kowalchuk
        const res = (r.find(x => x[1].includes(p.l)) || r[0])[1]; let h = Math.floor((graine(p, 97) + 1) / 2 * res.length), neuf = null, mieux = Infinity;
        for (let n = 0; n < res.length && mieux; n++) {
          const x = res[(h + n) % res.length], c = used.n.get(x) || 0;
          if (c >= mieux || VRAIS.has(`${p.f} ${x}`) || used.has(x + p.f[0]) || used.has('@' + x) && !used.has(`@${x}|${p.pays}`)) continue;
          mieux = c; neuf = x;
        }
        if (!neuf || mieux >= MEME[0]) continue;
        used.n.set(p.l, used.n.get(p.l) - 1); used.n.set(neuf, mieux + 1);
        p.og = p.l; p.l = neuf; used.add(neuf + p.f[0]).add('@' + neuf).add(`@${neuf}|${p.pays}`).add(`=${p.f} ${neuf}`);
      }
    }
  }
  /* Les frères : p.frere pointe vers l'autre. Ils ont le même nom et le même pays. */
  const jumeler = (a, b) => { b.pays = a.pays; a.frere = b.i; b.frere = a.i; };
  // Dans un même club, deux homonymes partagent leur pays ; proches en âge, ce sont des frères
  function lierFreres(S) {
    const vus = new Map();
    for (const p of [...S.P].sort((a, b) => ovr(b) - ovr(a))) {
      if (p.t < 0) continue;
      const cle = `${p.t}|${p.l}`, a = vus.get(cle);
      if (!a) { vus.set(cle, p); continue; }
      p.pays = a.pays;
      if (a.frere === undefined && p.frere === undefined && Math.abs(a.age - p.age) <= 9) jumeler(a, p);
    }
    S.freres = 1;
  }

  /* ---------- Ligue à plusieurs DG ----------
     Le monde est commun ; chaque DG humain garde son bureau. S.me désigne le bureau ouvert, les
     autres attendent dans S.bureaux. Sans S.ligue, il n'y a qu'un humain : rien ne change. */
  const BUREAU = ['vision', 'visionB', 'visionPromis', 'rival', 'rivalFin', 'rivalSer', 'poste', 'posteVu', 'posteAn', 'fin', 'fveut', 'finVu', 'coupe', 'retr', 'suivi', 'labo', 'laboFait', 'nego9', 'varies', 'unes', 'vie', 'micro', 'dossiers', 'credit', 'bruits', 'dernBruit', 'dementis', 'piste', 'causes', 'rapL', 'alertesBal', 'dernBal', 'offres', 'bilanMi', 'vuPause', 'nOffre', 'confiance', 'promesses', 'conf', 'majeurs', 'art', 'nArt', 'news', 'fil', 'nFil', 'dernFil', 'fans', 'capitaine', 'chim', 'prat', 'bloc', 'blocChoix', 'reput', 'reputFil', 'reac', 'reacVues', 'camp', 'agents', 'adjoints', 'capAn', 'suivis', 'retro', 'confVues', 'entVues', 'riv', 'chandails', 'candidats', 'vus', 'apres', 'evt', 'dernEvt', 'org', 'objAn', 'obj', 'bilan', 'bilanFait', 'demande', 'demandeAn', 'bilanDemande', 'passe', 'serments', 'journal', 'chron', 'chronGenre', 'dose', 'nopop', 'nego', 'gap', 'lah', 'dep', 'scouts', 'libresDep', 'suivis', 'mail', 'courrier', 'dgs', 'hostiles', 'trois', 'regain', 'congedie', 'gala', 'visite', 'visiteType', 'conv', 'memoire', 'appelsDg', 'appelsPresse', 'ete', 'avantS', 'mouv', 'semaine', 'semMem', 'semFaites', 'debatsVus', 'chambre', 'rapport', 'mentorat', 'hommage', 'revu9', 'rentree'];
  const humains = S => S.ligue ? S.ligue.humains : [S.me];
  const humain = (S, t) => humains(S).includes(t);
  function prendre(S, t) {
    if (t === S.me || !S.ligue) return;
    const garde = {}, vu = {};
    for (const k of BUREAU) if (k in S) { garde[k] = S[k]; delete S[k]; }
    // Ce que mes dépisteurs ont vu des espoirs m'appartient aussi
    for (const i of S.classe || []) if (S.P[i]?.vu) vu[i] = S.P[i].vu;
    S.bureaux[S.me] = { ...garde, vuEspoirs: vu };
    const { vuEspoirs = {}, ...bureau } = S.bureaux[t] || {};
    delete S.bureaux[t];
    for (const i of S.classe || []) if (S.P[i]) S.P[i].vu = vuEspoirs[i] || 0;
    Object.assign(S, bureau); S.me = t;
  }
  // Exécute f dans le bureau du club t, s'il est dirigé par un humain
  function chez(S, t, f) {
    if (!humain(S, t)) return undefined;
    const moi = S.me; prendre(S, t);
    try { return f(); } finally { prendre(S, moi); }
  }

  // La ligue : deux associations de deux divisions de huit clubs
  const DIVISIONS = ['Atlantic', 'Metropolitan', 'Central', 'Pacific'], ASSOCIATIONS = ['East', 'West'];
  const EMBLEMES = ['owl', 'tram', 'ship', 'wind', 'anvil', 'claw', 'gannet', 'beaver'];
  // ville, surnom, abréviation, couleurs, latitude, longitude, fuseau, marché, aréna, places, club-école, directeur général
  const TEAMS = [
    ['Toronto', 'Night Owls', 'TOR', '#0c4f57', '#ffb14a', 43.65, -79.38, 0, 1.4, 'Harbourfront Centre', 18800, 'Mississauga Talons', 'Gordon Blake'],
    ['Montreal', 'Metros', 'MTL', '#a3202b', '#f7ead0', 45.5, -73.57, 0, 1.5, 'Centre Saint-Laurent', 21100, 'Laval Comets', 'Sylvie Gagnon'],
    ['Boston', 'Clippers', 'BOS', '#006f9e', '#ffffff', 42.36, -71.06, 0, 1.3, 'Harbor Garden', 17900, 'Providence Anchors', 'Patrick Doyle'],
    ['Buffalo', 'Blizzards', 'BUF', '#14376b', '#ffcf5c', 42.89, -78.88, 0, 1.1, 'Niagara Center', 19000, 'Rochester Gulls', 'Frank Wojcik'],
    ['Detroit', 'Ironclads', 'DET', '#8c1c24', '#e8e8e8', 42.33, -83.05, 0, 1.3, 'Motor City Arena', 19500, 'Grand Rapids Rivets', 'Rick Vander'],
    ['Miami', 'Flamingos', 'MIA', '#0b5c7a', '#ffb59e', 25.76, -80.19, 0, 0.8, 'Biscayne Center', 19200, 'Charlotte Herons', 'Elena Cruz'],
    ['Ottawa', 'Rapids', 'OTT', '#7a1f2b', '#d9b26a', 45.42, -75.7, 0, 1.1, 'Rapids Centre', 18600, 'Belleville Loggers', 'Luc Charette'],
    ['Tampa Bay', 'Makos', 'TBB', '#1d2f6f', '#7fd4e8', 27.95, -82.46, 0, 0.9, 'Gulf Arena', 19100, 'Syracuse Reefs', 'Dana Ortiz'],
    ['Pittsburgh', 'Forge', 'PIT', '#2b2b30', '#ff7a33', 40.44, -80.0, 0, 1.0, 'Three Rivers Center', 18400, 'Wheeling Anvils', 'Dan Kowalski'],
    ['Carolina', 'Cyclones', 'CAR', '#b01e2e', '#c9ced6', 35.78, -78.64, 0, 0.9, 'Triangle Arena', 18700, 'Greensboro Gusts', 'Beth Harlan'],
    ['Columbus', 'Pioneers', 'COL', '#12355b', '#e0a458', 39.96, -83.0, 0, 0.9, 'Pioneer Hall', 18100, 'Cleveland Wagons', 'Tom Reinhart'],
    ['New Jersey', 'Sentinels', 'NJS', '#1f1f1f', '#d7263d', 40.73, -74.17, 0, 1.0, 'Meadow Center', 18200, 'Utica Watchmen', 'Sal Ferraro'],
    ['Long Island', 'Breakers', 'LIB', '#00539b', '#f47a38', 40.72, -73.59, 0, 1.0, 'Shoreline Coliseum', 17200, 'Bridgeport Buoys', 'Kevin Walsh'],
    ['New York', 'Monarchs', 'NYM', '#0f3b8c', '#e63946', 40.75, -73.99, 0, 1.4, 'Monarch Garden', 18000, 'Hartford Regents', 'Joan Kessler'],
    ['Philadelphia', 'Founders', 'PHI', '#d35400', '#111111', 39.95, -75.17, 0, 1.2, 'Liberty Center', 19500, 'Allentown Bells', 'Pete Gallagher'],
    ['Washington', 'Monuments', 'WAS', '#9b1b30', '#1b2a4a', 38.91, -77.04, 0, 1.1, 'Capital Arena', 18500, 'Hershey Columns', 'Andre Whitman'],
    ['Chicago', 'Gales', 'CHI', '#1b3f9c', '#bfe3ff', 41.88, -87.63, -1, 1.3, 'Lakeshore Arena', 19700, 'Rockford Squalls', 'Mike Brennan'],
    ['Denver', 'Timberclaws', 'DEN', '#5a3417', '#ffd27a', 39.74, -104.99, -2, 0.9, 'Mile High Center', 18000, 'Loveland Trappers', 'Lars Petersen'],
    ['Dallas', 'Outlaws', 'DAL', '#006341', '#c0c6cc', 32.78, -96.8, -1, 1.0, 'Lone Star Center', 18500, 'Austin Drovers', 'Clay Morrow'],
    ['Minnesota', 'Voyageurs', 'MIN', '#154734', '#eaaa00', 44.95, -93.09, -1, 1.2, 'Portage Center', 18300, 'Des Moines Paddlers', 'Ingrid Solberg'],
    ['Nashville', 'Troubadours', 'NAS', '#f2a900', '#041e42', 36.16, -86.78, -1, 0.9, 'Broadway Arena', 17100, 'Milwaukee Minstrels', 'Wade Tucker'],
    ['St. Louis', 'Arches', 'STL', '#002f87', '#fcb514', 38.63, -90.2, -1, 1.0, 'Gateway Center', 18000, 'Springfield Keystones', 'Neil Brandt'],
    ['Utah', 'Summits', 'UTA', '#2e5c8a', '#e9f1f7', 40.76, -111.89, -2, 0.9, 'Wasatch Arena', 17000, 'Tucson Ridgebacks', 'Marcy Young'],
    ['Winnipeg', 'Bisons', 'WPG', '#0a2240', '#8ec9e8', 49.9, -97.14, -1, 1.2, 'Prairie Centre', 15300, 'Manitoba Calves', 'Harv Friesen'],
    ['Anaheim', 'Condors', 'ANA', '#3b3b3b', '#f4772e', 33.84, -117.91, -3, 0.8, 'Orange Center', 17100, 'San Diego Fledglings', 'Rosa Delgado'],
    ['Calgary', 'Chinooks', 'CGY', '#c8102e', '#f1be48', 51.04, -114.07, -2, 1.2, 'Chinook Saddle', 19200, 'Red Deer Warmwinds', 'Cal Redford'],
    ['Edmonton', 'Beavers', 'EDM', '#1f5b34', '#f3d9ae', 53.55, -113.49, -2, 1.1, 'River Valley Arena', 18300, 'Bakersfield Lodge', 'Erin Tanaka'],
    ['Los Angeles', 'Comets', 'LAC', '#1a1a2e', '#b497e7', 34.05, -118.24, -3, 1.0, 'Skylight Center', 18200, 'Ontario Sparks', 'Marc Sullivan'],
    ['San Jose', 'Orcas', 'SJO', '#006d75', '#ffffff', 37.34, -121.89, -3, 0.9, 'South Bay Tank', 17500, 'Stockton Fins', 'Priya Nair'],
    ['Seattle', 'Evergreens', 'SEA', '#0b3d2e', '#9fd8cb', 47.61, -122.33, -3, 1.1, 'Emerald Arena', 17900, 'Coachella Cedars', 'Owen Takeda'],
    ['Vancouver', 'Tides', 'VAN', '#4a2a73', '#ffe08a', 49.28, -123.12, -3, 1.1, 'Tidewater Centre', 18900, 'Abbotsford Herons', 'Hal Nakamura'],
    ['Vegas', 'Scorpions', 'VGS', '#3a2a14', '#d4b26a', 36.17, -115.14, -3, 1.0, 'Mirage Fortress', 17600, 'Henderson Stingers', 'Vince Romano']
  ].map(([city, nick, ab, c1, c2, lat, lon, tz, mf, arena, places, ecole, dg], i) => ({ city, nick, ab, c1, c2, lat, lon, tz, mf, arena, places, ecole, dg, div: i >> 3, conf: i >> 4, em: EMBLEMES[i % 8] }));

  /* ---------- Joueurs ---------- */
  const WF = [.17, .16, .13, .11, .13, .04, .06, .05, .12, .03, 0, 0, 0], WD = [.08, .13, .08, .09, .13, .05, .09, .07, .2, .08, 0, 0, 0], WG = [.26, .26, .13, .11, .13, .11, 0];
  const raw = p => { const w = p.p === 'G' ? WG : p.p === 'D' ? WD : WF; return p.a.reduce((s, x, i) => s + x * w[i], 0) / w.reduce((x, y) => x + y, 0); };
  /* ---------- Habiletés détaillées ---------- */
  // Calculées à partir des attributs : rien de plus à sauvegarder, et dans un même groupe les écarts s'annulent (la valeur du joueur ne bouge pas)
  // [clé, nom, attribut parent]
  const HAB = {
    patineur: [
      ['Skating', [['vit', 'Speed', 4], ['acc', 'Acceleration', 4], ['agi', 'Agility', 4], ['equ', 'Balance', 4], ['end', 'Endurance', 5]]],
      ['Shot', [['ppr', 'Wrist shot accuracy', 0], ['ppu', 'Wrist shot power', 0], ['fpr', 'Slap shot accuracy', 0], ['fpu', 'Slap shot power', 0]]],
      ['Hands', [['pas', 'Pass', 1], ['vis', 'Vision', 3], ['con', 'Puck control', 2], ['fei', 'Dekes', 2], ['coo', 'Hand-eye', 2]]],
      ['Defense', [['pos', 'Positioning', 8], ['bat', 'Stick', 8], ['blo', 'Shot blocking', 9], ['mej', 'Faceoffs', 10]]],
      ['Physical and mental', [['for', 'Strength', 6], ['ech', 'Hitting', 7], ['dur', 'Durability', null], ['sfr', 'Composure', null], ['com', 'Compete level', 12], ['dis', 'Discipline', 11]]],
    ],
    gardien: [
      ['Saves', [['ref', 'Reflexes', 0], ['lat', 'Lateral movement', 0], ['ang', 'Angles', 1], ['pla', 'Positioning', 1]]],
      ['Equipment', [['mit', 'Glove', 2], ['bou', 'Blocker and pads', 3]]],
      ['Game', [['reb', 'Rebound control', 4], ['rel', 'Puck handling', 4], ['cst', 'Consistency', 5], ['end', 'Endurance', 6]]],
      ['Mental and health', [['sfr', 'Composure', null], ['dur', 'Durability', null]]],
    ],
  };
  const PARENT = {}; for (const [type, familles] of Object.entries(HAB)) PARENT[type] = familles.flatMap(f => f[1]);
  const graine = (p, n) => { let h = 2166136261; for (const c of `${p.f} ${p.og || p.l} ${p.pays} ${p.p === 'LW' ? 'AG' : p.p === 'RW' ? 'AD' : p.p} ${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h >>> 0) % 2001) / 1000 - 1; };
  // Style : les défenseurs ont le frappé, les attaquants le poignet ; les jeunes la vitesse, les vétérans l'équilibre
  const penchant = (p, k) => (p.p === 'D' ? { fpr: 3, fpu: 4, ppr: -4, ppu: -3 } : p.p === 'G' ? {} : { ppr: 2, ppu: 1, fpr: -1, fpu: -2 })[k] + 0 || (p.age < 24 ? { vit: 3, acc: 2, equ: -3 } : p.age > 31 ? { vit: -3, acc: -3, equ: 3 } : {})[k] || 0;
  const cache9 = new WeakMap();
  function ecarts(p) {
    const cle = `${p.p}${p.age}${p.l}`; let c = cache9.get(p);
    if (c?.cle === cle) return c;
    c = { cle }; const liste = PARENT[p.p === 'G' ? 'gardien' : 'patineur'];
    liste.forEach(([k, , a], n) => { c[k] = a === null ? graine(p, n) * 15 : graine(p, n) * 7 + penchant(p, k); });
    for (const a of new Set(liste.map(x => x[2]))) { if (a === null) continue; const g = liste.filter(x => x[2] === a).map(x => x[0]), m = g.reduce((t, k) => t + c[k], 0) / g.length; g.forEach(k => c[k] -= m); }
    cache9.set(p, c); return c;
  }
  // Cote sur 99 d'une habileté détaillée (70 de base pour celles qui n'ont pas d'attribut parent)
  const hab = (p, k) => { const x = PARENT[p.p === 'G' ? 'gardien' : 'patineur'].find(x => x[0] === k); return Math.round(clamp((x[2] === null ? 70 : 36 + p.a[x[2]] * 3.1) + ecarts(p)[k], 25, 99)); };
  // Le style écrit sur la fiche : ses deux habiletés qui ressortent le plus
  const STYLES = { vit: 'Fast skater', acc: 'Explosive skater', agi: 'Agile skater', equ: 'Strong on his skates', end: 'Tireless engine', ppr: 'Elite shooter', ppu: 'Heavy wrister', fpr: 'Accurate slapper', fpu: 'Cannon of a shot', pas: 'Passer', vis: 'Sees the ice', con: 'Silky hands', fei: 'Dangerous on breakaways', coo: 'Good in traffic', pos: 'Always in position', bat: 'Puck thief', blo: 'Shot blocker', mej: 'Faceoff ace', for: 'Physical strength', ech: 'Hitter', dur: 'Iron man', sfr: 'Clutch', com: 'Backs down from nobody', dis: 'Disciplined',
    ref: 'Lightning reflexes', lat: 'Quick post to post', ang: 'Cuts down angles', pla: 'Calm and well positioned', mit: 'Quick glove', bou: 'Solid pads', reb: 'Gives up no rebounds', rel: 'Handles the puck well', cst: 'Consistent' };
  const style = p => PARENT[p.p === 'G' ? 'gardien' : 'patineur'].map(([k]) => [k, hab(p, k) - (36 + p.a.reduce((t, x) => t + x, 0) / p.a.length * 3.1)])
    .filter(([, e]) => e >= 4).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => STYLES[k]);
  // Écart au parent, en points d'attribut : ce que le match ajoute ou retire
  const dh = (p, k) => ecarts(p)[k] / 3.1;
  /* Le caractère caché d'un joueur, de -1 à 1, stable toute sa carrière : c compétitif, t travaillant,
     f sang-froid, e esprit d'équipe. On n'en voit jamais le chiffre : l'entrevue du repêchage donne des indices. */
  const traits = p => { const k = p.p === 'G' ? 5 : 12, m = p.a.reduce((s, x) => s + x, 0) / p.a.length; return { c: clamp(graine(p, 41) * .7 + (p.a[k] - m + (k === 5 ? .3 : 2.3)) * .12, -1, 1), t: graine(p, 42), f: ecarts(p).sfr / 15, e: graine(p, 43) }; };
  const fragile = p => 1 - ecarts(p).dur * .025 - (p.p === 'G' ? 0 : dh(p, 'equ') * .04);
  const ovr = p => Math.round(clamp(36 + raw(p) * 3.75, 30, 99));
  const cat = p => p.p === 'G' ? 'G' : p.p === 'D' ? 'D' : 'F';
  /* La deuxième position d'un attaquant, un peu plus d'un sur quatre, surtout des centres-ailiers. Un don naturel : la même toute sa carrière, dans toutes les langues,
     sans rien ajouter à la partie enregistrée. Un centre va du côté de son tir ; un ailier va au centre, ou de l'autre côté. */
  const pos2 = p => {
    if (p.p === 'G' || p.p === 'D') return null;
    const c = ecarts(p); if (c.pos2 !== undefined) return c.pos2;
    return c.pos2 = p.p === 'C' ? graine(p, 51) > .2 ? (p.h === 'G' ? 'LW' : 'RW') : null : graine(p, 51) > .8 ? 'C' : graine(p, 52) > .74 ? (p.p === 'LW' ? 'RW' : 'LW') : null;
  };
  // « AG/C » : sa position naturelle, puis l'autre
  const postes = p => { const x = pos2(p); return x ? `${p.p}/${x}` : p.p; };
  // Hors position : un ailier perdu au centre souffre plus qu'un attaquant à l'aile qui n'est pas la sienne
  const fit = (p, slot) => { if (slot === '*' || p.p === slot) return 1; if (cat(p) !== (slot === 'D' ? 'D' : slot === 'G' ? 'G' : 'F')) return .7; if (pos2(p) === slot) return 1; return slot === 'C' ? .88 : .94; };
  /* Gaucher ou droitier. Une paire se lit gauche, droite : un défenseur du mauvais côté joue la rondelle sur son revers.
     Une unité d'avantage numérique qui n'a que des gauchers (ou des droitiers) parmi ses avants menace d'un seul côté. */
  const COTE = .95, MAIN = p => p.h === 'D' ? 'D' : 'G';
  const malPlace = (p, x) => p.p === 'D' && MAIN(p) !== (x ? 'D' : 'G');
  const unCote = (S, u) => { const l = u.map(i => S.P[i]).filter(p => p && p.p !== 'D'); return l.length > 2 && l.every(p => MAIN(p) === MAIN(l[0])); };
  // Nom, durée minimale et maximale en jours, fréquence relative
  /* La difficulté, choisie séparément pour les matchs (m) et les échanges (e) : 0 facile, 1 normal, 2 difficile.
     Normal est le jeu tel qu'il a été équilibré. À plusieurs DG, elle ne s'applique pas. */
  const NIVEAUX_DIFF = ['Easy', 'Normal', 'Hard'], difficulte = (S, k) => S.ligue ? 1 : S.diff?.[k] ?? 1;
  const regler = (S, k, n) => { S.diff = { m: difficulte(S, 'm'), e: difficulte(S, 'e'), [k]: Math.max(0, Math.min(2, +n || 0)) }; };
  // Ce que la difficulté change aux tirs de ton club et à ceux de l'autre
  const elanDiff = (S, t, o) => { const d = 1 - difficulte(S, 'm'); return !d || t !== S.me && o !== S.me ? 1 : 1 + d * (t === S.me ? .13 : -.13); };
  const frequenceBlessures = S => [.47, .85, 1.27][S.blessures ?? 1];
  // Une infirmerie déjà pleine se remplit moins vite : la malchance ne doit pas vider un club
  const freinBlesses = n => n < 3 ? 1 : [.8, .55, .3, .15][n - 3] ?? .1;
  const BLESSURES = [
    ['bruise from a blocked shot', 2, 8, 150],
    ['skate blade laceration', 3, 21, 15],
    ['back spasms', 4, 14, 60],
    ['concussion', 5, 28, 80],
    ['concussion (lingering symptoms)', 30, 120, 15],
    ['AC joint sprain (grade I)', 14, 21, 40],
    ['AC joint sprain (grade II)', 21, 35, 30],
    ['AC joint sprain (grade III)', 35, 56, 20],
    ['separated shoulder (grade IV or higher), repaired surgically', 120, 180, 5],
    ['dislocated shoulder, repaired surgically', 120, 180, 7],
    ['groin strain (grade 1)', 7, 21, 90],
    ['groin strain (grade 2)', 21, 42, 45],
    ['groin strain (grade 3)', 42, 70, 15],
    ['torn hip labrum, repaired surgically', 90, 120, 8],
    ['MCL sprain (grade I)', 21, 35, 40],
    ['MCL sprain (grade II)', 35, 56, 28],
    ['MCL sprain (grade III)', 56, 84, 12],
    ['torn meniscus, partial removal', 42, 56, 12],
    ['torn meniscus, repair', 150, 180, 5],
    ['torn ACL, repaired surgically', 180, 365, 6],
    ['ankle sprain', 21, 42, 60],
    ['high ankle sprain (syndesmosis)', 42, 90, 30],
    ['torn Achilles tendon', 340, 380, 3],
    ['foot fractured by a puck', 28, 84, 28],
    ['fractured finger', 7, 14, 60],
    ['fractured hand', 28, 56, 25],
    ['fractured wrist', 42, 84, 14],
    ['fractured collarbone', 42, 84, 12],
    ['cracked ribs', 14, 35, 30],
    ['fractured jaw', 35, 56, 7],
    ['hamstring strain', 10, 28, 30],
  ];
  // Après certaines ruptures, le patin revient plus lentement que le joueur
  const SEQUELLES = [['Achilles tendon', 3, 360], ['ACL', 2, 200]];
  const soigner = (p, jours) => { if (p.seq && (p.seq.j -= jours) <= 0) { p.a[4] = Math.min(20, p.a[4] + p.seq.n); delete p.seq; } };
  const marquer = p => { const s = SEQUELLES.find(x => p.iw.includes(x[0])); if (!s || p.p === 'G' || p.seq) return; const n = Math.min(s[1], p.a[4] - 1); p.a[4] -= n; p.seq = { n, j: s[2] }; };
  // Durée lisible : jours, semaines ou mois selon la longueur
  const duree = j => j < 14 ? `${j} day${j !== 1 ? 's' : ''}` : j < 75 ? `${((n,m)=>n+" "+(+n===1?m:m+"s"))(Math.round(j / 7),'week')}` : `${((n,m)=>n+" "+(+n===1?m:m+"s"))(Math.round(j / 30),'month')}`;
  // Une grosse blessure guérie au repos seulement peut revenir : environ une fois sur sept
  const risqueRepos = p => { const h = p.hb?.[0]; return !p.soin && p.iw && !p.iw.startsWith('concussion') && (p.inj >= 21 || (h?.iw === p.iw && h.j >= 21)) ? .15 : 0; };
  // Le bilan du médecin : aux dix jours, le retour peut être devancé ou retardé, aussi souvent l'un que l'autre
  function bilanMedical(p, jours, jour) {
    if (p.rt?.hors) { p.inj = Math.max(p.inj, 200); return; } // carrière finie : aucune date de retour
    if (!p.inj || p.iq !== p.iw) { delete p.ifait; delete p.depuis; delete p.bil; delete p.iq; if (!p.inj) return; p.iq = p.iw; }
    p.ifait = (p.ifait || 0) + jours; p.depuis = (p.depuis || 0) + jours;
    if (p.depuis < 10 || p.inj < 8) return;
    p.depuis = 0;
    const r = R(), ecart = () => Math.max(2, Math.round(p.inj * (.1 + R() * .15))), d = r < .2 ? -ecart() : r < .4 ? Math.min(ecart(), Math.max(0, 380 - p.inj)) : 0; // jamais plus long que la pire blessure prévue
    p.inj += d; p.bil = { d, j: jour, v: Math.floor(R() * 4) };
  }
  const sStat = () => Array(15).fill(0), gStat = () => Array(8).fill(0);
  // Patineur : PJ B A +/- PUN TIR BAN AAN BIN BG MÉ BL MJG MJT TG(s) — Gardien : PJ V D DP TC BC BL TG(s)
  const ST = { gp: 0, g: 1, a: 2, pm: 3, pim: 4, s: 5, ppg: 6, ppa: 7, shg: 8, gw: 9, hit: 10, blk: 11, fw: 12, ft: 13, toi: 14 };
  const GS = { gp: 0, w: 1, l: 2, ot: 3, sa: 4, ga: 5, so: 6, toi: 7 };
  /* Note de performance d'un match, de 4 à 10. Elle décrit le match, elle n'influence rien.
     Les statistiques avancées du match (`v`, voir `suivre`) la nuancent sans être affichées.
     Tirs, blocs et mises en échec se comparent à ce qu'on attend pour le temps de glace reçu. */
  const EFFORT = { F: .024, D: .022 };
  // Ses propres chances comptent face à ce qu'on attend pour son temps de glace : un bon match sans but reste un bon match
  const CHANCES = { F: .0165, D: .0041 };
  function note(p, b, v) {
    const g = p.p === 'G', min = b[g ? 7 : 14] / 60;
    if (min < (g ? 10 : 4)) return null;
    let n = g ? 6 : 6.1;
    if (g) n += (b[4] - b[5]) * .1 - b[5] * .7 + (b[6] ? 1 : 0);
    else n += b[1] * 1.55 + b[2] * 1.15 + b[3] * (v ? .12 : .22) - b[4] * .075 + (2 * b[12] - b[13]) * .04 + (b[5] * .1 + b[11] * .15 + b[10] * .08 - min * EFFORT[p.p === 'D' ? 'D' : 'F']) * 15 / Math.max(8, min);
    // Avec les statistiques avancées, le contrôle du jeu compte plus que le +/- ; le gardien est jugé selon la difficulté des tirs
    if (v) n += g ? (v[0] - v[1] * .093) * 1.2 : (v[2] - v[3]) * .7 + (v[0] - v[1]) * .015 + (v[4] - min * CHANCES[p.p === 'D' ? 'D' : 'F']) * .7;
    return Math.round(clamp(n, 4, 10) * 10) / 10;
  }
  /* Conseil de l'adjoint entre deux périodes : monter un joueur qui connaît un gros match à la place d'un joueur discret
     d'une ligne au-dessus. Même genre de poste, et pas trop d'écart de cote : une bonne soirée ne fait pas une vedette. */
  function conseilTrio(m, k) {
    const s = m.sd[k], dispo = i => !s.hurt.has(i) && !s.bench.has(i) && !s.sit[i] && !s.pen.some(x => x.i === i); let mieux = null;
    for (const [L, poste] of [[s.L.F, j => ['LW', 'C', 'RW'][j]], [s.L.D, () => 'D']])
      L.forEach((haute, a) => haute.forEach((bas, ja) => L.slice(a + 1).forEach((basse, n) => basse.forEach((haut, jb) => {
        if (!dispo(bas) || !dispo(haut)) return;
        const P1 = m.p(haut), P2 = m.p(bas), n1 = note(P1, s.b[haut], s.av[haut]), n2 = note(P2, s.b[bas], s.av[bas]);
        if (n1 === null || n2 === null || n1 < 7.4 || n2 >= 5.9 || n1 - n2 < 2 || ovr(P2) - ovr(P1) > 8) return;
        if (fit(P1, poste(ja)) < .9 && P1.p !== P2.p || fit(P2, poste(jb)) < .9 && P1.p !== P2.p) return;
        const v = n1 - n2 - (ovr(P2) - ovr(P1)) * .08;
        if (!mieux || v > mieux.v) mieux = { v, monte: haut, descend: bas, n1, n2, de: a + 1 + n, vers: a, d: P1.p === 'D' };
      }))));
    return mieux;
  }
  // Moyenne de la saison (s) ou des séries (q)
  const noteMoy = (p, k = 's') => p.nt?.[k]?.[1] ? p.nt[k][0] / p.nt[k][1] : null;
  function noter(p, b, k, v) {
    if (v) { const c = (p.av ||= {})[k] ||= v.map(() => 0); v.forEach((x, j) => c[j] = Math.round((c[j] + x) * 100) / 100); }
    const n = note(p, b, v); if (n === null) return;
    const x = p.nt ||= {}, t = x[k] ||= [0, 0];
    t[0] = Math.round((t[0] + n) * 10) / 10; t[1]++; (x.d ||= []).push(n); if (x.d.length > 5) x.d.shift();
  }

  function newPlayer(id, t, pos, talent, used, nums) {
    const k = pos === 'G' ? 'G' : pos === 'D' ? 'D' : 'F', role = k === 'F' && talent < 10.6 ? pick(['Energy player', 'Defensive specialist', 'Two-way forward', 'Energy player']) : k === 'F' && talent > 13 ? pick(['Sniper', 'Playmaker', 'Power forward', 'Two-way forward']) : pick(Object.keys(ROLES[k]));
    const a = ROLES[k][role].map(o => clamp(Math.round(talent + o + N(0, 1.35)), 1, 20));
    if (k !== 'G') { a[10] = pos === 'C' ? clamp(Math.round(N(13, 2.2)), 7, 20) : k === 'F' ? ri(3, 9) : ri(1, 4); a[11] = clamp(Math.round(N(12, 3) + ROLES[k][role][11]), 2, 20); a[12] = clamp(Math.round(N(8, 3.2) + ROLES[k][role][12]), 1, 20); }
    // Les gardiens ont leurs numéros habituels ; s'ils sont tous pris, n'importe quel numéro libre
    const libres = k === 'G' ? [1, 29, 30, 31, 33, 35, 37, 40].filter(x => !nums.has(x)) : [];
    let n = libres.length ? pick(libres) : ri(2, 98); for (let essais = 0; nums.has(n) && essais < 200; essais++) n = ri(2, 98); nums.add(n);
    return nommer({ i: id, t, n, p: pos, r: role, age: clamp(Math.round(N(26.5, 4)), 18, 38), h: R() < .62 ? 'G' : 'D', a, c: 100, fo: +N(0, 1).toFixed(2), inj: 0, s: k === 'G' ? gStat() : sStat(), q: k === 'G' ? gStat() : sStat() }, used);
  }

  // me à null : une ligue sans DG, pour choisir son club en voyant les vraies forces (voir diriger)
  function newLeague(me, city, nick) {
    const used = new Set(), P = [], str = TEAMS.map((t, i) => -.55 + i * 1.1 / (TEAMS.length - 1)).sort(() => R() - .5);
    // Un club imposé d'avance (ligue à deux) part dans le milieu du peloton : ni cadeau, ni punition
    if (me !== null) { const mid = str.findIndex(x => Math.abs(x) < .05); [str[me], str[mid]] = [str[mid], str[me]]; }
    const teams = TEAMS.map((t, i) => {
      const o = str[i], nums = new Set(), add = (pos, tal) => P.push(newPlayer(P.length, i, pos, tal + o * 1.55 + N(0, .45), used, nums));
      [12.9, 11.7, 10.6, 9.6].forEach(x => add('C', x));
      [12.7, 11.5, 10.5, 9.5, 8.7].forEach(x => add('LW', x)); [12.6, 11.5, 10.4, 9.4].forEach(x => add('RW', x));
      [12.7, 12, 11.3, 10.6, 10, 9.4, 8.8].forEach(x => add('D', x));
      add('G', 12.9); add('G', 10.5);
      return { ...t, id: i };
    });
    const S = { v: 1, me, teams, P, yr: 1, r: 0, d: 0, ph: 'season', sched: schedule(), res: [], po: null, pres: [], news: [], hist: [], ts: 0 };
    semerFreres(S); lierFreres(S); S.noms = 1;
    teams.forEach(t => { t.L = autoLines(S, t.id); t.T = autoTactics(S, t.id); });
    S.pred = power(S);
    return me === null ? S : diriger(S, me, city, nick);
  }
  // Le DG prend les commandes d'un club de la ligue tirée
  function diriger(S, me, city, nick) {
    const teams = S.teams; S.me = me;
    if (city) teams[me].city = city; if (nick) teams[me].nick = nick;
    teams[me].T = { fore: 'eq', style: 'ctrl', ment: 3, phys: 3, use: 'eq', pp: '131', pk: 'box', g: 'b2b', pull: 2 };
    news(S, `The experts pick the ${teams[me].nick} to finish ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(S.pred.indexOf(me) + 1)}.`);
    return S;
  }
  const roster = (S, t) => S.P.filter(p => p.t === t);
  const teamOvr = (S, t) => { const L = S.teams[t].L; const f = avg(L.F.flat().map(i => ovr(S.P[i]))), d = avg(L.D.flat().map(i => ovr(S.P[i]))), g = ovr(S.P[L.G[0]]); return { f, d, g, all: f * .45 + d * .27 + g * .28 }; };
  const power = S => S.teams.map(t => t.id).sort((a, b) => teamOvr(S, b).all - teamOvr(S, a).all);
  function news(S, x, t) { S.news.unshift([S.d, x, t === undefined ? S.me : t]); S.news.length = Math.min(S.news.length, 40); }

  /* ---------- Alignement ---------- */
  const ppVal = p => p.a[0] * .3 + p.a[1] * .3 + p.a[2] * .2 + p.a[3] * .2, pkVal = p => p.a[8] * .5 + p.a[9] * .2 + p.a[4] * .2 + p.a[5] * .1;
  // Blessé, ou encore inscrit sur la liste des blessés à long terme de mon club
  const absent = (S, p) => p.inj > 0 || p.repos === S.d || p.sus > 0 || p.conge > 0 || ((!!p.ltir || !!p.ir) && humain(S, p.t));
  // Prêt à jouer et sans excuse : ni absent, ni malade, ni revenu de blessure depuis moins d'une semaine. Lui seul peut se plaindre de regarder les matchs.
  const dispo = (S, p) => { const h = p.hb?.[0]; return !absent(S, p) && !p.grippe && !(h && h.yr === S.yr && S.d >= h.d && S.d < h.d + h.j + 7); };
  function autoLines(S, t, ok = p => !absent(S, p)) {
    let ros = roster(S, t).filter(ok); const all = roster(S, t);
    const need = (k, n) => { let a = ros.filter(p => cat(p) === k); if (a.length < n) a = a.concat(all.filter(p => cat(p) === k && !a.includes(p)).sort((x, y) => x.inj - y.inj).slice(0, n - a.length)); return a; };
    const pool = need('F', 12);
    if (pool.length < 12) pool.push(...all.filter(p => p.p !== 'G' && !pool.includes(p)).slice(0, 12 - pool.length));
    const val = (p, s) => raw(p) * fit(p, s) * (s === 'C' && p.p !== 'C' && pos2(p) !== 'C' ? .8 : 1) * (.92 + .08 * p.c / 100), F = [0, 1, 2, 3].map(() => []);
    // Les relations départagent deux joueurs de cote proche, sans jamais combler un grand écart (en points de cote)
    const affinite = (p, ligne) => ligne.reduce((n, i) => { const r = S.liens?.[p.i < i ? `${p.i}-${i}` : `${i}-${p.i}`]; return n + (r?.h >= LIEN.riv ? -2 : r?.f >= LIEN.duo ? 2 : 0) + (S.P[i].pays === p.pays ? .5 : 0); }, 0) / 3.75; // une cote vaut 1/3,75 de la note brute
    const take = (s, ligne = []) => { pool.sort((a, b) => val(b, s) + affinite(b, ligne) - val(a, s) - affinite(a, ligne)); return pool.shift()?.i ?? all[0].i; };
    for (const L of F) { const c = take('C'), g = take('LW', [c]), d = take('RW', [c, g]); L.push(g, c, d); }
    const six = need('D', 6).sort((a, b) => val(b, 'D') - val(a, 'D')).slice(0, 6), D = [];
    for (let k = 0; k < 3; k++) { const a = six.shift(), duo = p => val(p, 'D') + affinite(p, [a.i]) + (MAIN(p) !== MAIN(a) ? .55 : 0); if (a) six.sort((x, y) => duo(y) - duo(x)); const b = six.shift(); D.push(a && b && MAIN(a) === 'D' && MAIN(b) === 'G' ? [b.i, a.i] : [a?.i, b?.i]); }
    const ds = D.flat();
    const G = need('G', 2).sort((a, b) => raw(b) - raw(a)).map(p => p.i);
    return { F, D, G, ...units(S, F.flat(), ds) };
  }
  const soVal = p => p.a[0] + p.a[2] + dh(p, 'fei') + dh(p, 'ppr');
  // Les anciennes parties n'ont pas encore de liste de tireurs : on la crée à la première visite
  function tireurs(S, t) { const L = S.teams[t].L; L.SO ||= units(S, L.F.flat(), L.D.flat()).SO; return L.SO[0]; }
  // Le patineur de plus, en ordre de priorité ; par défaut, les trois plus dangereux
  function sixiemes(S, t) { const L = S.teams[t].L, v = i => { const a = S.P[i].a; return a[0] + a[1] + a[2]; }; L.SX ||= [[...L.F.flat(), ...L.D.flat()].sort((x, y) => v(y) - v(x)).slice(0, 3)]; return L.SX[0]; }
  function units(S, f, d) {
    const by = (a, v) => [...a].sort((x, y) => v(S.P[y]) - v(S.P[x])), pf = by(f, ppVal), pd = by(d, ppVal), kf = by(f, pkVal), kd = by(d, pkVal);
    // Quatre gauchers en première unité : le meilleur droitier de la deuxième prend la dernière place s'il n'est pas trop loin
    if (unCote(S, pf.slice(0, 4))) { const j = pf.slice(4, 8).findIndex(i => MAIN(S.P[i]) !== MAIN(S.P[pf[0]])) + 4; if (j > 3 && ppVal(S.P[pf[3]]) - ppVal(S.P[pf[j]]) < 3) [pf[3], pf[j]] = [pf[j], pf[3]]; }
    return { SO: [by([...f, ...d], soVal).slice(0, 5)], PP: [[...pf.slice(0, 4), pd[0]], [...pf.slice(4, 8), pd[1]]], PK: [[kf[0], kf[1], kd[0], kd[1]], [kf[2], kf[3], kd[2], kd[3]]] };
  }
  // Alignement réellement utilisable : remplace les blessés sans toucher à celui que le DG a choisi
  // Quand il ne reste personne en santé, le club-école dépanne : un rappel d'urgence
  const depanneurs = (S, t) => S.P.filter(p => p.t === -4 && p.ferme === t && !absent(S, p));
  // `ecole` à faux : seulement des joueurs de la formation, et l'absent garde sa place s'il n'y a personne
  /* Le gardien d'urgence : un par club, chandail 00, un vrai métier la semaine. Créé la première fois qu'on en a besoin. */
  const METIERS_U = ['accountant', 'plumber', 'elementary school teacher', 'firefighter', 'insurance salesman', 'electrician', 'mail carrier', 'land surveyor', 'baker', 'programmer', 'bantam goalie coach', 'ice resurfacer driver', 'notary', 'pizza delivery driver', 'dentist', 'beekeeper'];
  function urgenceG(S, t) {
    const la = S.P.find(p => p.ebug === t); if (la) return la;
    const p = newPlayer(S.P.length, -5, 'G', 4.5, pris(S.P), new Set());
    Object.assign(p, { ebug: t, n: '00', age: 25 + (t * 7 + 3) % 19, a: p.a.map(() => ri(4, 6)), metier: METIERS_U[t % METIERS_U.length], k: { sal: 0, an: 0, type: 'EBUG', cl: null, ret: [] }, sais: 0 });
    delete p.pot; S.P.push(p); return p;
  }
  // En séries, les 20 en uniforme doivent entrer sous le plafond : le changement qui fait le moins mal, jusqu'à ce que ça passe
  function sousPlafondSeries(S, t, L) {
    const C = typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js');
    if ([...L.F.flat(), ...L.D.flat(), ...L.G].some(i => !S.P[i].k?.ret)) return;
    for (let n = 0; n < 8; n++) {
      const uni = [...L.F.flat(), ...L.D.flat(), ...L.G], { trop } = C.series(S, t, uni); if (!trop) return;
      const dans = new Set(uni), banc = [...roster(S, t), ...depanneurs(S, t)].filter(p => p.k?.ret && !dans.has(p.i) && !absent(S, p)); let m = null;
      for (const i of [...L.F.flat(), ...L.D.flat(), L.G[1]]) for (const q of banc) {
        const p = S.P[i], gain = C.coup(p) - C.coup(q); if (cat(p) !== cat(q) || gain <= 0) continue;
        const perte = Math.max(.1, raw(p) - raw(q)), note = gain >= trop ? perte : 1000 + perte / gain * 1000; if (!m || note < m.note) m = { note, i, j: q.i };
      }
      if (!m) return;
      const change = l => l.map(x => x === m.i ? m.j : x); for (const k of ['F', 'D', 'PP', 'PK', 'SX', 'SO']) if (L[k]) L[k] = L[k].map(change); L.G = change(L.G);
    }
  }
  function gameLines(S, t, ecole = true) {
    const depanne = () => ecole ? depanneurs(S, t) : [];
    const L = JSON.parse(JSON.stringify(S.teams[t].L));
    const dressed = new Set([...L.F.flat(), ...L.D.flat()]), out = i => absent(S, S.P[i]);
    const sub = (i, slot) => {
      if (!out(i)) return i;
      const k = slot === 'D' ? 'D' : 'F', libre = p => cat(p) === k && !absent(S, p) && !dressed.has(p.i), mieux = (a, b) => raw(b) * fit(b, slot) - raw(a) * fit(a, slot);
      const c = roster(S, t).filter(libre).sort(mieux)[0] || depanne().filter(libre).sort(mieux)[0]
        || (ecole ? roster(S, t) : []).filter(p => p.p !== 'G' && !absent(S, p) && !dressed.has(p.i)).sort(mieux)[0];
      if (!c) return i; dressed.add(c.i); return c.i;
    };
    // Un meilleur joueur d'un trio plus bas monte d'abord ; le réserviste prend la place libérée en bas
    const combler = (g, postes) => L[g].forEach((l, x) => l.forEach((i, y) => {
      if (!out(i)) return;
      const slot = postes[y], val = p => raw(p) * fit(p, slot), k = slot === 'D' ? 'D' : 'F', libre = p => cat(p) === k && !absent(S, p) && !dressed.has(p.i);
      const banc = Math.max(0, ...roster(S, t).filter(libre).map(val), ...depanne().filter(libre).map(val));
      let m = null;
      for (let a = x + 1; a < L[g].length; a++) L[g][a].forEach((j, b) => { const p = S.P[j]; if (!out(j) && (p.p === slot || postes[b] === slot) && (!m || val(p) > m.v)) m = { a, b, j, v: val(p) }; });
      if (m && m.v > banc + .8) { l[y] = m.j; L[g][m.a][m.b] = i; } else l[y] = sub(i, slot);
    }));
    combler('F', ['LW', 'C', 'RW']); combler('D', ['D', 'D']);
    // Le numéro 1 est absent : le numéro 2 prend le filet, et le rappelé devient l'auxiliaire
    if (out(L.G[0]) && !out(L.G[1])) L.G.reverse();
    const gardiens = new Set(L.G);
    L.G = L.G.map(i => {
      if (!out(i)) return i;
      const libre = p => p.p === 'G' && !absent(S, p) && !gardiens.has(p.i), mieux = (a, b) => raw(b) - raw(a);
      const c = roster(S, t).filter(libre).sort(mieux)[0] || depanne().filter(libre).sort(mieux)[0];
      if (!c) return ecole ? urgenceG(S, t).i : i; gardiens.add(c.i); return c.i;
    });
    if (S.ph === 'playoffs' && ecole) sousPlafondSeries(S, t, L);
    const now = [...L.F.flat(), ...L.D.flat()], inn = new Set(now);
    for (const [k, v] of [['PP', ppVal], ['PK', pkVal]]) { const usedU = new Set(L[k].flat().filter(i => inn.has(i))); L[k] = L[k].map(u => u.map(i => { if (inn.has(i)) return i; const d = cat(S.P[i]) === 'D', c = now.filter(x => !usedU.has(x) && (cat(S.P[x]) === 'D') === d).sort((a, b) => v(S.P[b]) - v(S.P[a]))[0] ?? now.find(x => !usedU.has(x)); usedU.add(c); return c; })); }
    if (L.G.every(i => !out(i)) && L.G[0] !== S.teams[t].L.G[0] && raw(S.P[L.G[1]]) > raw(S.P[L.G[0]])) L.G.reverse();
    if (out(L.G[0]) && !out(L.G[1])) L.G.reverse();
    return L;
  }

  /* ---------- Tactiques ---------- */
  const TAC = {
    fore: { n: 'Forecheck', o: { trap: ['1-3-1 trap', 'Closes the neutral zone. Fewer shots both ways. Needs strong defensive play.'], eq: ['Balanced 1-2-2', 'One man on the puck carrier, four behind. No particular risk.'], agr: ['Aggressive 2-1-2', 'Two men in deep. More shots, more odd-man rushes against you and more fatigue. Needs skating.'] } },
    style: { n: 'Offensive style', o: { ctrl: ['Controlled entries', 'Fewer shots, but better chances. Needs passing and stickhandling.'], dump: ['Dump and chase', 'Dump it in and go get it. Needs strength and hitting.'], vol: ['Shot volume', 'Shoot from everywhere and look for rebounds. Needs shooting.'] } },
    use: { n: 'Ice time', o: { top: ['Two big lines', '35 / 31 / 20 / 14%. Your stars play more and tire more.'], eq: ['Normal', '30 / 27 / 24 / 19%.'], roll: ['Four lines', '26 / 25 / 25 / 24%. Everyone stays fresh.'] } },
    pp: { n: 'Power play', o: { '131': ['1-3-1', 'One-timers from the sides and a man in the slot.'], ovl: ['Overload', 'Three players on the same side. Needs passing and vision.'], umb: ['Umbrella', 'Point shots with traffic in front. Needs a defenseman who can shoot.'] } },
    pk: { n: 'Penalty kill', o: { box: ['Box', 'Protects the slot and blocks shots.'], dia: ['Diamond', 'Covers the point and the sides better.'], agr: ['Pressure', 'Chases the puck carrier. Fewer shots against, but better ones.'] } },
    conf: { n: 'Home matchups', o: { def: ['Checking line against their star', 'Since the home team has last change, your best defenders follow their top line.'], force: ['Power against power', 'Your top line faces theirs. More action both ways.'], libre: ['Normal rotation', 'Lines go out in turn, without looking for the matchup.'] } },
    g: { n: 'Goalies', o: { one: ['Always the number 1', 'He plays everything, even tired.'], b2b: ['Rest on back-to-backs', 'The backup plays the second night of a back-to-back, and about one game in four.'], alt: ['Two games out of three', 'The backup gets one start in three.'] } }
  };
  const USE = { top: [.35, .31, .2, .14], eq: [.3, .27, .24, .19], roll: [.26, .25, .25, .24] };
  // Affinité entre un choix et l'effectif, de -1 à 1
  function tacFit(S, t, k, v) {
    const L = S.teams[t].L, f = L.F.flat().map(i => S.P[i]), d = L.D.flat().map(i => S.P[i]), all = f.concat(d), m = (a, i) => avg(a.map(p => p.a[i])), u = L.PP.flat().map(i => S.P[i]), pk = L.PK.flat().map(i => S.P[i]);
    const x = { fore: { trap: m(all, 8) - 11.9, agr: m(all, 4) - 12, eq: 0 }, style: { ctrl: (m(all, 1) + m(all, 2)) / 2 - 11.2, dump: (m(f, 6) + m(f, 7)) / 2 - 11.9, vol: m(f, 0) - 11.6 }, pp: { '131': m(u, 0) - 13.1, ovl: (m(u, 1) + m(u, 3)) / 2 - 13.2, umb: avg(L.PP.map(q => S.P[q[4]].a[0])) - 12.6 }, pk: { box: m(pk, 9) - 12.6, dia: m(pk, 8) - 13.6, agr: m(pk, 4) - 12.4 } }[k]?.[v] ?? 0;
    return clamp(x / 1.5, -1, 1);
  }
  // Ce que le plan change à forces égales, avec les mêmes facteurs que la simulation : 1 = aucun effet
  function effets(S, t) {
    const T = S.teams[t].T, fit = k => tacFit(S, t, k, T[k]), fo = fit('fore'), st = fit('style');
    let tirs = 1, chances = 1, contreTirs = 1, contreChances = 1;
    if (T.fore === 'agr') { tirs *= 1.08 + .03 * fo; contreChances *= 1.1 - .05 * fo; }
    if (T.fore === 'trap') { tirs *= .97; contreTirs *= .945 - .05 * fo; }
    if (T.style === 'ctrl') { tirs *= .985; chances *= 1.03 + .05 * st; }
    if (T.style === 'dump') { tirs *= .94 + .03 * st; contreTirs *= .98; }
    if (T.style === 'vol') { tirs *= 1.05; chances *= .96 + .04 * st; }
    tirs *= 1 + (T.ment - 3) * .038; contreChances *= 1 + (T.ment - 3) * .055; contreTirs *= 1 - (T.phys - 3) * .012;
    const punitions = (1 + (T.phys - 3) * .25) * (T.fore === 'agr' ? 1.1 : 1);
    return { tirs, chances, contreTirs, contreChances, punitions };
  }
  function autoTactics(S, t) {
    const best = k => Object.keys(TAC[k].o).map(v => [tacFit(S, t, k, v) + N(0, .25), v]).sort((a, b) => b[0] - a[0])[0][1];
    return { fore: best('fore'), style: best('style'), ment: pick([2, 3, 3, 3, 4]), phys: pick([2, 3, 3, 4]), use: pick(['top', 'eq', 'eq', 'roll']), conf: pick(['def', 'def', 'force', 'libre']), pp: best('pp'), pk: best('pk'), g: pick(['b2b', 'b2b', 'alt']), pull: pick([1, 2, 2, 3]) };
  }

  /* ---------- Les entraîneurs adverses ----------
     Ils relisent leurs dix derniers matchs, puis préparent chaque adversaire. Rien n'est secret : tout vient des résultats. */
  const FEN = 10;
  // Les derniers matchs d'un club : buts, avantage numérique, points
  function recents(S, t, n = FEN) {
    const o = { n: 0, bp: 0, bc: 0, an: 0, anb: 0, dn: 0, dnb: 0, pts: 0 };
    for (let r = S.res.length - 1; r >= 0 && o.n < n; r--) {
      const b = S.res[r]?.find(b => b.h === t || b.a === t); if (!b) continue;
      const k = b.h === t ? 0 : 1, pp = b.pp || [[0, 0], [0, 0]];
      o.n++; o.bp += b.s[k]; o.bc += b.s[1 - k]; o.anb += pp[k][0]; o.an += pp[k][1]; o.dnb += pp[1 - k][0]; o.dn += pp[1 - k][1];
      o.pts += b.s[k] > b.s[1 - k] ? 2 : b.x ? 1 : 0;
    }
    return o;
  }
  // Tous les dix matchs, un entraîneur garde ce qui marche et change ce qui ne marche pas
  function revoir(S, t) {
    const x = recents(S, t); if (x.n < FEN) return null;
    const T = S.teams[t].T, neuf = { ...T }, dit = [], score = (k, v) => tacFit(S, t, k, v), mieux = (k, sauf) => Object.keys(TAC[k].o).filter(v => v !== sauf).sort((a, b) => score(k, b) - score(k, a))[0];
    // L'effectif a changé (échange, blessures) : le système suit les joueurs
    for (const k of ['fore', 'style']) { const v = mieux(k, null); if (score(k, v) > score(k, T[k]) + .35) neuf[k] = v; }
    if (x.an >= 20 && x.anb / x.an < .12) { neuf.pp = mieux('pp', T.pp); dit.push(`a new power-play setup (${x.anb} in ${x.an} lately)`); }
    if (x.dn >= 20 && x.dnb / x.dn > .3) { neuf.pk = mieux('pk', T.pk); if (T.phys > 2) neuf.phys = T.phys - 1; dit.push('a more disciplined game'); }
    const bc = x.bc / x.n, bp = x.bp / x.n;
    if (x.pts <= FEN * 2 * .4) {
      if (bc >= 3.5) { neuf.ment = Math.max(2, T.ment - 1); neuf.conf = 'def'; dit.push(`a tighter game after ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.bc,'goal')} against in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(FEN,'game')}`); }
      else if (bp <= 2.4) { neuf.ment = Math.min(4, T.ment + 1); neuf.use = 'top'; dit.push(`more ice for the top lines, after ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x.bp,'goal')} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(FEN,'game')}`); }
    } else if (x.pts >= FEN * 2 * .7 && T.ment !== 3) neuf.ment += T.ment < 3 ? 1 : -1;
    S.teams[t].T = neuf;
    if (dit.length) S.teams[t].vire = { yr: S.yr, r: S.r, texte: dit[0] }; else delete S.teams[t].vire;
    return dit;
  }
  /* Le plan pour un match : deux changements au plus, chacun avec sa raison. Sans hasard : ton adjoint peut le voir venir. */
  // Le style choisi avant un match, pour ce match seulement : des réglages de ta page Tactique, mis d'un seul coup
  const JEUX = {
    ferme: { n: 'Shut it down', effet: 'The trap. Fewer shots both ways.', T: { fore: 'trap', ment: 2 }, fit: [['fore', 'trap']] },
    filet: { n: 'Crash the net', effet: 'More shots and rebounds. More counterattacks against you.', T: { fore: 'agr', style: 'vol', ment: 4 }, fit: [['fore', 'agr'], ['style', 'vol']] },
    robuste: { n: 'Physical game', effet: 'More hits and fights. More penalties.', T: { phys: 5, style: 'dump' }, fit: [['style', 'dump']] }
  };
  const cleJeu = (S, o) => `${S.yr}:${S.d}:${o}`;
  const jeuDuMatch = (S, t, o) => { const j = S.teams[t].T.jeu; return j && j.m === cleJeu(S, o) && JEUX[j.k] ? j.k : null; };
  function choisirJeu(S, t, o, k) { const T = S.teams[t].T; if (JEUX[k]) T.jeu = { m: cleJeu(S, o), k }; else delete T.jeu; }
  // L'effectif est-il bâti pour ce style ? De -1 à 1
  const jeuFit = (S, t, k) => { const l = JEUX[k].fit; return l.reduce((n, [a, v]) => n + tacFit(S, t, a, v), 0) / l.length; };
  /* Un match de rivalité, et pourquoi : une dette de la saison, des séries entre les deux clubs, ou la ville voisine de la division. */
  function rivalite(S, x) {
    if (S.ligue || x == null || x === S.me) return null;
    const r = S.rancunes?.[paire(S.me, x)], h = S.riv?.[x];
    if (r && r.yr === S.yr) return { k: 'rancune', mot: r.mot };
    const series = Object.values(S.riv || {}).filter(y => y.series > 0).sort((a, b) => b.series - a.series || Math.abs(a.gagnees * 2 - a.series) - Math.abs(b.gagnees * 2 - b.series)).slice(0, 2);
    if (series.some(y => y.t === x)) return { k: 'series', series: h.series, gagnees: h.gagnees };
    const loin = t => { const a = VILLES[S.teams[S.me].ab], b = VILLES[S.teams[t].ab]; return Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180)); };
    const voisin = S.teams.filter(t => t.id !== S.me && t.div === S.teams[S.me].div).sort((a, b) => loin(a.id) - loin(b.id) || a.id - b.id)[0];
    return voisin?.id === x ? { k: 'voisin' } : null;
  }
  function planDuMatch(S, t, o, chez) {
    const base = S.teams[t].T, T = { ...base }, raisons = [];
    // Mon club à domicile : le trio et la paire que j'ai choisis, sinon les meilleurs défensifs
    if (humain(S, t)) { const j = jeuDuMatch(S, t, o); if (j) Object.assign(T, JEUX[j].T); delete T.jeu; T.conf = T.vs?.[0] === 0 ? 'force' : 'def'; return { T, raisons }; }
    if (S.ph === 'done') return { T, raisons };
    const eux = recents(S, o), club = S.teams[o], fit = (k, v) => tacFit(S, t, k, v), dit = (k, v, texte) => { if (raisons.length < 2 && T[k] !== v) { T[k] = v; raisons.push(texte); } };
    if (eux.n >= FEN && eux.an >= 20 && eux.anb / eux.an >= .27) dit('phys', Math.max(1, base.phys - 1), `Stay out of the box: ${eux.anb} power-play goals in their last ${((n,m)=>n+" "+(+n===1?m:m+"s"))(FEN,'game')}.`);
    const L = club.L.F.map(l => l.reduce((n, i) => n + ovr(S.P[i]), 0) / 3), D = club.L.D.map(l => avg(l.map(i => ovr(S.P[i]))));
    // Le club local change en dernier : lui seul peut choisir ses confrontations
    if (chez && L[0] - avg(L.slice(1)) >= 9) dit('conf', 'def', `Their best checking line will shadow ${S.P[club.L.F[0][1]].l} and his wingers.`);
    const ecart = teamOvr(S, o).all - teamOvr(S, t).all;
    if (ecart >= 4 && fit('fore', 'trap') > -.3) dit('fore', 'trap', 'Sit back in the neutral zone against a more talented team.');
    else if (D[2] <= D[0] - 9 && fit('fore', 'agr') > -.1) dit('fore', 'agr', `Put pressure on the third defense pair.`);
    const g = S.P[gardienPrevu(S, o, S.ph === 'playoffs')];
    if (g && (g.gar?.v < 0 || g.c < 72) && fit('style', 'vol') > -.4) dit('style', 'vol', `Shoot from everywhere: ${g.l} ${g.gar?.v < 0 ? 'is struggling' : 'is tired'}.`);
    return { T, raisons };
  }

  /* ---------- Match ---------- */
  // Latitude, longitude, fuseau par rapport à l'Est
  const VILLES = Object.fromEntries(TEAMS.map(t => [t.ab, [t.lat, t.lon, t.tz]]));
  // Le trajet de l'équipe `t` pour jouer chez `h`, depuis son dernier match
  function voyage(S, t, h) {
    const de = VILLES[S.teams[S.lieu?.[t] ?? t].ab], a = VILLES[S.teams[h].ab], rad = x => x * Math.PI / 180;
    const x = Math.sin(rad(a[0] - de[0]) / 2) ** 2 + Math.cos(rad(de[0])) * Math.cos(rad(a[0])) * Math.sin(rad(a[1] - de[1]) / 2) ** 2;
    const km = Math.round(12742 * Math.asin(Math.sqrt(x)) / 10) * 10, fuseaux = Math.abs(a[2] - de[2]), serre = (S.gap || 9) <= 2;
    const fatigue = (S.gap === 1 ? .015 : 0) + (serre && km > 500 ? Math.min(.025, km / 160000) : 0) + (serre ? fuseaux * .005 : 0);
    return { km, fuseaux, facteur: 1 - fatigue * (S.pers ? Pers_().voyage(S, t) : 1) };
  }
  const STEP = 20;
  // On se tâte en première ; en deuxième, le banc est plus loin de sa zone et les changements coûtent cher
  const PERIODE = { 1: .92, 2: 1.15, 3: .97 };
  // Les séquences de jeu : le poids de l'écart entre les clubs, la cadence des tirs et la valeur d'une chance selon la situation
  /* Le poids du talent : qui prend le tir, qui fait la passe, et ce qu'une vedette ajoute au danger de sa ligne.
     Réglé pour que le meneur finisse autour de 120 points et qu'une poignée de joueurs en ait 100. */
  // Les unités spéciales : la part de l'écart de force qui reste, et la valeur d'un tir à un homme de plus
  /* L'écart de tirs entre les clubs. L'habileté joue déjà sur la qualité des chances : ici, elle pèse peu.
     GLACE : la bataille pour la rondelle, zone par zone. POINTAGE : celui qui mène se replie, celui qui tire de l'arrière pousse, un peu plus à chaque période. */
  const GLACE = .25, POINTAGE = [0, .035, .07, .112];
  const SPECIALES = .15, AVANTAGE = 1.66;
  const VEDETTE = { tir: .6, art: .03, passe: 4.6, passe2: 4.3, an: .7, seuil: 14, ligne: .18 };
  // Le rythme d’une ligue neuve, avant que la première saison donne sa vraie moyenne de buts
  const CAL = .92;
  // Un peu moins de tirs, un peu plus dangereux. RYTHME vaut aussi pour une partie déjà commencée, qui garde sa propre moyenne
  const RYTHME = .985, DANGER = .11;
  const ECART_FORCE = .02, CADENCE = .322, VALEUR = { echappee: .252, surnombre: .16, revirement: .134, retour: .168, deviation: .126, enclave: .097, cercle: .059, pointe: .022 };
  const Discipline_ = () => typeof Discipline !== 'undefined' ? Discipline : require('./discipline.js');
  const Pers_ = () => typeof Personnel !== 'undefined' ? Personnel : require('./personnel.js');
  const Entraineurs_ = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  // Les arbitres ont leur style : le même pour un match donné
  const ARBITRES = [['Réal Tousignant', 1.3, 'strict, he calls everything'], ['Garth Pennington', 1, 'about average'], ['Walt Hendry', .8, 'he lets them play'], ['Jean-Yves Latour', 1.15, 'picky about stick work'], ['Curt Maddox', .9, 'tolerates physical play'], ['Fabien Lacasse', 1, 'about average']];
  const arbitre = (S, h) => ARBITRES[(S.yr * 3 + S.d * 5 + h) % ARBITRES.length];
  const paire = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  // Liens entre joueurs (S.liens, clé = paire de joueurs) : un duo se forme sur la même ligne, une rivalité naît des gestes salauds.
  // Ils sont liés aux joueurs et non aux équipes : un échange ne les efface pas.
  const LIEN = { duo: 40, riv: 30 };
  const rivaux = (S, a, b, n, cause = 'coup') => { const r = (S.liens ||= {})[paire(a, b)] ||= { f: 0, h: 0, yr: S.yr }; if (!r.c && r.h + n >= LIEN.riv) r.c = [S.yr, auj(S), cause, a]; r.n = (r.n || 0) + 1; r.h = Math.min(100, r.h + n); r.yr = S.yr; };
  // Mentor : un vétéran du même poste et du même club, nettement meilleur, aide un jeune qui a encore du potentiel
  const groupe = p => p.p === 'G' ? 'G' : p.p === 'D' ? 'D' : 'F';
  const mentor = (S, p) => { if (!p || p.t < 0 || p.age > 23 || !((p.pot || 0) > ovr(p))) return null;
    // Dans le club d'un DG, c'est lui qui jumelle : l'entente décide si ça aide
    const M = humain(S, p.t) && (p.t === S.me ? S.mentorat : S.bureaux?.[p.t]?.mentorat); if (M) { const x = M.l.find(z => z.j === p.i), q = x && S.P[x.m]; return q && q.t === p.t && x.u >= 45 ? q : null; }
    const m = S.P.filter(q => q.t === p.t && q.i !== p.i && q.age >= 29 && groupe(q) === groupe(p) && ovr(q) >= ovr(p) + 5).sort((a, b) => ovr(b) - ovr(a))[0]; return m || null; };
  // Ambiance d'équipe : les duos et les mentors la soutiennent, les rivalités la minent (bornées à +/-3)
  const ambiance = (S, t) => { const T = S.P.filter(p => p.t === t).map(p => p.i), dans = new Set(T); let bon = 0, mal = 0; for (const [k, r] of Object.entries(S.liens || {})) { const [a, b] = k.split('-').map(Number); if (!dans.has(a) || !dans.has(b)) continue; if (r.f >= LIEN.duo) bon++; if (r.h >= LIEN.riv) mal++; } for (const i of T) if (mentor(S, S.P[i])) bon++; const gr = T.reduce((s, i) => s + traits(S.P[i]).e, 0) / (T.length || 1); return Math.max(-3, Math.min(3, bon - mal + Math.trunc(gr * 7))); };
  const liens = (S, i) => Object.entries(S.liens || {}).map(([k, r]) => { const [a, b] = k.split('-').map(Number); return a !== i && b !== i ? null : { j: a === i ? b : a, f: r.f, h: r.h, duo: r.f >= LIEN.duo, riv: r.h >= LIEN.riv, yr: r.yr }; }).filter(x => x && (x.duo || x.riv)).sort((x, y) => y.f + y.h - (x.f + x.h));
  // Qui sera devant le filet : la consigne du match d'abord, sinon le plan de l'équipe
  function gardienPrevu(S, t, playoff, L = gameLines(S, t)) {
    const T = S.teams[t].T, prev = S.lastG?.[t], c = S.teams[t].gs, pret = !absent(S, S.P[L.G[1]]);
    let g = L.G[0];
    // Le calendrier est serré : même un numéro un laisse deux matchs sur sept à son auxiliaire
    if (!playoff && pret && ((T.g === 'b2b' && ((S.gap === 1 && prev === g) || (S.r + t) % 7 % 4 === 2)) || (T.g === 'alt' && (S.r + t) % 3 === 2))) g = L.G[1];
    if (playoff && pret && ajustement(S, t) === 'gardien') g = L.G[1];
    // Un entraîneur adverse n'attend pas : si son partant se cherche et que l'auxiliaire est proche, il alterne
    if (!playoff && !humain(S, t) && pret && g === L.G[0] && prev === g && S.P[g].gar?.v < 0 && ovr(S.P[L.G[1]]) >= ovr(S.P[g]) - 6) g = L.G[1];
    // Après cinq départs de suite, le gardien est usé : sauf « toujours le numéro 1 », il souffle
    if (!playoff && S.gap < 5 && T.g !== 'one' && pret && g === L.G[0] && (S.P[g].ds || 0) >= 5) g = L.G[1];
    if (c && c.yr === S.yr && c.d === S.d && L.G.includes(c.g) && !absent(S, S.P[c.g])) g = c.g;
    return g;
  }
  // L'avis de l'entraîneur des gardiens avant le match
  function conseilGardien(S, t) {
    const L = gameLines(S, t), [a, b] = L.G.map(i => S.P[i]), po = S.ph === 'playoffs';
    if (!a || !b || absent(S, b)) return null;
    let g = a.i, texte = `${a.l} is fresh: keep him in.`;
    if (!po && S.gap === 1 && S.lastG?.[t] === a.i) { g = b.i; texte = `${a.l} played yesterday: rest him.`; }
    else if (!po && S.gap < 5 && (a.ds || 0) >= 4) { g = b.i; texte = `${a.l} has ${a.ds} straight starts: he’s earned a night off.`; }
    else if (a.c < 80) { g = b.i; texte = `${a.l} is at ${Math.round(a.c)}% condition.`; }
    else if (a.joue) { g = b.i; texte = `${a.l} is playing hurt.`; }
    return { g, texte, gardiens: [a.i, b.i] };
  }
  // Celle des trois premières unités qui se défend le mieux
  function defensif(S, unites) { const v = u => avg(u.map(i => S.P[i].a[8] * .6 + S.P[i].a[9] * .2 + S.P[i].a[4] * .2)); return [0, 1, 2].reduce((m, x) => v(unites[x]) > v(unites[m]) ? x : m, 0); }
  const valeur = (a, m) => a * m[0] * m[1] * m[2] * m[3] * m[4] * m[5] * m[6] * m[7] * m[8] * m[9] * m[10];
  class Match {
    constructor(S, h, a, playoff) {
      this.S = S; this.arb = arbitre(S, h); this.po = playoff; this.t = 0; this.per = 1; this.over = false; this.x = ''; this.log = []; this.shots = [];
      this.sd = [h, a].map((t, k) => {
        const L = gameLines(S, t), T = planDuMatch(S, t, k ? h : a, !k).T, prev = S.lastG?.[t];
        const aj = playoff ? ajustement(S, t) : null, suite = k2 => playoff || S.gap >= 5 ? 0 : S.P[k2].ds || 0;
        const g = gardienPrevu(S, t, playoff, L);
        const s = { k, t, L, T, g, aj: chambre(S, t, AJUSTEMENTS[aj]), sc: 0, sog: [0], pen: [], pp: [0, 0], b: {}, fx: {}, pulled: false, gd: N(0, 1.5 - S.P[g].a[5] * .06) + (R() < .05 ? 1.6 : 0), used: [g], use: Math.max(0, suite(g) - 4), hurt: new Set(), bench: new Set(), sit: {}, av: {}, home: k === 0 ? 1.025 : .985, dif: elanDiff(S, t, k === 0 ? a : h) };
        [...L.F.flat(), ...L.D.flat()].forEach(i => s.b[i] = sStat()); L.G.forEach(i => s.b[i] = gStat());
        // Voyage, décalage et matchs rapprochés : les jambes sont lourdes
        s.vide = voyage(S, t, h).facteur; s.pers = Pers_().pourMatch(S, t); if (s.pers) s.gd += s.pers.cnf * .03;
        // Le plan suit-il le système du coach ? Et le regain après un congédiement
        const k9 = S.bancs && Entraineurs_(); if (k9) { s.coach = k9.notes(k9.coach(S, t)); if (t === S.me ? S.chambre?.yr === S.yr && S.chambre.boude > S.d : S.bureaux?.[t]?.chambre?.boude > S.d) s.coach.mot -= 3; } // vexé que le DG joue dans ses plates-bandes
        if (k9) s.banc = 1 + (k9.accord(S, t) - 2) * .006 + (s.coach.mot - 13) * .002 + ((t === S.me ? S.regain : S.bureaux?.[t]?.regain) ? .025 : 0);
        s.base = T; this.refit(s); return s;
      });
      this.mom = 0; // l'élan : positif pour l'équipe locale, négatif pour les visiteurs
      this.goals = []; this.pens = []; this.pushLog('per', null, 'Opening faceoff.');
      // Un gardien en séquence, ça se sait dès le début du match
      for (const s of this.sd) { const g = this.p(s.g).gar; if (g) this.pushLog('info', s.k, g.v > 0 ? `${this.nm(s.g)} has been on fire for a few games.` : `${this.nm(s.g)} has been struggling for a few games.`); }
      // La température du match : un coup salaud la fait monter, et les clubs s'en souviennent au suivant
      const r = S.rancunes?.[paire(h, a)];
      this.chaud = r && r.yr === S.yr ? r.n * .7 : 0; this.riposte = null; this.sale = null;
      // Une rivalité : la glace est plus chaude, et la foule pousse le club local dès la mise au jeu
      const riv = h === S.me || a === S.me ? rivalite(S, h === S.me ? a : h) : null; this.rival = !!riv;
      if (riv) { if (riv.k !== 'rancune') this.chaud = Math.max(this.chaud, .55); this.elan(0, .12); }
      this.avantMatch();
      this.comptes();
      if (riv && riv.k !== 'rancune') this.pushLog('info', null, riv.k === 'series' ? 'Rivalry game: these two teams know each other all too well from the playoffs.' : 'Rivalry game: the two cities are neighbors, and the crowd is already on its feet.');
      if (r && r.yr === S.yr) this.pushLog('info', null, `Neither team has forgotten ${r.mot}. There’s tension in the air.`);
    }
    // Cérémonies, anciens de retour, et la blessure de dernière minute à l'échauffement
    avantMatch() {
      const S = this.S, [A, B] = this.sd, nick = S.teams[A.t].nick;
      if (!this.po && R() < .04) this.pushLog('info', A.k, pick([`Before the game, the ${nick} retire the number of one of their own: the whole arena is standing.`, 'A moment of silence in memory of a builder of the game.', `Pregame ceremony: the ${nick} honor a former member of the organization.`]));
      this.retrouvailles();
      const ancien = [...B.L.F.flat(), ...B.L.D.flat(), B.g].map(i => this.p(i)).find(p => p.ex?.t !== A.t && p.car?.some(c => c.t === A.t && c.s?.[0] >= 20));
      if (ancien) { const aime = R() < .7; this.pushLog('info', aime ? B.k : A.k, `${this.nm(ancien.i)} returns to his old city: ${aime ? 'a warm ovation from the crowd.' : 'he’s booed from his very first shift.'}`); }
      // Un auxiliaire malade à l'échauffement : trop tard pour un rappel, le gardien d'urgence s'habille
      for (const s of this.sd) if (!this.po && R() < .0015) { const g = s.L.G.find(i => i !== s.g), u = urgenceG(S, s.t).i; if (g === undefined || g === u) continue; s.L.G = s.L.G.map(i => i === g ? u : i); delete s.b[g]; s.b[u] = gStat(); this.pushLog('info', s.k, `${this.nm(g)} is sick in warm-up. ${this.p(u).f} ${this.p(u).l}, ${this.p(u).metier}, takes a seat at the end of the bench wearing number 00.`); }
      for (const s of this.sd) {
        if (R() >= .012) continue;
        const L = s.L, habilles = new Set([...L.F.flat(), ...L.D.flat()]), i = pick([...habilles]), D = L.D.flat().includes(i);
        const c = roster(S, s.t).filter(p => p.p !== 'G' && (p.p === 'D') === D && !habilles.has(p.i) && !absent(S, p)).sort((a, b) => raw(b) - raw(a))[0];
        if (!c) continue;
        const change = l => l.map(x => x === i ? c.i : x);
        for (const k of ['F', 'D', 'PP', 'PK', 'SX']) if (L[k]) L[k] = L[k].map(change);
        delete s.b[i]; s.b[c.i] = sStat();
        (this.inj ||= []).push([i, ri(1, 6), 'injury suffered in warm-up', 1, 0]);
        this.pushLog('inj', s.k, `${this.nm(i)} gets hurt in warm-up: ${this.nm(c.i)} replaces him at the last minute.`);
      }
    }
    // Les deux premiers matchs contre l'ancien club ne sont pas des matchs comme les autres
    retrouvailles() {
      const S = this.S; suivreClubs(S);
      for (const s of this.sd) for (const id in s.b) {
        const p = this.p(+id), o = this.sd[1 - s.k]; if (!retourne(S, p, o.t) || (p.p === 'G' && +id !== s.g)) continue;
        const H = o.k === 0 && (o.t === S.me ? S.hommage : S.bureaux?.[o.t]?.hommage), salue = H && H.i === p.i && H.d === S.d && H.yr === S.yr, x = p.ex, club = S.teams[o.t];
        (this.retro ||= {})[id] = 1 + (elanRetour(p, salue) - 1) * (x.n ? .5 : 1);
        if (salue) { o.home = 1.012; this.pushLog('info', s.k, `A video welcomes ${this.nm(+id)} back. He salutes the crowd, hand on his heart.`); }
        else if (!x.n) this.pushLog('info', s.k, o.k === 0 ? (x.h === 'fache' ? `${this.nm(+id)} returns to his old city. He’s booed from his very first shift.` : `${this.nm(+id)} returns to his old city. The crowd stands to applaud him.`) : `${this.nm(+id)} faces the ${club.nick}, his former team, for the first time.`);
      }
    }
    // Un joueur qui a fait mal se le fait rappeler : le club de sa victime l'a dans sa mire
    comptes() {
      const S = this.S;
      this.cible = null;
      for (const s of this.sd) for (const id in s.b) {
        const p = this.p(+id), c = p.compte, o = this.sd[1 - s.k];
        if (!c || c.t !== o.t || c.yr < S.yr - 1) continue;
        const v = this.p(c.v);
        this.chaud = Math.min(3, this.chaud + .9); this.cible = { i: +id, k: s.k };
        this.pushLog('info', o.k, `The ${S.teams[o.t].nick} haven’t forgotten what ${this.nm(+id)} did to ${this.nm(c.v)}. This could be a heated night.`);
        if (s.k === 1) this.pushLog('info', 0, `${this.nm(+id)} is booed every time he touches the puck.`);
        if (o.b[v.i]) this.pushLog('info', o.k, `${this.nm(v.i)} is face to face with the man who hurt him, and he’s out for blood.`);
      }
    }
    // Dès que le visé saute sur la glace, quelqu'un vient le chercher
    reglerCompte(u) {
      const c = this.cible;
      if (!c || this.per > 3 || !u[c.k].includes(c.i) || R() >= .08) return;
      this.cible = null;
      const dur = [...u[1 - c.k]].sort((a, b) => this.p(b).a[12] - this.p(a).a[12])[0];
      if (dur === undefined) return;
      const l = [null, null]; l[c.k] = [c.i]; l[1 - c.k] = [dur];
      if (R() < .6 && this.jeter(l, `${this.nm(dur)} goes after ${this.nm(c.i)}. `)) return;
      this.sd[1 - c.k].b[dur][10]++;
      this.pushLog('hit', 1 - c.k, `${this.nm(dur)} doesn’t miss ${this.nm(c.i)}: a thunderous hit, and the bench loves it.`);
      this.elan(1 - c.k, .3);
    }
    refit(s) { for (const k of ['fore', 'style', 'pp', 'pk']) s.fx[k] = tacFit(this.S, s.t, k, s.T[k]); }
    p(i) { return this.S.P[i]; }
    nm(i) { const p = this.p(i); return p.f[0] + '. ' + p.l; }
    pushLog(ty, k, x, big) { this.log.push({ ty, k, x, big, per: this.per, t: this.t }); }
    len() { return this.per <= 3 || this.po ? 1200 : 300; }
    // Valeur d'un attribut selon la condition, la forme et le temps joué dans le match
    ef(s, i, k) { const p = this.p(i), toi = (s.b[i][14] || 0) / 60, lim = p.p === 'D' ? 22 : 17; return p.a[k] * (1 + ((p.moral ?? 70) - 70) * .0012 + (p.chim || 0)) * (.86 + .14 * p.c / 100) * (p.grippe ? p.grf ?? .9 : 1) * (p.joue ? p.joue.f ?? .92 : 1) * (s.vide || 1) * (s.banc || 1) * (p.chouchou ? 1.02 : p.froid ? .985 : 1) * (this.retro?.[i] || 1) * (p.cache ? .93 : 1) * (1 + p.fo * .012) * (1 - Math.max(0, toi - lim) * .006); }
    // Les mêmes facteurs que ef, calculés une fois quand on lit plusieurs attributs. L'ordre compte, au dernier chiffre près : garder les deux pareils.
    effets(s, i) { const p = this.p(i), toi = (s.b[i][14] || 0) / 60, lim = p.p === 'D' ? 22 : 17; return [1 + ((p.moral ?? 70) - 70) * .0012 + (p.chim || 0), .86 + .14 * p.c / 100, p.grippe ? p.grf ?? .9 : 1, p.joue ? p.joue.f ?? .92 : 1, s.vide || 1, s.banc || 1, p.chouchou ? 1.02 : p.froid ? .985 : 1, this.retro?.[i] || 1, p.cache ? .93 : 1, 1 + p.fo * .012, 1 - Math.max(0, toi - lim) * .006]; }
    // Le sang-froid compte quand le match est serré en fin de rencontre ; en séries, les compétitifs montent d'un cran
    clutch(p) { return this.per >= 3 && Math.abs(this.sd[0].sc - this.sd[1].sc) <= 1 ? ecarts(p).sfr / 12 + (this.po ? traits(p).c * .5 : 0) : 0; }
    // Un avantage en cours : qui en profite, à combien on joue et le temps qui reste. Le gardien retiré ne compte pas.
    avantage() {
      const plein = this.per > 3 && !this.po ? 3 : 5, compte = x => this.sd.map(s => Math.max(3, plein - Math.min(2, s.pen.filter(p => p.left > x).length)));
      const n = compte(0), k = n[0] > n[1] ? 0 : 1; if (n[0] === n[1] || this.over) return null;
      const reste = this.sd.flatMap(s => s.pen.map(p => p.left)).sort((a, b) => a - b).find(x => compte(x).some((v, i) => v !== n[i]));
      return { k, n: [n[k], n[1 - k]], reste };
    }
    strength(s) { return Math.max(3, (this.per > 3 && !this.po ? 3 : 5) - Math.min(2, s.pen.length)); }
    // L'unité la plus fiable défensivement
    defensif(s, unites) { return defensif(this.S, unites); }
    ice(s, n, foe) {
      // Seuls les joueurs habillés ce soir peuvent sauter sur la glace
      const L = s.L, ok = i => s.b[i] && !s.pen.some(p => p.i === i) && !s.hurt.has(i) && !s.bench.has(i) && !s.sit[i]; let u;
      if (n > foe && n >= 4) { u = L.PP[R() < VEDETTE.an ? 0 : 1]; s.ln = -1; }
      else if (n < foe) { u = L.PK[R() < .55 ? 0 : 1]; s.ln = -2; }
      else { const w = USE[s.T.use]; let l = wpick([0, 1, 2, 3], x => w[x]), d = wpick([0, 1, 2], x => [.35, .335, .315][x]);
        const eux = this.sd[1].ln;
        if (s.k === 0 && n === 5 && foe === 5 && eux === 0 && R() < .7) { if (s.T.vs) [l, d] = s.T.vs; else if (s.T.conf === 'def') { l = this.defensif(s, L.F); d = this.defensif(s, L.D); } else if (s.T.conf === 'force') { l = 0; d = 0; } }
        s.ln = l; u = n === 3 ? [L.F[l % 2][1], L.F[l % 2][R() < .5 ? 0 : 2], [...L.D[d % 2]].sort((a, b) => raw(this.p(b)) - raw(this.p(a)))[0]] : [...L.F[l], ...L.D[d]]; if (n === 4) u = [L.F[l][1], L.F[l][0], ...L.D[d]]; }
      u = u.filter(ok).slice(0, n + (s.pulled ? 1 : 0)); const want = n + (s.pulled ? 1 : 0);
      // Le gardien au banc : le patineur de plus suit la liste de priorité du DG
      if (s.pulled) for (const i of L.SX?.[0] || []) if (u.length < want && ok(i) && !u.includes(i)) u.push(i);
      if (u.length < want) for (const i of [...L.F.flat(), ...L.D.flat()]) { if (u.length >= want) break; if (ok(i) && !u.includes(i)) u.push(i); }
      return u;
    }
    // Un défenseur du mauvais côté de sa paire joue sur son revers
    revers(s, i) { return this.p(i).p === 'D' && s.L.D.some(l => { const x = l.indexOf(i); return x >= 0 && malPlace(this.p(i), x); }); }
    rate(s, u) {
      const f = [], d = []; u.forEach((i, x) => (this.p(i).p === 'D' ? d : f).push(i));
      const sl = ['LW', 'C', 'RW'], lien = i => { const g = f.includes(i) ? f : d; let x = 0; if (g.some(j => j !== i && this.duoDe(i, j))) x += .01; if (g.some(j => j !== i && this.compatDe(i, j))) x += .005; return x; };
      const cotes = i => { const a = this.p(i).a, m = this.effets(s, i), l = 1 + lien(i), r = s.ln >= 0 && d.length === 2 && d.includes(i) && this.revers(s, i) ? COTE : 1, p = s.ln >= 0 && f.includes(i) ? fit(this.p(i), sl[s.L.F[s.ln]?.indexOf(i)] || '*') : 1, e = k => valeur(a[k], m) * l * r * p, e4 = e(4);
        return { off: .25 * e(0) + .25 * e(1) + .2 * e(2) + .15 * e(3) + .15 * e4, df: .5 * e(8) + .2 * e4 + .15 * e(6) + .1 * e(7) + .05 * e(9) }; };
      const cf = f.map(cotes), cd = d.map(cotes), off = x => x.off, df = x => x.df;
      const o = f.length ? avg(cf.map(off)) * .7 + (d.length ? avg(cd.map(off)) : 9) * .3 : avg(cd.map(off)), q = (f.length ? avg(cf.map(df)) : 10) * .4 + (d.length ? avg(cd.map(df)) : 9) * .6;
      return { o, d: q, x: f.length ? Math.max(0, Math.max(...cf.map(off)) - VEDETTE.seuil) : 0 };
    }
    // Compatriotes : même pays, même équipe. Liés à l'équipe, donc ils ne suivent pas un échange.
    compatDe(i, j) { const a = this.p(i), b = this.p(j); return !!a && !!b && a.t >= 0 && a.t === b.t && a.pays === b.pays; }
    duoDe(i, j) { const r = this.S.liens?.[paire(i, j)]; return !!r && r.f >= LIEN.duo; }
    riv(u) { const [a = [], b = []] = u; return a.some(i => b.some(j => (this.S.liens?.[paire(i, j)]?.h || 0) >= LIEN.riv)); }
    // Fin de match : deux joueurs sur une même ligne se rapprochent ; ceux qui se séparent, un peu ; les rancunes s'estompent
    liensMaj() {
      // Le retour contre l'ancien club compte une fois joué ; les matchs d'un DG gardent ce qu'il a fait
      if (this.retro) {
        const l = Object.keys(this.retro).map(Number).map(i => { const k = this.sd[0].b[i] ? 0 : 1, b = this.sd[k].b[i], G = this.p(i).p === 'G'; this.p(i).ex.n++; return { i, k, b: G ? 0 : b?.[1] || 0, a: G ? 0 : b?.[2] || 0, gagne: this.sd[k].sc > this.sd[1 - k].sc }; });
        if (this.sd.some(s => humain(this.S, s.t))) this.S.retours = [...(this.S.retours || []).slice(-3), { yr: this.S.yr, h: this.sd[0].t, a: this.sd[1].t, l }];
      }
      const S = this.S, R = S.liens ||= {}, vus = new Set(), equipes = new Set(this.sd.map(s => s.t));
      for (const s of this.sd) for (const ligne of [s.L.F[0], s.L.F[1], s.L.D[0]]) for (let x = 0; x < ligne.length; x++) for (let y = x + 1; y < ligne.length; y++) {
        const k = paire(ligne[x], ligne[y]); vus.add(k); const r = R[k] ||= { f: 0, h: 0, yr: S.yr }; if (r.f < LIEN.duo && r.f + 2 >= LIEN.duo) r.o = [S.yr, auj(S)]; r.f = Math.min(100, r.f + 2); r.m = (r.m || 0) + 1; r.yr = S.yr; }
      // Les buts qu'ils fabriquent ensemble font partie de leur histoire
      for (const g of this.goals) for (const p of [g[4], g[5]]) if (p >= 0) { const k = paire(g[3], p); if (vus.has(k)) R[k].b = (R[k].b || 0) + 1; }
      for (const k in R) {
        const [a, b] = k.split('-').map(Number), r = R[k];
        if (!vus.has(k) && S.P[a]?.t >= 0 && S.P[a].t === S.P[b]?.t && equipes.has(S.P[a].t)) r.f = Math.max(0, r.f - 1);
        // Une rancune s'use quand l'un des deux joue, un peu plus vite entre coéquipiers
        if (r.h && (equipes.has(S.P[a]?.t) || equipes.has(S.P[b]?.t))) { const meme = S.P[a]?.t === S.P[b]?.t; r.h = Math.max(0, +(r.h - (meme ? .7 : .12)).toFixed(2)); if (!r.h) { delete r.c; delete r.n; } }
        if (!r.f && !r.h) delete R[k];
      }
    }
    // Les deux gardiens sont blessés : le gardien d'urgence descend des gradins
    swapGoalie(k, urgent) { const s = this.sd[k]; let o = s.L.G.find(i => i !== s.g); if (o === undefined || this.p(o).inj || s.hurt.has(o) || (!urgent && this.p(o).ebug !== undefined)) { if (!urgent || this.p(s.g).ebug !== undefined) return false; o = urgenceG(this.S, s.t).i; s.b[o] ||= gStat(); } if (this.p(o).ebug !== undefined) { this.pushLog('info', k, `${this.nm(s.g)} can’t continue. ${this.p(o).f} ${this.p(o).l}, ${this.p(o).metier} during the week, pulls on number 00.`); this.urgences = [...(this.urgences || []), [o, s.t]]; } s.g = o; if (!s.used.includes(o)) s.used.push(o); s.gd = N(0, 1.2); this.pushLog('info', k, `${this.nm(o)} takes over in net.`);
      // Un changement de gardien réveille le banc, mais une seule fois par match
      if (!s.reveil) { s.reveil = true; this.elan(k, .3); } return true; }

    // Un but, un gros arrêt ou une bagarre font pencher la glace, puis l'élan retombe
    elan(k, x) {
      this.mom = clamp(this.mom + (k ? -x : x), -1, 1);
      if (Math.abs(this.mom) > .7 && this.pris !== Math.sign(this.mom)) { this.pris = Math.sign(this.mom); const s = this.sd[this.pris > 0 ? 0 : 1]; this.pushLog('info', s.k, `The ${this.S.teams[s.t].nick} have the wind at their backs.`); }
    }
    // Le temps d'arrêt, une fois par match : on calme le jeu et on relance les siens
    tempsArret(k) {
      const s = this.sd[k]; if (s.to || this.over) return false;
      s.to = true; this.mom *= .3; this.elan(k, Math.max(.1, .25 + ((s.coach?.mot ?? 13) - 13) * .02));
      this.pushLog('info', k, `Timeout, ${this.S.teams[s.t].nick}.`); return true;
    }
    step() {
      if (this.over) return; if (this.dg != null) { this.coups = []; this.tirsVus = []; this.gelVu = null; } // ce que le match en continu montrera
      this.mom *= .95; const [A, B] = this.sd, left = this.len() - this.t, S = this.S;
      // Le banc adverse (ou les deux, en simulation) prend son temps d'arrêt quand la glace penche trop
      for (const s of this.sd) if (s.k !== this.dg && !s.to && this.per === 3 && (s.k ? this.mom : -this.mom) > .45 && s.sc <= this.sd[1 - s.k].sc) this.tempsArret(s.k);
      for (const s of this.sd) { // retrait du gardien
        const o = this.sd[1 - s.k], df = o.sc - s.sc, auto = this.per === 3 && df > 0 && df <= 2 && s.T.pull > 0 && left <= s.T.pull * 60 + (df === 2 ? 40 : 0), was = s.pulled;
        s.pulled = this.per === 3 && df > 0 ? (s.man ?? auto) : false; if (s.pulled && !was) this.pushLog('info', s.k, `The ${S.teams[s.t].nick} goalie heads to the bench for an extra attacker.`);
      }
      const n = this.sd.map(s => this.strength(s)), ub = this.ice(this.sd[1], n[1], n[0]), u = [this.ice(this.sd[0], n[0], n[1]), ub];
      // La présence qui a dégagé reste sur la glace, à moins qu'une punition ou une blessure change le compte
      const k9 = this.coince; if (k9 != null) { const s = this.sd[k9], reste = this.on[k9].filter(i => !s.hurt.has(i) && !s.pen.some(p => p.i === i)); if (reste.length === u[k9].length) u[k9] = reste; }
      const rt = this.sd.map((s, k) => this.rate(s, u[k])); this.on = u; this.n = n;
      this.sd.forEach((s, k) => { u[k].forEach(i => s.b[i][14] += STEP); if (!s.pulled) s.b[s.g][7] += STEP; });
      const stop = this.t % 60 === 0; if (stop) this.faceoff(u);
      // Une mise au jeu à montrer : au début d'une période, ou dans la zone du club puni
      if (this.dg != null && (this.t === 0 || this.puni != null)) { const q = this.t === 0 ? null : this.puni, k = stop ? this.fw : this.ron?.k; if (k != null) (this.films ||= []).push({ type: 'mise', k, x: q === null ? 0 : q ? 69 : -69, y: q === null ? 0 : this.t / STEP % 2 ? 22 : -22, c: this.sd.map((s, n) => u[n].reduce((a, b) => this.p(b).a[10] > this.p(a).a[10] ? b : a)), u: u.map(l => [...l]), g: this.sd.map(s => s.pulled ? null : s.g), per: this.per, t: this.t, sh: -1 }); } this.puni = null;
      this.baton(u, n);
      const but = this.sequence(u, n, rt, stop);
      if (this.attente) return;
      this.apres?.(); this.apres = null;
      if (but && this.per > 3) return this.finish('P');
      this.suite(u, n);
    }
    // La fin de la tranche de jeu, après les tirs
    suite(u, n) {
      const p0 = this.pens.length;
      this.extras(u, n);
      if (this.over) return;
      // Après une punition, la mise au jeu se fait dans la zone du club puni
      if (this.pens.length > p0) { this.engager(u, this.pens[p0][0]); this.puni = this.pens[p0][0]; }
      if (Math.abs(n[0] - n[1]) >= 2) { if (!this.dit53) { const k = n[0] > n[1] ? 0 : 1; this.pushLog('info', k, `Two-man advantage for the ${this.S.teams[this.sd[k].t].nick}!`); } this.dit53 = true; } else this.dit53 = false;
      if (this.per === 3 && this.len() - this.t === 60) this.pushLog('info', null, 'Last minute of play in the third period.');
      this.brise = null; this.coince = null;
      this.arrets();
      this.foule();
      this.t += STEP;
      for (const s of this.sd) for (const i in s.sit) if ((s.sit[i].left -= STEP) <= 0) { if (s.sit[i].mot) this.pushLog('info', s.k, s.sit[i].mot); delete s.sit[i]; }
      for (const s of this.sd) s.pen = s.pen.filter(p => (p.left -= STEP) > 0);
      if (this.t >= this.len()) this.endPeriod();
    }
    faceoff(u) {
      const c = this.sd.map((s, k) => [...u[k]].sort((a, b) => this.p(b).a[10] - this.p(a).a[10])[0]), v = this.sd.map((s, k) => this.ef(s, c[k], 10));
      const w = R() < clamp(.5 + (v[0] - v[1]) * .022, .25, .75) ? 0 : 1; this.fw = w; c.forEach((i, k) => { this.sd[k].b[i][13]++; if (k === w) this.sd[k].b[i][12]++; });
    }
    // Ce qui pousse un camp : r, la fréquence de ses tirs, et q, leur qualité
    facteurs(k, u, n, rt) {
      const s = this.sd[k], o = this.sd[1 - k], T = s.T, V = o.T; let r = Math.exp(ECART_FORCE * (rt[k].o - rt[1 - k].d)) * s.home * (s.dif || 1), q = 1 + VEDETTE.ligne * rt[k].x;
      const f = s.fx, g = o.fx;
      r *= 1 + .09 * (k ? -this.mom : this.mom);
      // Le trio défensif étouffe la vedette ; le duel de premiers trios ouvre le jeu
      if (n[k] === n[1 - k] && this.sd[1].ln === 0 && V.conf === 'force' && this.sd[0].ln === 0) r *= 1.06;
      if (n[k] === n[1 - k]) {
        r *= 1 + (T.ment - 3) * .045; q *= 1 + (V.ment - 3) * .04; r *= 1 - (V.phys - 3) * .012;
        if (n[k] === 3) { r *= 1.4; q *= 2.15; } if (n[k] === 4) { r *= 1.05; q *= 1.12; }
      } else if (n[k] > n[1 - k]) {
        const two = n[k] - n[1 - k] > 1; r *= two ? 2.2 : 1.62; q *= two ? 1.7 : 1.22;
        if (unCote(this.S, u[k])) q *= .93;
        q *= 1 + .13 * f.pp + .1 * (this.S.teams[s.t].prep?.spe || 0); if (V.pk === 'agr') { r *= .86; q *= 1.12; } if (V.pk === 'dia') r *= .97; q *= 1 - .11 * g.pk - .08 * (this.S.teams[o.t].prep?.spe || 0);
      } else { r *= V.pp === 'umb' ? .17 : .21; q *= 1.15; }
      // L'entraîneur : son attaque contre la défense adverse, et ses unités spéciales à 5 contre 4
      const ca = s.coach, cd = o.coach;
      if (ca && cd) { q *= 1 + .004 * (ca.att - 13) - .004 * (cd.def - 13); if (n[k] > n[1 - k]) q *= 1 + .008 * (ca.spe - 13) - .008 * (cd.spe - 13); }
      // Le personnel : de petits riens qui s'additionnent
      const pa = s.pers, pb9 = o.pers;
      if (pa && pb9) { q *= n[k] > n[1 - k] ? 1 + .008 * (pa.an - pb9.dn) : n[k] === n[1 - k] ? 1 + .0025 * pa.cre + .0015 * pa.chi : 1; q *= 1 + .0012 * pa.aig + (this.per > 1 ? .002 * pa.pre : 0); }
      // En avantage numérique, l'écart entre les clubs compte, mais moins qu'à forces égales : personne ne finit une saison à 35 % ou à 92 %
      if (n[k] > n[1 - k]) { const deux = n[k] - n[1 - k] > 1, r0 = deux ? 2.2 : 1.62, q0 = deux ? 1.7 : 1.22; r = r0 * Math.pow(r / r0, SPECIALES); q = q0 * Math.pow(q / q0, SPECIALES); }
      if (s.pulled) { r *= 1.42; q *= 1.05; } if (o.pulled) r *= .62;
      const sys = this.S.teams[o.t].prep?.sys || 0; r *= 1 - .07 * sys; q *= 1 - .05 * sys; // système défensif pratiqué
      r *= (s.aj?.pr || 1) * (o.aj?.cr || 1); q *= (s.aj?.pq || 1) * (o.aj?.cq || 1);
      const ds = o.sc - s.sc;
      // À égalité en troisième, personne ne veut perdre le point : on joue serré
      if (this.per === 3 && !ds && !this.po) r *= .72;
      { const e = clamp(ds, -4, 3) * POINTAGE[Math.min(3, this.per)]; r *= 1 + e; if (e < 0) q *= 1 + e * .5; }
      // Devant des joueurs épuisés ou désarmés, les chances se multiplient
      if (this.coince === 1 - k) r *= 1.35; if (this.brise === 1 - k) r *= 1.6; if (this.coince === k) r *= .6;
      r *= PERIODE[this.per] || 1;
      r *= (this.S.cal || CAL) * RYTHME;
      return { r, q };
    }
    /* ---------- Les séquences de jeu ----------
       La rondelle a un parcours : sortie de zone, entrée, présence, tir, retour. this.ron dit qui l'a, où elle est
       (D, N ou O, du point de vue de celui qui l'a), et ce qui vient d'arriver. */
    noterJeu(k, quoi, i) { const c = (this.jeu ||= [{}, {}])[k]; c[quoi] = (c[quoi] || 0) + 1; if (i != null) { const j = (c.par ||= {})[i] ||= {}; j[quoi] = (j[quoi] || 0) + 1; } }
    moyenne(k, u, ks) { const s = this.sd[k], l = u[k]; return l.reduce((t, i) => { const a = this.p(i).a, m = this.effets(s, i); return t + ks.reduce((x, c) => x + valeur(a[c], m), 0) / ks.length; }, 0) / (l.length || 1); }
    engager(u, z) { const c = this.sd.map((s, k) => Math.max(...u[k].map(i => this.ef(s, i, 10)))); const k = R() < clamp(.5 + (c[0] - c[1]) * .022, .25, .75) ? 0 : 1; this.ron = { k, z: z == null ? 'N' : z === k ? 'O' : 'D' }; }
    sequence(u, n, rt, stop) {
      const F = this.sd.map((s, k) => this.facteurs(k, u, n, rt)), force = i => this.p(i).p !== 'D';
      if (stop || !this.ron) { const z = this.ron ? (this.ron.z === 'O' ? this.ron.k : this.ron.z === 'D' ? 1 - this.ron.k : null) : null; const k = this.fw ?? (R() < .5 ? 0 : 1); this.ron = { k, z: z == null ? 'N' : z === k ? 'O' : 'D' }; }
      // Le jeu continue d'une présence à l'autre : ceux qui sont rentrés au banc cèdent leur place à ceux qui sautent sur la glace
      { const r = this.ron, la = (i, k) => u[k].includes(i) ? i : pick(u[k]); if (r.cadeau) r.cadeau = { de: la(r.cadeau.de, 1 - r.k), a: la(r.cadeau.a, r.k) }; if (r.de != null) r.de = la(r.de, 1 - r.k); }
      const serre = this.per === 3 && !this.po && this.sd[0].sc === this.sd[1].sc ? .6 : 1;
      let temps = STEP;
      while (temps > 0) {
        const { k, z } = this.ron, o = 1 - k, s = this.sd[k], d = this.sd[o], T = s.T, V = d.T, plus = n[k] - n[o];
        // Ses avants quand il y en a sur la glace, sinon tout le monde
        const av = u[k].filter(force), porteurs = av.length ? av : u[k];
        if (z === 'D') {
          temps -= 6;
          const i = wpick(u[k], x => (this.p(x).p === 'D' ? 2 : .8) * (this.ef(s, x, 1) + 4)), pr = .88 + GLACE * .011 * ((this.ef(s, i, 1) + this.ef(s, i, 3) + this.ef(s, i, 4)) / 3 - 12) - GLACE * .009 * (this.moyenne(o, u, [4, 7]) - 11)
            - (s.ln >= 0 && this.revers(s, i) ? .07 : 0) - (V.fore === 'agr' ? .06 + .05 * d.fx.fore : V.fore === 'trap' ? -.045 : 0) + (plus > 0 ? .06 : 0) + (this.coince === k ? -.12 : 0);
          if (R() < clamp(pr, .55, .95)) { this.noterJeu(k, 'sortie', i); this.ron = { k, z: 'N', vite: V.fore === 'agr' && R() < .11 ? 1 : 0 }; }
          else if (plus < 0 && R() < .75) { this.ron = { k: o, z: 'D' }; temps -= 5; } // en désavantage, on dégage
          else { const v = wpick(u[o].filter(force).length ? u[o].filter(force) : u[o], x => this.ef(d, x, 8) + this.ef(d, x, 4)); this.noterJeu(k, 'perte', i); this.noterJeu(o, 'vol', v); this.ron = { k: o, z: 'O', cadeau: { de: i, a: v } }; }
        } else if (z === 'N') {
          temps -= 5;
          const i = wpick(porteurs, x => this.ef(s, x, 2) + this.ef(s, x, 4)), def = u[o].filter(x => this.p(x).p === 'D'), dv = def.length ? avg(def.map(x => this.ef(d, x, 4))) : 11;
          if (this.ron.vite) {
            const vit = this.ef(s, i, 4) + dh(this.p(i), 'vit') + dh(this.p(i), 'acc'), ech = clamp(serre * .06 * Math.exp(.11 * (vit - dv - 1)) * (V.fore === 'trap' ? .7 : 1) * (1 + (V.ment - 3) * .04) * (plus < 0 ? .5 : 1), .01, .3);
            if (R() < ech) { temps -= 3; const r = this.tirer(k, u, n, F[k].q, { type: 'echappee', sh: i, de: this.ron.de }); if (r !== 'suite') return r; continue; }
            if (R() < serre * .2 * (1 + (V.ment - 3) * .03) * (plus < 0 ? .2 : 1)) { temps -= 3; const r = this.tirer(k, u, n, F[k].q, { type: 'surnombre', a: i, de: this.ron.de }); if (r !== 'suite') return r; continue; }
          }
          const fond = plus > 0 ? .25 : T.style === 'dump' ? .72 : T.style === 'ctrl' ? .2 : .42;
          if (R() < fond) { // la rondelle au fond
            const pr = .4 + GLACE * .013 * (this.moyenne(k, u, [4, 6, 7]) - this.moyenne(o, u, [4, 6, 1])) + (T.style === 'dump' ? -.025 + .03 * s.fx.style : 0) + (T.fore === 'agr' ? .09 + .025 * s.fx.fore : T.fore === 'trap' ? -.1 : 0) - (V.fore === 'trap' ? .06 + .03 * d.fx.fore : 0) + plus * .05;
            this.ron = R() < clamp(pr, .15, .75) ? { k, z: 'O' } : { k: o, z: 'D' };
          } else {
            const pr = .66 + GLACE * .014 * ((this.ef(s, i, 2) + this.ef(s, i, 4)) / 2 - (def.length ? avg(def.map(x => (this.ef(d, x, 8) + this.ef(d, x, 4)) / 2)) : 11)) + (T.style === 'ctrl' ? .06 + .03 * s.fx.style : 0) - (V.fore === 'trap' ? .11 + .06 * d.fx.fore : 0) + plus * .05;
            if (R() < clamp(pr, .35, .92)) { this.noterJeu(k, 'entree', i); this.ron = { k, z: 'O', controle: 1 }; }
            else { this.noterJeu(k, 'perte', i); this.ron = { k: o, z: 'N', vite: 1, de: i }; }
          }
        } else {
          temps -= 8;
          const c = this.ron.cadeau, rr = F[k].r * (T.style === 'vol' ? 1.085 : T.style === 'ctrl' ? .85 : 1);
          if (c && R() < .4 * serre * (plus < 0 ? .4 : 1)) { this.ron = { k, z: 'O' }; const r = this.tirer(k, u, n, F[k].q, { type: 'revirement', sh: c.a, de: c.de }); if (r !== 'suite') return r; continue; }
          if (R() < clamp(CADENCE * Math.pow(rr, .75), .05, .85)) { this.ron = { k, z: 'O', temps: (this.ron.temps || 0) + 1 }; const r = this.tirer(k, u, n, F[k].q, { type: null }); if (r !== 'suite') return r; continue; }
          const garde = .56 + GLACE * .012 * (this.moyenne(k, u, [2, 6, 1]) - this.moyenne(o, u, [8, 6])) + plus * .06 + (T.ment - 3) * .012 - (T.fore === 'trap' ? .04 : 0);
          if (R() < clamp(garde, .25, .9)) this.ron = { k, z: 'O', temps: (this.ron.temps || 0) + 1 };
          else if (plus >= 0 && R() < .1 + (T.fore === 'agr' ? .05 : 0) + (T.ment - 3) * .008) { const i = wpick(u[k], x => 30 - this.ef(s, x, 1) - this.ef(s, x, 3) * .5); this.noterJeu(k, 'perte', i); this.ron = { k: o, z: 'N', vite: 1, de: i }; }
          else this.ron = { k: o, z: 'D' };
        }
      }
      return false;
    }
    // Comment le but est arrivé, avec celui qui a perdu la rondelle quand il y en a un
    raconter(type, sit, pass, sh, nez) {
      const de = sit.de != null ? this.nm(sit.de) : null;
      if (type !== 'echappee' && type !== 'revirement' && R() < .012) return 'with help from an opponent who puts it in his own net';
      return pick({
        echappee: de ? [`on a breakaway after a turnover by ${de}`, `alone in front after stripping ${de} of the puck`, `on a breakaway: ${de} got caught in the neutral zone`] : ['on a breakaway', 'alone in front of the goalie'],
        surnombre: de ? [`finishing an odd-man rush after ${de} lost the puck`, `on a two-on-one, off a turnover by ${de}`, `on the counterattack: ${de} had lost the puck`] : ['finishing an odd-man rush', 'on a two-on-one'],
        revirement: [`after a gift from ${de} in his own zone`, `off a bad breakout by ${de}`, `stealing the puck from ${de} near the net`],
        retour: sit.tireur === sh ? ['on his own rebound', 'picking up his own rebound'] : sit.tireur != null ? [`on the rebound of ${this.nm(sit.tireur)}’s shot`, 'jumping on a rebound'] : ['on a rebound'],
        deviation: pass !== null ? [`tipping ${this.nm(pass)}’s shot`, `with a tip in front on ${this.nm(pass)}’s shot`] : ['with a tip in front'],
        enclave: ['from the slot', 'from point-blank range', 'with a quick shot from the slot'],
        cercle: ['with a one-timer', 'with a wrister from the circle', 'from the top of the circle'],
        pointe: nez !== null && nez !== sh ? [`from the point, with ${this.nm(nez)} screening the goalie`, 'with a point shot', 'with a long shot through traffic'] : ['with a point shot', 'with a long shot']
      }[type]);
    }
    // Une chance arrêtée mérite parfois une ligne : toujours une échappée, les autres de temps en temps
    raterChance(k, type, sh, sit, film) {
      const g = this.nm(this.sd[1 - k].g), x = this.nm(sh), de = sit.de != null ? this.nm(sit.de) : null, nick = this.S.teams[this.sd[k].t].nick;
      if (R() >= ({ echappee: 1, surnombre: .4, revirement: .35, retour: .3, deviation: .2, enclave: .2 }[type] || 0)) return;
      if (film) this.films.push(film);
      this.pushLog('save', 1 - k, pick({
        echappee: [`${x} breaks away${de ? ` after a turnover by ${de}` : ''}, ${g} shuts the door.`, `${de ? `${de} loses the puck. ` : ''}${x} goes in alone, ${g} has the last word.`, `Breakaway for ${x}${de ? `, sprung by a mistake from ${de}` : ''}: save by ${g}.`],
        surnombre: [`Odd-man rush for the ${nick}${de ? ` off a turnover by ${de}` : ''}: ${g} robs ${x}.`, `Two-on-one${de ? `, ${de} lost the puck` : ''}. ${g} slides across and frustrates ${x}.`],
        revirement: [`${de} hands ${x} the puck in his own zone, ${g} bails out his teammate.`, `Bad breakout by ${de}: ${x} shoots right away, ${g} is there.`],
        retour: [`${x} jumps on the rebound, ${g} stretches out and stops it.`, `Big save by ${g} on ${x}’s rebound.`],
        deviation: [`${x} tips the shot in front, ${g} reacts in time.`],
        enclave: [`Big save by ${g} on ${x}.`, `${x} alone in the slot, ${g} shuts the door.`, `${g} robs ${x}.`]
      }[type]));
      if (k === 1 && R() < .12) { const n = this.p(this.sd[0].g).l; this.pushLog('info', 0, `The crowd chants: “${n}! ${n}!”`); }
    }
    // Un tir, d'où il vient et ce qu'il devient. Rend true (but), false (la tranche est finie) ou 'suite'.
    tirer(k, u, n, q, sit, reprise = 0) {
      const s = this.sd[k], o = this.sd[1 - k], T = s.T, V = o.T, av = u[k].filter(i => this.p(i).p !== 'D'), avant = av.length ? av : u[k], an = n[k] > n[1 - k];
      let { type } = sit;
      if (!type) { const D = u[k].some(i => this.p(i).p === 'D'); const c = an ? { '131': [.2, .56, .22], umb: [.2, .32, .46], ovl: [.27, .43, .28] }[T.pp] : { ctrl: [.42, .37, .31], vol: [.2, .37, .44] }[T.style] || [.23, .37, .4]; type = wpick(['enclave', 'cercle', 'pointe'], x => ({ enclave: c[0], cercle: c[1], pointe: D ? c[2] : 0 })[x]); }
      const tir = x => Math.pow(this.ef(s, x, 0) + 1.5, VEDETTE.tir), z = { echappee: 0, surnombre: 0, revirement: 0, retour: 0, deviation: 0, enclave: 0, cercle: 1, pointe: 2 }[type];
      const arr = u[k].filter(i => this.p(i).p === 'D'), passeur = l => l.length ? wpick(l, i => Math.pow(this.ef(s, i, 1) + this.ef(s, i, 3) * .6, VEDETTE.passe) * (this.p(i).p === 'D' ? .4 : 1)) : null;
      let sh = sit.sh, pass = null;
      if (sh == null) sh = type === 'pointe' && arr.length ? wpick(arr, tir) : type === 'surnombre' ? wpick(avant.filter(i => i !== sit.a).length ? avant.filter(i => i !== sit.a) : avant, tir) : type === 'cercle' || type === 'enclave' ? wpick(u[k], i => tir(i) * (this.p(i).p === 'D' ? (type === 'cercle' ? .5 : .2) : 1)) : wpick(avant, tir);
      let nez = null;
      // Un homme devant le filet peut dévier un tir de la pointe
      if (type === 'pointe') { nez = wpick(avant.length > 1 ? avant.filter(i => i !== sh) : avant, i => Math.pow(this.ef(s, i, 6) + 2, 2)); if (nez !== sh && R() < .14 + .012 * (this.ef(s, nez, 6) - 12)) { pass = sh; sh = nez; type = 'deviation'; } }
      const p = this.p(sh), rapide = type === 'echappee' || type === 'retour';
      if (pass === null) pass = type === 'surnombre' && sit.a !== sh ? sit.a : type === 'retour' ? sit.tireur : type === 'echappee' || type === 'revirement' ? (R() < .6 ? passeur(u[k].filter(i => i !== sh)) : null) : passeur(u[k].filter(i => i !== sh));
      if (pass === sh) pass = null;
      this.noterJeu(k, type, sh);
      const dir = k ? -1 : 1, x = dir * [ri(70, 84), ri(52, 76), ri(28, 50)][z], y = [ri(-8, 8), pick([-1, 1]) * ri(10, 27), ri(-32, 32)][z];
      const base = VALEUR[type] * (this.S.cag || 1) * q * (an ? AVANTAGE : 1), blk = wpick(u[1 - k], i => this.p(i).a[9] * (this.p(i).p === 'D' ? 1.7 : 1)), pb = rapide ? .02 : (z === 2 ? .37 : .235) * (.7 + this.p(blk).a[9] * .025) * (V.pk === 'box' && an ? 1.15 : 1);
      const xg = this.suivre(k, sh, u, n, base);
      if (R() < pb) { xg(false); o.b[blk][11]++; this.ron = R() < .5 ? { k, z: 'O' } : { k: 1 - k, z: 'D', vite: 0 }; return 'suite'; }
      xg(true);
      const post = R() < .018;
      if (post || R() < (rapide ? .2 : .235) - .004 * (p.a[0] + dh(p, z === 2 ? 'fpu' : 'ppu'))) { if (post) { this.pushLog('post', k, `${this.nm(sh)} hits the post!`); this.shots.push({ k, x, y, r: 'm', per: this.per, t: this.t }); } this.ron = R() < .45 ? { k, z: 'O' } : { k: 1 - k, z: 'D' }; return 'suite'; }
      s.b[sh][5]++; s.sog[this.per - 1] = (s.sog[this.per - 1] || 0) + 1;
      const helpers = u[k].filter(i => i !== sh); let goal;
      if (o.pulled) goal = R() < .62;
      else {
        const G = this.p(o.g), gk = ['0', '1', '2', '3', '4'].reduce((v, i) => v + G.a[i] * [.32, .3, .15, .1, .13][i], 0) * (.9 + .1 * G.c / 100) - (G.joue ? .8 : 0) + o.gd - Math.min(1.5, o.use * .5) + G.fo * .25 + (G.gar?.v || 0) + ((G.moral ?? 70) - 70) * .012;
        // Même le dernier gardien de la ligue reste un professionnel : sous 11,5, l'écart compte moins
        const mains = (dh(p, 'vit') + dh(p, 'acc') + dh(p, 'agi') + dh(p, 'fei') + dh(p, 'con') + dh(p, 'coo')) / 4;
        // En échappée, ce sont les mains ; devant le filet, la force et la coordination ; ailleurs, le tir
        const art = type === 'echappee' ? (this.ef(s, sh, 0) + this.ef(s, sh, 2) * 2) / 3 + dh(p, 'fei') : type === 'retour' || type === 'deviation' ? (this.ef(s, sh, 0) + this.ef(s, sh, 6) + this.ef(s, sh, 2)) / 3 + dh(p, 'coo') : this.ef(s, sh, 0) + dh(p, z === 2 ? 'fpr' : 'ppr') + (z === 0 ? mains : 0);
        const pr = base * Math.exp(VEDETTE.art * (art + this.clutch(p) - 15) + DANGER) * Math.exp(.018 * ((pass !== null ? this.p(pass).a[1] : 10) - 12)) * Math.exp(-.06 * ((gk < 11.5 ? 11.5 - (11.5 - gk) * .4 : gk) + (z === 0 ? dh(G, 'ref') + dh(G, 'lat') : dh(G, 'ang') + dh(G, 'pla')) * .35 - 12.6)) * Math.exp(-.025 * avg(u[1 - k].map(i => dh(this.p(i), 'pos') + dh(this.p(i), 'bat'))));
        goal = R() < clamp(pr, .005, .65); o.b[o.g][4]++; { const w = o.av[o.g] ||= [0, 0]; w[0] += clamp(base, .005, .65); w[1]++; }
        if (!goal && z === 0) this.elan(1 - k, .22);
        if (!goal) this.raterChance(k, type, sh, sit, this.filmer(k, type, x, y, sh, pass, sit, u));
      }
      if (goal) {
        this.recit = o.pulled ? null : this.raconter(type, sit, pass, sh, nez);
        const but = { k, x, y, z, sh, pass, helpers, u, n, en: o.pulled, film: /in his own net/.test(this.recit) ? null : this.filmer(k, type, x, y, sh, pass, sit, u) };
        this.ron = null;
        if (this.t + STEP >= this.len() && R() < .25) { this.pushLog('info', k, `No goal for the ${this.S.teams[s.t].nick}: the puck crossed the line after the horn.`); this.annulerTir(but); this.recit = null; return false; }
        const r = this.revision(but);
        if (r === 'attente') return true;
        if (r === 'annule') { this.annulerTir(but); this.recit = null; return false; }
        this.compter(but); this.noterJeu(k, 'but_' + type); this.recit = null; return true;
      }
      this.shots.push({ k, x, y, r: 's', per: this.per, t: this.t, i: sh });
      // Le gardien contrôle, ou il laisse un retour que le gros devant le filet peut prendre
      const G = this.p(o.g), fil = wpick(avant, i => Math.pow(this.ef(s, i, 6) + this.ef(s, i, 4) * .5, 2));
      if (!o.pulled && reprise < 2 && R() < clamp(.115 - .011 * (G.a[4] + dh(G, 'reb') - 12) + .006 * (this.ef(s, fil, 6) - 12), .03, .28)) return this.tirer(k, u, n, q, { type: 'retour', sh: fil, tireur: sh }, reprise + 1);
      if (R() < .42) { this.engager(u, k); this.gele = k; } else this.ron = R() < .4 ? { k, z: 'O' } : { k: 1 - k, z: 'D' };
      // Pour montrer la suite de l'arrêt : gelée, ou libre et reprise par ce club
      const vu = this.films?.at(-1); if (vu && !vu.but && vu.sh === sh && vu.per === this.per && vu.t === this.t && this.gele == null) vu.libre = this.ron.k;
      return 'suite';
    }
    /* Statistiques avancées, en coulisse : tentatives et buts attendus quand le joueur est sur la glace, à forces égales.
       Patineur : tentatives pour, contre, buts attendus pour, contre, et les siens — Gardien : buts attendus contre, tirs.
       Rien ici ne tire au hasard : le match se déroule exactement pareil. */
    suivre(k, sh, u, n, xg) {
      const s = this.sd[k], o = this.sd[1 - k], v = (e, i) => e.av[i] ||= [0, 0, 0, 0, 0], egal = n[k] === n[1 - k] && !s.pulled && !o.pulled;
      if (egal) { u[k].forEach(i => v(s, i)[0]++); u[1 - k].forEach(i => v(o, i)[1]++); }
      return franchi => { if (!franchi || o.pulled) return; v(s, sh)[4] += xg; if (egal) { u[k].forEach(i => v(s, i)[2] += xg); u[1 - k].forEach(i => v(o, i)[3] += xg); } };
    }
    // De quoi montrer le jeu, seulement quand quelqu'un regarde : rien ici ne change le match
    filmer(k, type, x, y, sh, pass, sit, u) {
      if (this.dg == null) return null; this.films ||= [];
      const f = { k, type, x, y, sh, pass, de: sit.de ?? null, tireur: sit.tireur ?? null, u: u.map(l => [...l]), g: this.sd.map(s => s.pulled ? null : s.g), but: false, per: this.per, t: this.t };
      this.tirsVus?.push(f); return f;
    }
    compter(b) {
      if (b.film) this.films.push({ ...b.film, but: true });
      this.shots.push({ k: b.k, x: b.x, y: b.y, r: 'g', per: this.per, t: this.t, i: b.sh });
      this.elan(b.k, .45);
      this.goal(b.k, b.sh, b.pass, b.helpers, b.u, b.n, b.en, b.z);
    }
    annulerTir(b) {
      const s = this.sd[b.k], o = this.sd[1 - b.k];
      s.b[b.sh][5]--; s.sog[this.per - 1]--; if (!b.en) o.b[o.g][4]--;
    }
    /* ---------- Reprise vidéo ----------
       Règle 38 : un entraîneur conteste, et une contestation perdue coûte 2 puis 4 minutes.
       Règle 37 : la salle de Toronto vérifie certains buts d'elle-même. `dg` : le banc dirigé à la main. */
    enjeu() {
      const [a, b] = this.sd, serie = this.po && this.decisif;
      return !!serie || this.per >= 3 && Math.abs(a.sc - b.sc) <= 1;
    }
    revision(but) {
      const k = but.k, x = R();
      // Rondelle sur la ligne, coup de patin ou bâton élevé : Toronto regarde, personne ne choisit
      if (x < .025) {
        const motif = pick(['ligne', 'patin', 'baton']), annule = R() < .35;
        this.reprise({ motif, k, auto: true, annule, sh: but.sh });
        return annule ? 'annule' : null;
      }
      if (x > .085) return null;
      const motif = pick(['obstruction', 'obstruction', 'horsjeu', 'horsjeu', 'arret']);
      // Sur la glace : but accordé le plus souvent, parfois refusé pour obstruction
      const refuse = motif === 'interference' && R() < .2, defi = refuse ? k : 1 - k;
      const renverse = R() < .5, signal = clamp(N(renverse ? .68 : .34, .17 * (1 - .03 * (this.sd[defi].pers?.oeil || 0))), .02, .98);
      const avis = signal >= .6 ? 'favorable' : signal >= .42 ? 'tight' : 'few chances';
      const rev = { motif, k, defi, refuse, renverse, avis, force: signal >= .6 ? 3 : signal >= .42 ? 2 : 1, sh: but.sh, but };
      // En fin de match, hors-jeu et arrêt manqué relèvent de la salle de Toronto
      if (motif !== 'interference' && (this.per > 3 || (this.per === 3 && this.len() - this.t <= 60))) {
        this.reprise({ ...rev, auto: true, annule: renverse });
        return renverse ? 'annule' : null;
      }
      if (this.dg === defi) { this.attente = rev; return 'attente'; }
      // L'adjoint adverse conteste quand la reprise lui paraît assez claire
      if (signal < .58) return refuse ? 'annule' : null;
      return this.trancher(rev, true);
    }
    minutesDefi(k) { return (this.sd[k].rates || 0) ? 4 : 2; }
    trancher(rev, conteste) {
      const bon = rev.refuse ? conteste && rev.renverse : !(conteste && rev.renverse);
      if (conteste) { Pers_().noter(this.S, this.sd[rev.defi].t, 'cn'); if (rev.renverse) Pers_().noter(this.S, this.sd[rev.defi].t, 'cg'); }
      if (!conteste) return bon ? null : 'annule';
      const s = this.sd[rev.defi], o = this.sd[1 - rev.defi];
      this.reprise({ ...rev, auto: false, annule: !bon, perdu: !rev.renverse, minutes: rev.renverse ? 0 : this.minutesDefi(rev.defi) });
      // La punition tombe après le but : un but accordé ne l'efface pas
      if (!rev.renverse) this.apres = () => {
        const min = this.minutesDefi(rev.defi), i = pick(this.on[rev.defi]);
        s.rates = (s.rates || 0) + 1;
        s.pen.push({ i, left: min * 60 + STEP, minor: true }); this.pens.push([rev.defi, this.per, this.t + STEP, i, 'delay of game (coach’s challenge)', min]);
        if (this.strength(s) < this.strength(o)) o.pp[1]++;
        this.pushLog('pen', rev.defi, `Challenge lost: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(min,'minute')} to the ${this.S.teams[s.t].nick}. ${this.nm(i)} serves them.`);
      };
      return bon ? null : 'annule';
    }
    reprise(r) {
      const nick = k => this.S.teams[this.sd[k].t].nick;
      const MOTIFS = { obstruction: 'goaltender interference', horsjeu: 'an offside', arret: 'a missed stoppage', ligne: 'the goal line', patin: 'a kicking motion', baton: 'a high stick', majeure: 'the major penalty' };
      r.texte = MOTIFS[r.motif]; r.grave = this.enjeu(); r.per = this.per; r.reste = Math.max(0, this.len() - this.t);
      /* Difficulté : 1 claire, 2 normale, 3 serrée. Quand l'avis de l'entraîneur vidéo se confirme, c'est vite vu ;
         quand il se trompe ou hésite, on repasse la séquence. Sans tirage : la partie simulée ne change pas. */
      const h = (this.t * 7 + this.per * 131 + (r.sh || 0) * 13) % 10, sur = r.force === 3 ? r.renverse : r.force === 1 ? !r.renverse : null;
      r.dur = r.force === 2 ? (h < 6 ? 3 : 2) : sur === false ? 3 : sur ? (h < 6 ? 1 : 2) : h < 3 ? 1 : h < 7 ? 2 : 3;
      (this.revues ||= []).push(r);
      if (r.motif !== 'majeure') this.pushLog('info', r.auto ? null : r.defi, `${r.auto ? `The Situation Room checks ${r.texte}` : `The ${nick(r.defi)} challenge for ${r.texte}`}. Video review: ${r.annule ? 'no goal.' : 'good goal.'}`);
    }
    // La réponse du DG devant la reprise
    decider(conteste) {
      const rev = this.attente;
      if (!rev) return;
      this.attente = null;
      const issue = this.trancher(rev, conteste);
      if (issue === 'annule') this.annulerTir(rev.but); else this.compter(rev.but);
      this.apres?.(); this.apres = null;
      if (issue !== 'annule' && this.per > 3) return this.finish('P');
      this.suite(this.on, this.n);
    }
    // Ce qu'un but change dans les livres : premier but, jalons, séquences et records
    annonce(k, i, texte, record) { this.pushLog('record', k, texte); (this.faits ||= []).push([i, texte, !!record]); }
    jalons(k, sh, as) {
      const s = this.sd[k], records = this.S.records || {}, ord = x => x === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(x);
      const avant = (i, x) => (this.p(i).car || []).reduce((t, c) => t + c.s[x], 0) + (this.po ? 0 : this.p(i).s[x]);
      // Un record n'est annoncé qu'au moment où il tombe
      const tombe = (cle, v, i, quoi) => { const r = records[cle]?.v; if (r && v === r + 1) this.annonce(k, i, `Record broken! ${this.nm(i)} ${quoi} (previous mark: ${r}).`, true); };
      for (const i of [sh, ...as]) {
        const p = this.p(i), b = s.b[i], buts = i === sh, pts = b[1] + b[2], saison = p.s[1] + p.s[2] + pts;
        if (buts && b[1] === 1 && !avant(i, 1) && p.age <= 22 && (p.sais || 0) <= 1 && !this.po) this.annonce(k, i, `First goal in the big league for ${this.nm(i)}! They grab the puck for him.`);
        if (pts === 1 && (p.serie || 0) >= 4) { this.annonce(k, i, `${this.nm(i)} extends his point streak to ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.serie + 1,'game')}.`); tombe('seriePts', p.serie + 1, i, `sets the longest streak with ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.serie + 1,'game')}`); }
        tombe('matchPts', pts, i, `has ${((n,m)=>n+" "+(+n===1?m:m+"s"))(pts,'point')} in one game`);
        if (buts) tombe('matchButs', b[1], i, `scores ${((n,m)=>n+" "+(+n===1?m:m+"s"))(b[1],'goal')} in one game`);
        if (this.po) continue;
        tombe('saisonPts', saison, i, `reaches ${((n,m)=>n+" "+(+n===1?m:m+"s"))(saison,'point')} this season`);
        if (buts) { const n = p.s[1] + b[1]; tombe('saisonButs', n, i, `scores his ${ord(n)} goal of the season`); if (n && n % 10 === 0 && n >= 20) this.annonce(k, i, `${this.nm(i)} hits the ${n}-goal mark this season.`); }
        if (saison === 50 || saison === 100) this.annonce(k, i, `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(saison)} point of the season for ${this.nm(i)}.`);
        const carriere = avant(i, 1) + avant(i, 2) + pts;
        if (p.car?.length && carriere % 100 === 0) this.annonce(k, i, `${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(carriere)} career point for ${this.nm(i)}. The arena rises.`);
      }
    }
    // Les petits compteurs d'un joueur dans ce match : tours du chapeau, buts en prolongation, passes en infériorité, départs
    menu(i, x) { const m = (this.menus ||= {})[i] ||= [0, 0, 0, 0]; m[x]++; }
    goal(k, sh, a1, helpers, u, n, en, z) {
      const s = this.sd[k], o = this.sd[1 - k]; s.sc++; s.b[sh][1]++;
      const as = []; if (a1 !== null && R() < .97) { as.push(a1); const h = helpers.filter(i => i !== a1); if (h.length && R() < .88) as.push(wpick(h, i => Math.pow(this.p(i).a[1] + 2, VEDETTE.passe2) * (this.p(i).p === 'D' ? .48 : 1))); } as.forEach(i => s.b[i][2]++);
      const pp = n[k] > n[1 - k], shd = n[k] < n[1 - k], ty = en ? 'EN' : pp ? 'PP' : shd ? 'SH' : '';
      if (pp) { s.b[sh][6]++; as.forEach(i => s.b[i][7]++); s.pp[0]++; const m = o.pen.findIndex(p => p.minor); if (m >= 0) { if (o.pen[m].left > 120 + STEP) o.pen[m].left = 120; else o.pen.splice(m, 1); } } if (shd) { s.b[sh][8]++; as.forEach(i => this.menu(i, 2)); }
      if (this.per > 3) this.menu(sh, 1);
      if (s.b[sh][1] === 3) this.menu(sh, 0);
      if (!pp) { u[k].forEach(i => s.b[i][3]++); u[1 - k].forEach(i => o.b[i][3]--); }
      if (!en) o.b[o.g][5]++;
      const total = (i, x) => this.p(i)[this.po ? 'q' : 's'][x] + s.b[i][x];
      (this.filet ||= [])[this.goals.length] = this.sd.map(q => q.g);
      this.goals.push([k, this.per, this.t + ri(1, 19), sh, as[0] ?? -1, as[1] ?? -1, ty, total(sh, 1), ...as.map(i => total(i, 2))]);
      const how = en ? 'into an empty net' : this.recit || 'in front of the net';
      this.pushLog('goal', k, `Goal by ${this.nm(sh)} (${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(s.b[sh][1])} of the game), ${how}${pp ? ', on the power play' : shd ? ', shorthanded' : ''}.${as.length ? ' Assist' + (as.length !== 1 ? 's' : '') + ': ' + as.map(i => this.nm(i)).join(', ') + '.' : ' Unassisted.'}`.replace(' (1st of the game)', ''), true);
      if (s.b[sh][1] === 3) this.pushLog('info', k, `Hat trick for ${this.nm(sh)}! Caps rain down on the ice.`);
      this.jalons(k, sh, as);
      if (!en) this.chasser(1 - k);
    }
    // Un gardien qui en laisse trop passer se fait retirer (sauf si un DG dirige ce banc en direct)
    chasser(k) {
      const s = this.sd[k], o = this.sd[1 - k], g = s.b[s.g], retard = o.sc - s.sc;
      if (s.chasse || k === this.dg || this.per > 3 || retard < 3 || !(g[5] >= 5 || (g[5] === 4 && g[4] <= 18))) return;
      // La plupart des entraîneurs lui laissent une chance, surtout quand la troisième achève
      if (R() > (g[5] >= 6 ? .75 : g[5] === 5 ? .4 : .3) * (this.per === 3 ? .6 : 1)) return;
      const sortant = s.g;
      if (!this.swapGoalie(k)) return;
      s.chasse = true;
      this.pushLog('info', k, `${this.nm(sortant)} is chased after ${((n,m)=>n+" "+(+n===1?m:m+"s"))(g[5],'goal')}.`);
    }
    chauffer(x) { this.chaud = Math.min(3, this.chaud + x); }
    // Le plus bagarreur de chaque côté parmi ceux qui sont sur la glace ; sinon, une mêlée sans avantage
    jeter(u, mot, sauf = null) {
      const f = this.sd.map((q, j) => [...u[j]].filter(i => !q.hurt.has(i) && !q.sit[i] && !sauf?.has(i)).sort((a, b) => this.p(b).a[12] - this.p(a).a[12])[0]);
      if (f.some(i => i === undefined)) return false;
      if (!f.every(i => this.p(i).a[12] >= 9)) return false;
      // Cinq minutes au cachot pour les deux, remplacés sur la glace : le compte ne change pas
      f.forEach((i, j) => { this.sd[j].b[i][4] += 5; this.sd[j].sit[i] = { left: 300 + STEP, cachot: true }; this.pens.push([j, this.per, this.t + STEP, i, 'bagarre', 5]); });
      rivaux(this.S, f[0], f[1], 32, 'bagarre');
      const w = R() < .5 + (this.p(f[0]).a[12] - this.p(f[1]).a[12]) * .05 ? 0 : 1;
      (this.combats ||= []).push([f[0], f[1], w]);
      if (this.dg != null && !sauf) (this.films ||= []).push({ type: 'bagarre', duels: [f], u: u.map(l => [...l]), g: this.sd.map(s => s.pulled ? null : s.g), per: this.per, t: this.t, sh: f[0] });
      this.pushLog('pen', w, `${mot}Fight! ${this.nm(f[w])} gets the better of ${this.nm(f[1 - w])}. 5 minutes each.`);
      this.chaud = Math.max(0, this.chaud - .3); // les poings règlent une partie du compte
      if (R() < .08) {
        const j = R() < .5 ? 0 : 1, s = this.sd[j], i = f[j];
        s.pen.push({ i, left: 120 + STEP, minor: true }); s.sit[i] = { left: 1020 + STEP, cachot: true, mot: `${this.nm(i)} has served his misconduct and returns to the bench.` };
        this.pens.push([j, this.per, this.t + STEP, i, 'instigator', 2], [j, this.per, this.t + STEP, i, 'misconduct', 10]); s.b[i][4] += 12;
        if (this.strength(this.sd[1 - j]) > this.strength(s)) this.sd[1 - j].pp[1]++;
        this.pushLog('pen', j, `${this.nm(i)} is named the instigator: 2 more minutes and a 10-minute misconduct.`);
        // En fin de match, l'instigateur est expulsé et suspendu un match d'office
        if (this.per > 3 || (this.per === 3 && this.t >= 900)) { delete s.sit[i]; s.hurt.add(i); (this.exp ||= []).push([i, { w: 'instigating a fight late in the game', n: 1, auto: true }]); this.pushLog('pen', j, `In the last five minutes, ${this.nm(i)} is also ejected: an automatic one-game suspension.`); }
      }
      this.elan(w, .4);
      return true;
    }
    /* Une mêlée autour du filet : le gardien a gelé la rondelle, et personne ne lâche. Un ou deux joueurs par club
       écopent sur le même arrêt ; parfois un de plus d'un côté, une bagarre, et rarement une deuxième.
       Règle 19 : une mineure chacun, on joue à 4 contre 4 ; deux de chaque côté s'annulent et le compte ne bouge pas. */
    melee(u, k) {
      const libres = this.sd.map((s, j) => u[j].filter(i => !s.hurt.has(i) && !s.sit[i] && !s.pen.some(p => p.i === i)));
      if (libres.some(l => l.length < 3)) return;
      const choisir = j => wpick(libres[j], i => Math.pow(this.p(i).a[12] + 24 - this.p(i).a[11], 2)), n = R() < .6 ? 2 : 1, pris = new Set(), cotes = [0, 1].map(j => { const l = []; for (let c = 0; c < n; c++) { const i = choisir(j); if (!pris.has(i)) { pris.add(i); l.push(i); } } return l; });
      const m = Math.min(cotes[0].length, cotes[1].length), plus = R() < .42 ? (R() < .55 ? 1 - k : k) : null, egal = this.sd.every(s => !s.pen.length);
      const puni = (j, i, min, why) => { this.sd[j].b[i][4] += min; this.pens.push([j, this.per, this.t + STEP, i, why, min]); };
      cotes.forEach((l, j) => l.slice(0, m).forEach(i => { puni(j, i, 2, 'roughing'); if (m === 1 && egal && plus === null) this.sd[j].pen.push({ i, left: 120 + STEP, minor: true }); else this.sd[j].sit[i] = { left: 120 + STEP, cachot: true }; }));
      const noms = cotes.map(l => l.slice(0, m).map(i => this.nm(i))).flat();
      this.pushLog('pen', null, `Scrum in front of the net: ${noms.slice(0, -1).join(', ')} and ${noms.at(-1)} get 2 minutes each for roughing${m === 1 && egal && plus === null ? '. We’ll play 4-on-4' : ''}.`);
      if (plus !== null && this.sd[plus].pen.length < 2) {
        const s = this.sd[plus], o = this.sd[1 - plus], l = libres[plus].filter(i => !pris.has(i)), i = l.length ? wpick(l, i => 22 - this.p(i).a[11]) : null;
        if (i !== null) { pris.add(i); const why = pick(['cross-checking', 'roughing', 'unsportsmanlike conduct']); puni(plus, i, 2, why); s.pen.push({ i, left: 120 + STEP, minor: true }); if (this.strength(o) > this.strength(s)) o.pp[1]++; this.pushLog('pen', plus, `${this.nm(i)} gets an extra minor for ${why}.`); }
      }
      const duels = [], dv = (this.combats || []).length;
      if (this.per < 4 && R() < .1 + this.chaud * .1 && this.jeter(u, 'In the scrum. ', pris)) {
        const a = this.combats.at(-1); duels.push(a.slice(0, 2)); pris.add(a[0]); pris.add(a[1]);
        // Règle 46 : ceux d'une deuxième bagarre sur le même arrêt quittent le match
        if (R() < .35 && this.jeter(u, 'At the same time, ', pris)) { const b = this.combats.at(-1); duels.push(b.slice(0, 2)); b.slice(0, 2).forEach((i, j) => { const s = this.sd[j]; puni(j, i, 10, 'game misconduct'); delete s.sit[i]; s.hurt.add(i); this.pushLog('pen', j, `${this.nm(i)} is ejected: second fight on the same stoppage.`); }); }
      }
      (this.melees ||= []).push({ n: pris.size, duels: (this.combats || []).length - dv });
      if (this.dg != null) (this.films ||= []).push({ type: 'bagarre', zone: k ? 1 : 2, mele: [...pris], duels, u: u.map(l => [...l]), g: this.sd.map(s => s.pulled ? null : s.g), per: this.per, t: this.t, sh: [...pris][0] });
      this.chauffer(.5);
    }
    // Après un geste salaud, le club visé répond : un combat, ou une mêlée
    repondre(u) {
      const x = this.riposte;
      if (--x.reste < 0) { this.riposte = null; return; }
      if (R() > .5) return;
      this.riposte = null;
      if (this.jeter(u, `Someone wants payback for ${x.qui}. `)) return;
      const m = u.map(l => pick(l));
      m.forEach((i, j) => { this.sd[j].b[i][4] += 2; this.pens.push([j, this.per, this.t + STEP, i, 'roughing', 2]); });
      if (this.sd.every(q => !q.pen.length)) m.forEach((i, j) => this.sd[j].pen.push({ i, left: 120 + STEP, minor: true }));
      this.pushLog('pen', x.k, `Scrum after the hit on ${x.qui}. ${this.nm(m[0])} and ${this.nm(m[1])} get 2 minutes each.`);
    }
    extras(u, n) {
      if (this.gele != null) { const k = this.gele; this.gele = null; this.gelVu = k; if (this.per < 4) { const r = R(), seuil = x => .0065 * (1 + this.chaud * .9) * x * (1 + (this.sd[0].T.phys + this.sd[1].T.phys - 6) * .12); if (r < seuil(1.6) && r < seuil(this.riv(u) ? 1.6 : 1)) this.melee(u, k); } }
      if (this.riposte) this.repondre(u);
      if (this.cible) this.reglerCompte(u);
      const chaleur = this.chaud;
      this.chaud = chaleur < .05 ? 0 : chaleur * .985; // la tension retombe avec le temps
      this.sd.forEach((s, k) => {
        const o = this.sd[1 - k], ph = (s.aj?.hit || 1) * (1 + (s.T.phys - 3) * .22) * (1 + chaleur * .2);
        if (R() < .125 * ph) { const i = wpick(u[k], i => Math.pow(this.p(i).a[7], 1.8)); s.b[i][10]++; const coup = { k, i }; this.coups?.push(coup); if (R() < .05) { coup.v = pick(u[1 - k]); this.pushLog('hit', k, `${this.nm(i)} lays a solid hit on ${this.nm(coup.v)}.`); if (R() < .03 + chaleur * .08 && this.per < 4) this.jeter(u, 'The hit doesn’t go over well. '); } }
        if (this.per > 3 && R() > .45) return;
        if (s.pen.length < 2 && R() < .0195 * (1 + chaleur * .18) * this.arb[1] * (this.po ? .82 : 1) * (s.aj?.pen || 1) * (1 + (s.T.phys - 3) * .25) * (s.T.fore === 'agr' ? 1.1 : 1) * (n[k] < n[1 - k] ? .7 : 1)) {
          const i = wpick(u[k], i => Math.pow(22 - this.p(i).a[11], 1.6)), banc = R() < .03, tirage = !banc && R() < .06;
          const w = banc ? wpick(BANCS, x => x[1])[0] : tirage ? pick(['high-sticking', 'high-sticking', 'high-sticking', 'roughing', 'head-butting', 'butt-ending', 'spearing']) : R() < chaleur * .2 ? pick(['roughing', 'cross-checking', 'unsportsmanlike conduct', 'slashing']) : wpick(MINEURES, x => x[1])[0];
          // Un cinglage qui blesse vaut une majeure et l'expulsion ; un bâton élevé qui blesse, quatre minutes
          if (!banc && !tirage && w === 'slashing' && R() < .012) return this.expulser(k, i, u, 'a slash that injures his rival', 1, R() < .24 ? ri(1, 4) : 0, true);
          const double = tirage || (!banc && w === 'high-sticking' && R() < .12), min = double ? 4 : 2;
          // Règle 27.1 : le gardien ne va jamais au cachot, un coéquipier purge sa mineure
          if (!banc && !double && R() < .02) {
            const w2 = pick(DU_GARDIEN), qui = pick(u[k].filter(x => !s.hurt.has(x)));
            if (qui !== undefined) {
              s.pen.push({ i: qui, left: 120 + STEP, minor: true }); this.pens.push([k, this.per, this.t + STEP, s.g, `${w2} (goalie)`, 2]); if (this.strength(o) > this.strength(s)) o.pp[1]++;
              this.pushLog('pen', k, `${this.nm(s.g)}, 2 minutes for ${w2}. ${this.nm(qui)} serves the goalie’s penalty.`);
              return;
            }
          }
          // Règle 19 : une mineure de chaque côté à forces égales, on joue à 4 contre 4
          if (!banc && !double && !s.pen.length && !o.pen.length && R() < .04) {
            const j = pick(u[1 - k].filter(x => !o.hurt.has(x)));
            if (j !== undefined) {
              for (const [q, x, c] of [[s, i, k], [o, j, 1 - k]]) { q.pen.push({ i: x, left: 120 + STEP, minor: true }); this.pens.push([c, this.per, this.t + STEP, x, 'roughing', 2]); q.b[x][4] += 2; }
              this.pushLog('pen', k, `${this.nm(i)} and ${this.nm(j)} get 2 minutes each for roughing: we’ll play 4-on-4.`);
              return;
            }
          }
          // Punition à retardement : le gardien adverse file au banc, et un but efface la mineure
          if (!banc && !double && this.per <= 3 && R() < .3) {
            const libres = u[1 - k].filter(x => !o.hurt.has(x));
            this.pushLog('info', 1 - k, `Delayed penalty on ${this.nm(i)}: the ${this.S.teams[o.t].nick} goalie races to the bench for an extra attacker.`);
            if (libres.length > 1 && R() < .05) {
              const sh = pick(libres), helpers = libres.filter(x => x !== sh);
              o.b[sh][5]++; o.sog[this.per - 1] = (o.sog[this.per - 1] || 0) + 1; s.b[s.g][4]++;
              this.shots.push({ k: 1 - k, x: k ? 75 : -75, y: 0, r: 'g', per: this.per, t: this.t, i: sh });
              this.recit = 'six-on-five'; this.goal(1 - k, sh, pick(helpers), helpers, u, n, false, 0); this.recit = null;
              return this.pushLog('info', k, `${this.nm(i)}’s penalty is wiped out by the goal.`);
            }
          }
          s.pen.push({ i, left: min * 60 + STEP, minor: true }); this.pens.push([k, this.per, this.t + STEP, i, w, min]); if (!banc) s.b[i][4] += min; if (this.strength(o) > this.strength(s)) o.pp[1]++;
          this.pushLog('pen', k, banc ? `Bench minor to the ${this.S.teams[s.t].nick}: ${w}. ${this.nm(i)} serves it.` : `${this.nm(i)}, ${double ? 'double minor (4 minutes)' : '2 minutes'} for ${w}.`);
          if (double && w === 'high-sticking') { const v = pick(u[1 - k].filter(x => !o.hurt.has(x) && !o.sit[x])); if (v !== undefined) { o.sit[v] = { left: ri(3, 8) * 60, mot: `${this.nm(v)} is back with a few stitches.` }; this.pushLog('info', 1 - k, `${this.nm(v)} is cut in the face and goes to get stitched up.`); } }
          if (!banc && R() < .03) { s.sit[i] = { left: 600 + min * 60, mot: `${this.nm(i)} has served his misconduct and returns to the bench.` }; this.pens.push([k, this.per, this.t + STEP, i, 'misconduct', 10]); s.b[i][4] += 10; this.pushLog('pen', k, `${this.nm(i)} also gets a 10-minute misconduct.`); }
        }
        if (k === 0 && this.per < 4) { const r = R(), seuil = x => .0009 * (this.sd[0].T.phys + this.sd[1].T.phys) / 6 * .85 * x * (1 + chaleur); if (r < seuil(1.5) && r < seuil(this.riv(u) ? 1.5 : 1)) this.jeter(u, ''); }
        // Geste dangereux : 5 minutes et expulsion, parfois suivie d'une suspension
        if (s.pen.length < 2 && R() < .00013 * (1 + (s.T.phys - 3) * .3)) {
          const i = wpick(u[k], i => Math.pow(22 - this.p(i).a[11], 1.6)), [w, min, max] = wpick(GESTES, x => x[3]), matchs = R() < .4 ? ri(min, max) : 0;
          if (R() < .2) {
            this.reprise({ motif: 'majeure', k, auto: true, annule: true });
            s.pen.push({ i, left: 120 + STEP, minor: true }); this.pens.push([k, this.per, this.t + STEP, i, w, 2]); s.b[i][4] += 2; if (this.strength(o) > this.strength(s)) o.pp[1]++;
            return this.pushLog('pen', k, `After review, ${this.nm(i)}’s major for ${w} is reduced to 2 minutes.`);
          }
          this.expulser(k, i, u, w, min, matchs, R() < .4);
        }
        if (R() < .0015 * frequenceBlessures(this.S) * freinBlesses((s.infirm ??= this.S.P.filter(p => p.t === s.t && p.inj > 0).length) + s.hurt.size) * (1 + (o.T.phys - 3) * .15) * (1 - .025 * (s.pers?.prv || 0))) this.blesser(k, wpick(u[k], i => fragile(this.p(i))));
        // Petit coup ou malaise : le joueur retraite puis revient
        else if (R() < .0004) { const i = pick(u[k]), mot = pick(['is shaken up and heads to the locker room', 'takes a puck and limps to the bench', 'feels unwell and leaves to be examined']); if (!s.sit[i] && !s.hurt.has(i)) { s.sit[i] = { left: ri(5, 18) * 60, mot: `${this.nm(i)} is back in the game.` }; this.pushLog('inj', k, `${this.nm(i)} ${mot}.`); } }
        if (R() < .00005) { const g = s.g; if (this.swapGoalie(k, true)) this.blesser(k, g); }
        // Penalty shot : une échappée arrêtée illégalement
        if (this.per <= 3 && R() < .00035) this.penaltyShot(k, pick(u[k].filter(i => this.p(i).p !== 'D').concat(u[k].slice(0, 1))));
      });
    }
    // Majeure et expulsion : la ligue jugera après le match. La victime est parfois blessée, et son club ne laisse pas passer ça
    expulser(k, i, u, w, min, matchs, blesse) {
      const s = this.sd[k], o = this.sd[1 - k], vise = pick(u[1 - k]), qui = this.nm(vise), fait = blesse && !o.hurt.has(vise);
      s.pen.push({ i, left: 300 + STEP }); this.pens.push([k, this.per, this.t + STEP, i, w, 5]); s.b[i][4] += 5; if (this.strength(o) > this.strength(s)) o.pp[1]++; s.hurt.add(i);
      (this.exp ||= []).push([i, { w, n: matchs, min, blesse: fait }]); this.pushLog('pen', k, `${this.nm(i)} is ejected: 5 minutes for ${w}.`);
      rivaux(this.S, i, vise, 15); if (fait) this.blesser(1 - k, vise);
      this.chauffer(fait ? 2 : 1.4); this.riposte = { k: 1 - k, qui, reste: 12 };
      this.sale = { n: fait || matchs ? 2 : 1, mot: `${this.nm(i)}’s hit on ${qui}` };
      (this.coupables ||= []).push([i, vise, o.t]);
    }
    blesser(k, i) {
      const s = this.sd[k], [w, min, max] = wpick(BLESSURES, x => x[3]), d = ri(min, max);
      s.hurt.add(i); (this.inj ||= []).push([i, d, w, this.per, this.t]);
      this.pushLog('inj', k, `${this.nm(i)} heads to the locker room. ${w.includes('concussion') ? 'He’s in concussion protocol.' : 'He won’t be back tonight.'}`);
    }
    penaltyShot(k, sh) {
      const s = this.sd[k], o = this.sd[1 - k], G = this.p(o.g), p = this.p(sh), ok = R() < clamp(.32 + (p.a[0] + p.a[2] + dh(p, 'fei') + dh(p, 'ppr') - 26) * .012 - (G.a[0] + dh(G, 'ref') - 13) * .015 + (ecarts(p).sfr - ecarts(G).sfr) * .0025, .12, .6);
      this.pushLog('pen', 1 - k, `Penalty shot awarded to ${this.nm(sh)}.`);
      s.b[sh][5]++; s.sog[this.per - 1] = (s.sog[this.per - 1] || 0) + 1; o.b[o.g][4]++;
      this.shots.push({ k, x: k ? -75 : 75, y: 0, r: ok ? 'g' : 's', per: this.per, t: this.t, i: sh });
      if (!ok) return this.pushLog('save', 1 - k, `${this.nm(o.g)} stops ${this.nm(sh)} on the penalty shot.`);
      s.sc++; s.b[sh][1]++; o.b[o.g][5]++;
      (this.filet ||= [])[this.goals.length] = this.sd.map(q => q.g);
      this.goals.push([k, this.per, this.t + 1, sh, -1, -1, 'PS', this.p(sh)[this.po ? 'q' : 's'][1] + s.b[sh][1]]);
      this.pushLog('goal', k, `${this.nm(sh)} scores on the penalty shot.`, true);
      this.jalons(k, sh, []);
      this.chasser(1 - k);
    }
    // Un bâton qui casse en infériorité : quelques secondes de panique
    baton(u, n) {
      const k = n[0] < n[1] ? 0 : n[1] < n[0] ? 1 : null;
      if (R() >= (k === null ? .0015 : .012)) return;
      this.brise = k ?? ri(0, 1);
      const i = pick(u[this.brise]);
      this.pushLog('info', this.brise, k === null ? `${this.nm(i)} breaks his stick in the defensive zone.` : `${this.nm(i)} breaks his stick on the penalty kill! His team is scrambling.`);
    }
    // La foule pousse le club local, ou se retourne contre lui
    foule() {
      if (this.per > 3 || R() >= .012) return;
      const [a, b] = this.sd, e = a.sc - b.sc, T = this.S.teams;
      if (e >= 2) { this.pushLog('info', 0, pick(['The crowd is on its feet, chanting the team’s name!', `“Olé, olé!” The crowd is enjoying the ${T[a.t].nick} lead.`, this.dehors ? 'The wave goes around the stadium.' : 'The wave goes around the arena.'])); this.elan(0, .12); }
      else if (e <= -2) { this.pushLog('info', 0, pick(['Boos rain down from the stands.', `${T[a.t].nick} fans are losing patience.`, this.dehors ? 'Some fans are already leaving the stadium.' : 'Some fans are already leaving the arena.'])); this.elan(1, .12); }
      else if (this.per === 3) { this.pushLog('info', 0, pick(['The crowd is on its feet, the noise is deafening!', this.dehors ? `The whole stadium is behind the ${T[a.t].nick}.` : `The whole arena is pushing the ${T[a.t].nick}.`])); this.elan(0, .18); }
    }
    // Les arrêts de jeu qui font la couleur d'un match, et le banc adverse qui réagit
    arrets() {
      const T = this.S.teams;
      if (this.per === 3 && this.t === 0) for (const s of this.sd) if (s.k !== this.dg && this.sd[1 - s.k].sc - s.sc >= 2) { const F = s.L.F; [F[0][0], F[1][0]] = [F[1][0], F[0][0]]; this.pushLog('info', s.k, `The ${T[s.t].nick} coach shuffles his lines.`); }
      if (R() >= .025) return;
      const k = ri(0, 1), menee = this.tmOk(k), [, mot] = wpick([[22, 'Offside.'], [20, 'Icing.'], [16, 'The puck goes out of play.'], [16, 'The puck is frozen along the boards.'], [6, 'The net is knocked off, play stops.'], ...(menee ? [[9, `Timeout called by the ${T[this.sd[k].t].nick}, who are trailing.`]] : []), [5, 'Hand pass: play stops.'], [5, 'High stick on the puck, faceoff at the other end.'], [6, 'The center is kicked out of the circle: a winger takes the draw.'], [2, 'A hole in the ice: the crew comes out with its bucket and shovel.'], [2, 'A pane of glass shatters. The arena crew replaces it.'], [1.5, 'The ice breaks up in front of the bench: repairs.'], [.6, 'Partial lighting failure. Play resumes after a few minutes.'], [.3, 'A linesman is hit and has to leave the game.'], [.3, `The ${T[this.sd[k].t].nick} coach is ejected for screaming at the referee.`]], x => x[0]);
      // Dégagement refusé : les joueurs épuisés ne peuvent pas changer
      if (mot.startsWith('Timeout called')) { this.tm ||= [false, false]; this.tm[k] = true; }
      if (mot === 'Icing.' && this.on) { this.coince = k; return this.pushLog('arret', null, `Icing on the ${T[this.sd[k].t].nick}: no change, their players are gassed.`); }
      this.pushLog('arret', null, mot);
    }
    // Un temps mort : une fois par équipe et par match, seulement pour une équipe menée (après le 2e tiers, ou de deux buts)
    tmOk(k) {
      const a = this.sd[k], b = this.sd[1 - k];
      return !(this.tm && this.tm[k]) && a.sc < b.sc && (this.per >= 2 || b.sc - a.sc >= 2);
    }
    // Un coach sans patience cloue un jeune au banc en troisième
    clouer() {
      const s = this.sd.find(x => x.t === this.S.me), S = this.S;
      if (!s || !S.bancs) return;
      const k = Entraineurs_().coach(S);
      if (k.patience > 2 || R() > (k.patience === 1 ? .4 : .22)) return;
      const jeunes = s.L.F.flat().filter(i => this.p(i).age <= 22 && !this.p(i).chouchou && !s.bench.has(i) && !s.hurt.has(i));
      if (!jeunes.length) return;
      const i = pick(jeunes); s.bench.add(i); (this.clous ||= []).push(i);
      this.pushLog('info', s.k, `${k.nom} benches ${this.nm(i)} for the third period.`);
    }
    // Le banc adverse change son plan selon le pointage
    ajuster() {
      if (this.per > 2) return;
      if (this.per === 2) this.clouer();
      this.sd.forEach(s => {
        if (s.t === this.S.me) return;
        const ecart = s.sc - this.sd[1 - s.k].sc, plan = s.base;
        const neuf = ecart <= -2 ? { ...plan, fore: 'agr', ment: Math.min(5, plan.ment + 1) } : ecart >= 2 ? { ...plan, fore: 'trap', ment: Math.max(1, plan.ment - 1) } : plan;
        if (neuf.fore === s.T.fore && neuf.ment === s.T.ment) return;
        s.T = neuf; this.refit(s);
        this.pushLog('info', s.k, neuf === plan ? `The ${this.S.teams[s.t].nick} go back to their usual plan.` : ecart < 0 ? `The ${this.S.teams[s.t].city} bench adjusts: aggressive forecheck and more risks.` : `The ${this.S.teams[s.t].city} bench drops into a trap to protect the lead.`);
      });
    }
    endPeriod() {
      const [a, b] = this.sd, T = this.S.teams;
      if (this.per >= 3 && a.sc !== b.sc) return this.finish('');
      if (this.per >= 4 && !this.po) return this.shootout();
      this.pushLog('per', null, this.per < 3 ? `End of the ${this.per === 1 ? '1st' : '2nd'} period: ${T[a.t].ab} ${a.sc}, ${T[b.t].ab} ${b.sc}.` : 'Tied up. We’re going to overtime' + (this.po ? '.' : ' at 3-on-3.'));
      this.ajuster();
      this.mom *= .4; // l'entracte casse l'élan
      // Le discours dans le vestiaire : le club qui tire de l'arrière repart avec plus de mordant
      if (a.sc !== b.sc) { const s = a.sc < b.sc ? a : b, x = .15 + ((s.coach?.mot ?? 13) - 13) * .02; if (x > .05) { this.elan(s.k, x); this.pushLog('info', s.k, `The ${T[s.t].nick} come out of the room with some bite.`); } }
      this.per++; this.t = 0; this.ron = null; this.sd.forEach(s => { s.sog[this.per - 1] = 0; if (this.per === 4 && !this.po) s.pen = []; });
    }
    shootout() {
      const sc = [0, 0], order = this.sd.map(s => {
        const libre = i => !s.hurt.has(i) && !s.bench.has(i) && !s.sit[i], habilles = [...s.L.F.flat(), ...s.L.D.flat()];
        // D'abord les tireurs choisis dans les lignes, puis les meilleurs qui restent
        const choisis = tireurs(this.S, s.t).filter(i => habilles.includes(i) && libre(i));
        return [...choisis, ...s.L.F.flat().filter(i => libre(i) && !choisis.includes(i)).sort((a, b) => this.p(b).a[0] + this.p(b).a[2] - this.p(a).a[0] - this.p(a).a[2])];
      }); let n = 0;
      this.pushLog('per', null, 'Shootout.');
      const shoot = k => { const i = order[k][n % order[k].length], p = this.p(i), G = this.p(this.sd[1 - k].g), ok = R() < clamp(.32 + (p.a[0] + p.a[2] + dh(p, 'fei') + dh(p, 'ppr') - 26) * .012 - (G.a[0] + dh(G, 'ref') - 13) * .015 + (ecarts(p).sfr - ecarts(G).sfr) * .0025, .12, .6); if (ok) sc[k]++; this.pushLog('so', k, `${this.nm(i)}: ${ok ? 'scores!' : 'misses.'}`, ok); };
      while (n < 3 || sc[0] === sc[1]) { if (n < 3 && Math.abs(sc[0] - sc[1]) > 3 - n) break; shoot(0); if (n < 3 && (sc[0] > sc[1] + 3 - n || sc[1] > sc[0] + 2 - n)) break; shoot(1); n++; if (n > 40) sc[0]++; }
      this.sd[sc[0] > sc[1] ? 0 : 1].sc++; this.finish('TB');
    }
    finish(x) {
      this.over = true; this.liensMaj(); this.x = x; const w = this.sd[0].sc > this.sd[1].sc ? 0 : 1, W = this.sd[w], L = this.sd[1 - w];
      const gw = this.goals.filter(g => g[0] === w)[L.sc]; if (gw && x !== 'TB') W.b[gw[3]][9]++;
      this.sd.forEach((s, k) => { [...s.L.F.flat(), ...s.L.D.flat()].forEach(i => s.b[i][0] = 1); s.used.forEach(i => { if (s.b[i][7] > 0) s.b[i][0] = 1; }); const dec = gw && x !== 'TB' ? this.filet?.[this.goals.indexOf(gw)]?.[k] ?? s.g : s.g, g = s.b[dec]; if (k === w) g[1] = 1; else if (x && !this.po) g[3] = 1; else g[2] = 1; if (this.sd[1 - k].sc - (x === 'TB' && k !== w ? 1 : 0) === 0 && s.used.length === 1) g[6] = 1; });
      const v = []; this.sd.forEach((s, k) => { for (const i in s.b) { const p = this.p(i), b = s.b[i]; if (p.p === 'G') { if (b[7]) v.push([+i, (b[4] - b[5]) * .1 - b[5] * .75 + (k === w ? .8 : 0) + (b[6] ? 1.2 : 0)]); } else v.push([+i, b[1] * 1.5 + b[2] + b[3] * .15 + b[5] * .06 + b[9] * .5 + (k === w ? .3 : 0)]); } });
      this.st = v.sort((a, b) => b[1] - a[1]).slice(0, 3).map(z => z[0]);
      if (!this.po) { const g = this.p(W.g), b = W.b[W.g]; for (const [cle, col, quoi] of [['saisonVict', 1, 'wins'], ['saisonBl', 6, 'shutouts']]) { const r = this.S.records?.[cle]?.v, v = g.s[col] + b[col]; if (r && b[col] && v === r + 1) this.annonce(w, W.g, `Record broken! ${this.nm(W.g)} reaches ${v} ${quoi} in a season.`, true); } }
      this.pushLog('per', null, `End of the game${x === 'P' ? ' in overtime' : x === 'TB' ? ' in a shootout' : ''}. Stars: ${this.st.map(i => this.nm(i)).join(', ')}.`);
    }
    // Sans DG devant l'écran, l'adjoint conteste quand la reprise lui paraît favorable
    run() { this.dg = undefined; while (!this.over) { if (this.attente) this.decider(this.attente.force === 3); else this.step(); } return this; }
    box() { const [a, b] = this.sd; return { h: a.t, a: b.t, s: [a.sc, b.sc], x: this.x, sog: [a.sog, b.sog], go: this.goals, pn: this.pens, g: [a.g, b.g], st: this.st, stt: this.st.map(i => this.p(i).t), pp: [a.pp, b.pp], cl: this.totaux() }; }
    // Le premier but (0 domicile, 1 visiteur, -1 aucun), puis par club : minutes de punition, mises au jeu gagnées, mises en échec
    totaux() { const t = j => this.sd.map(s => { let n = 0; for (const i in s.b) if (this.p(i).p !== 'G') n += s.b[i][j]; return n; }); return [this.goals[0]?.[0] ?? -1, t(4), t(12), t(10)]; }
  }

  /* ---------- Saison ---------- */
  const GAP = [2, 2, 3, 2, 2, 3, 2, 2];
  // La presse locale parle la langue de sa ville : seul Montréal a des médias francophones
  const anglophone = S => S.teams[S.me].city !== 'Montreal';
  // Aucun match les 24, 25 et 26 décembre (jours 83 à 85 quand la saison ouvre le 2 octobre)
  const ecart = (d, r) => { const g = GAP[r % 8]; return d + g >= 83 && d + g <= 85 ? 86 - d : g; };
  const jourDe = r => { let d = 0; for (let i = 0; i < r; i++) d += ecart(d, i); return d; };
  // 84 matchs, comme dans la LNH : 4 contre chaque rival de division, 3 contre l'autre division
  // de l'association, 2 contre chaque club de l'autre association. Seize matchs par journée.
  function schedule() {
    const melanger = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const div = [0, 1, 2, 3].map(d => melanger(TEAMS.map((t, i) => i).filter(i => TEAMS[i].div === d))), out = [];
    for (let c = 0; c < 4; c++) { // la division : tournoi à la ronde, quatre fois
      const tours = div.map(ids => { let a = [...ids]; const rs = []; for (let r = 0; r < 7; r++) { rs.push([0, 1, 2, 3].map(i => { const x = a[i], y = a[7 - i]; return (r + i + c) % 2 ? [x, y] : [y, x]; })); a = [a[0], a[7], ...a.slice(1, 7)]; } return rs; });
      for (let r = 0; r < 7; r++) out.push(tours.flatMap(t => t[r]));
    }
    for (let c = 0; c < 3; c++) for (let s = 0; s < 8; s++) out.push([[div[0], div[1]], [div[2], div[3]]].flatMap(([A, B]) => A.map((x, i) => { const j = (i + s) % 8; return c === 0 || (c === 2 && (i + j) % 2 === 0) ? [x, B[j]] : [B[j], x]; })));
    const est = [...div[0], ...div[1]], ouest = [...div[2], ...div[3]];
    for (let c = 0; c < 2; c++) for (let s = 0; s < 16; s++) out.push(est.map((x, i) => c ? [ouest[(i + s) % 16], x] : [x, ouest[(i + s) % 16]]));
    return melanger(out);
  }
  /* Les qualifiés d'une association : les trois premiers de chaque division, puis deux repêchés.
     Rend les quatre séries de première ronde, dans l'ordre du tableau. */
  function qualifies(S, conf, T = table(S)) {
    const rangs = T.filter(x => S.teams[x.t].conf === conf).map(x => x.t);
    const divs = [conf * 2, conf * 2 + 1].map(d => rangs.filter(t => S.teams[t].div === d)).sort((a, b) => rangs.indexOf(a[0]) - rangs.indexOf(b[0]));
    const tetes = divs.map(d => d.slice(0, 3)), repeches = rangs.filter(t => !tetes.flat().includes(t)).slice(0, 2);
    return { tetes, repeches, series: [[tetes[0][0], repeches[1]], [tetes[0][1], tetes[0][2]], [tetes[1][0], repeches[0]], [tetes[1][1], tetes[1][2]]] };
  }
  const enSeries = (S, t, T) => { const q = qualifies(S, S.teams[t].conf, T); return q.tetes.flat().includes(t) || q.repeches.includes(t); };
  const cache = new WeakMap();
  function table(S, upto) {
    const n = S.res.slice(0, upto).length, c = cache.get(S.res);
    if (c && c.n === n && c.fin === S.res[n - 1]) return c.T.slice();
    const T = calculer(S, upto); cache.set(S.res, { n, fin: S.res[n - 1], T });
    return T.slice();
  }
  function calculer(S, upto) {
    const T = S.teams.map(t => ({ t: t.id, gp: 0, w: 0, l: 0, o: 0, pts: 0, gf: 0, ga: 0, rw: 0, f: [], hr: [0, 0, 0], ar: [0, 0, 0] }));
    S.res.slice(0, upto).forEach(r => r.forEach(b => [0, 1].forEach(k => { const x = T[k ? b.a : b.h], win = b.s[k] > b.s[1 - k], q = win ? 0 : b.x ? 2 : 1; x.gp++; x.gf += b.s[k]; x.ga += b.s[1 - k]; (k ? x.ar : x.hr)[q]++; x.f.push('VDP'[q]); if (win) { x.w++; x.pts += 2; if (b.x !== 'TB') x.rw++; } else if (b.x) { x.o++; x.pts++; } else x.l++; })));
    return T.sort((a, b) => b.pts - a.pts || a.gp - b.gp || b.rw - a.rw || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
  }
  const serG = s => { const n = s.w[0] + s.w[1]; return [0, 1, 4, 6].includes(n) ? [s.a, s.b] : [s.b, s.a]; };
  const serOver = s => Math.max(...s.w) === 4;
  function today(S) {
    if (S.ph === 'season') return S.sched[S.r].map(g => ({ h: g[0], a: g[1] }));
    if (S.ph === 'playoffs') return S.po[S.po.length - 1].filter(s => !serOver(s)).map(s => { const [h, a] = serG(s); return { h, a, ser: s }; });
    return [];
  }
  /* ---------- Ajustements de série ----------
     Entre deux matchs, un DG choisit une réponse ; elle ne vaut que pour le match suivant.
     pr, pq : volume et qualité de ses chances ; cr, cq : ceux de l'adversaire ; pen : ses punitions. */
  const AJUSTEMENTS = {
    matchup: { n: 'Match your top pair against their big line', effet: 'Their chances are less dangerous, your offense suffers a little.', pr: .98, cq: .92 },
    fermer: { n: 'Tighten up', effet: 'Fewer chances both ways, especially for them.', pq: .96, cr: .95, cq: .93 },
    attaque: { n: 'Open it up', effet: 'Better chances for you, and a few for them.', pq: 1.09, cq: 1.04 },
    discipline: { n: 'Stay out of the box', effet: 'A lot fewer penalties.', pr: .99, pen: .7 },
    gardien: { n: 'Change goalie', effet: 'Your backup gets the start.' },
    discours: { n: 'Talk to the room', effet: 'Backs to the wall: the players raise their game a notch.', pr: 1.05, pq: 1.03 },
  };
  // Le DG est descendu dans la chambre : ça se voit au match suivant, et seulement celui-là
  function chambre(S, t, aj) {
    const c = t === S.me ? S.chambre : S.bureaux?.[t]?.chambre, g = c?.yr === S.yr && c.glace;
    if (!g) return aj || null;
    const out = { ...aj }; for (const k of ['pr', 'pq', 'cr', 'cq', 'pen', 'hit']) if (g[k]) out[k] = (out[k] || 1) * g[k];
    return out;
  }
  /* ---------- L'ancien club ----------
     Une fois par jour, on note qui a changé de club et dans quel état d'esprit. */
  // Son parcours : les échanges entre les autres clubs, les signatures et le ballottage. Mes propres échanges y sont déjà
  function deplacement(S, p, de, c) {
    const an = `${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, v = S.teams[c].city;
    const d = p.fil?.at(-1); if (d && d[0] === an && !d[2] && d[1].includes(v)) return;
    (p.fil ||= []).push([an, p.troc ? `Traded from ${S.teams[de].city} to ${v}` : p.recl === 2 ? `Claimed off waivers by ${v}` : `Signs with ${v}`, 1]);
  }
  function suivreClubs(S) {
    const j = S.yr * 1000 + S.d; if (S.clubsVus === j) return; S.clubsVus = j;
    for (const p of S.P) {
      const c = p.t === -4 ? p.ferme : p.t; if (!(c >= 0)) continue;
      if (p.dc !== undefined && p.dc !== c) p.ex = { t: p.dc, yr: S.yr, d: S.d, n: 0, c: p.troc ? 'echange' : 'parti', h: p.demande || p.trahi !== undefined ? 'fache' : p.troc && (p.moral ?? 70) >= 60 ? 'blesse' : 'neutre' };
      if (p.ex?.h === 'blesse' && p.ex.d === S.d && p.ex.yr === S.yr) vivre(S, p, 'echange');
      if (p.dc !== undefined && p.dc !== c) deplacement(S, p, p.dc, c);
      p.dc = c; delete p.troc; if (p.recl === 2) p.recl = 1;
    }
  }
  /* ---------- Ce qu'il vit ----------
     Le caractère d'un joueur part de son tempérament, puis sa carrière le change : une coupe l'endurcit, un échange ou
     une longue blessure le fragilise. On garde ses quatre derniers événements : p.vecu = [[quoi, saison]].
     p.mef = { t, v } : ce que vaut la parole de ce club pour lui (positif : il se méfie). */
  const VECU = { echange: -1, blessure: -1.5, coupe: 1.5, honneur: 1, tenue: 1, brisee: -1.5 };
  function vivre(S, p, quoi) { if (p.vecu?.some(x => x[0] === quoi && x[1] === S.yr)) return; (p.vecu ||= []).push([quoi, S.yr]); if (p.vecu.length > 4) p.vecu.shift(); }
  const nerf = p => p.a[p.p === 'G' ? 5 : 12] + (p.vecu ? Math.max(-3, Math.min(3, p.vecu.reduce((s, x) => s + (VECU[x[0]] || 0), 0))) : 0);
  function parole(S, p, tenue) {
    vivre(S, p, tenue ? 'tenue' : 'brisee');
    const v = p.mef?.t === S.me ? p.mef.v : 0; p.mef = { t: S.me, v: Math.max(-2, Math.min(3, v + (tenue ? -1 : 2))) };
  }
  const mefiance = (p, t) => p.mef?.t === t ? p.mef.v : 0;
  const retourne = (S, p, t) => !!p.ex && p.ex.t === t && p.ex.n < 2 && p.ex.yr >= S.yr - 1 && p.t >= 0 && p.t !== t;
  // Ce que ça change à son jeu : le compétiteur veut le montrer, le sensible est pris par l'émotion
  function elanRetour(p, salue) {
    const c = nerf(p), fort = c >= 13, doux = c <= 9;
    if (salue) return doux ? .96 : 1;
    if (p.ex.h === 'neutre') return 1.01;
    return fort ? 1.06 : doux ? (p.ex.h === 'fache' ? .95 : .97) : 1.03;
  }
  const serieDe = (S, t) => S.ph === 'playoffs' ? S.po[S.po.length - 1].find(x => (x.a === t || x.b === t) && !serOver(x)) : null;
  const ajustement = (S, t) => { const x = serieDe(S, t), a = S.teams[t].aj; return x && a && a.yr === S.yr && a.tour === S.po.length && a.match === x.g.length ? a.k : null; };
  // Ce que ton adjoint propose, d'après le dernier match de la série
  function ajustements(S, t = S.me) {
    const x = serieDe(S, t);
    if (!x || !x.g.length) return [];
    const b = x.g[x.g.length - 1], k = b.h === t ? 0 : 1, pour = b.s[k], contre = b.s[1 - k], l = [];
    if (x.w[x.a === t ? 1 : 0] === 3) l.push(['discours', 'One loss and it’s over.']);
    if (contre >= 4) l.push(['gardien', `${((n,m)=>n+" "+(+n===1?m:m+"s"))(contre,'goal')} against last game.`]);
    if (b.pp?.[1 - k]?.[1] >= 4 || b.pp?.[1 - k]?.[0] >= 2) l.push(['discipline', 'Their power play hurt you.']);
    if (pour <= 2) l.push(['attaque', `Only ${pour} goal${(pour !== 1 ? 's' : '')?'s':''} last game.`]);
    if (contre >= 3) l.push(['fermer', 'They had too much room.']);
    if (!humain(S, t)) l.push(['matchup', 'Their top line is dictating the pace.']); // un DG règle ça avant le match, dans ses confrontations
    l.push(['fermer', 'Play tight, playoff style.'], ['attaque', 'Go after them.']);
    return l.filter(([c], i) => l.findIndex(y => y[0] === c) === i).slice(0, 3).map(([c, raison]) => ({ k: c, raison, ...AJUSTEMENTS[c] }));
  }
  function ajuster(S, k) {
    const x = serieDe(S, S.me);
    if (!x || (k && !AJUSTEMENTS[k])) return false;
    S.teams[S.me].aj = k && ajustement(S, S.me) !== k ? { k, yr: S.yr, tour: S.po.length, match: x.g.length } : null;
    return true;
  }
  /* Entre deux matchs de série, l'entraîneur adverse répond à ce qu'il vient de voir, comme ton adjoint te le propose.
     Il ne répète pas un ajustement qui vient d'échouer, et ne touche à rien quand il gagne. */
  function riposter(S) {
    if (S.ph !== 'playoffs') return;
    for (const x of S.po[S.po.length - 1]) {
      if (serOver(x) || !x.g.length) continue;
      const b = x.g[x.g.length - 1], perdant = b.s[0] > b.s[1] ? b.a : b.h;
      for (const t of [x.a, x.b]) {
        if (humain(S, t)) continue;
        const avant = S.teams[t].aj; S.teams[t].aj = null;
        if (t !== perdant || R() > .85) continue;
        const L = S.teams[t].L.G, releve = ovr(S.P[L[1]]) >= ovr(S.P[L[0]]) - 7, rate = avant?.yr === S.yr && avant.tour === S.po.length ? avant.k : '';
        const c = ajustements(S, t).find(a => a.k !== rate && (a.k !== 'gardien' || releve));
        if (c) S.teams[t].aj = { k: c.k, yr: S.yr, tour: S.po.length, match: x.g.length };
      }
    }
  }
  // La date du jour : S.d est celle du prochain match, qui peut être dans deux ou trois jours
  const auj = S => S.prat?.an === S.yr && S.prat.auj < S.d && !['done', 'repechage', 'intersaison'].includes(S.ph) ? S.prat.auj : S.d;
  // Le gel des Fêtes : du 20 au 27 décembre, ni échange ni renvoi. Le marché rouvre le 28.
  const GEL = [79, 86], gel = S => S.ph === 'season' && auj(S) >= GEL[0] && auj(S) <= GEL[1];
  const myGame = S => today(S).find(g => g.h === S.me || g.a === S.me);
  const mk = (S, g) => new Match(S, g.h, g.a, S.ph === 'playoffs');

  // Les événements qui méritent d'interrompre le DG après le match
  // discret : au courriel seulement, sans fenêtre qui interrompt
  function majeur(S, genre, i, texte, bilan, discret) { (S.majeurs ||= []).push({ genre, i, texte, bilan, d: S.d, ...(discret ? { discret: true } : {}) }); if (S.majeurs.length > 8) S.majeurs.shift(); }
  // Gestes qui mènent à l'expulsion : [motif, matchs min, matchs max, fréquence]
  /* Les mineures du règlement de la LNH, avec leur poids relatif : les plus courantes en tête. Le total des punitions ne change pas. */
  const MINEURES = [['tripping', 14], ['hooking', 11], ['holding', 10], ['high-sticking', 10], ['interference', 9], ['slashing', 9], ['roughing', 7], ['cross-checking', 6],
    ['puck over the glass', 4], ['goaltender interference', 3], ['boarding', 3], ['elbowing', 2], ['delay of game', 2], ['unsportsmanlike conduct', 2], ['holding the stick', 2],
    ['charging', 1.5], ['diving', 1], ['kneeing', 1], ['checking from behind', 1], ['illegal check to the head', 1], ['closing his hand on the puck', 1], ['clipping', .7],
    ['playing with a broken stick', .5], ['illegal equipment', .3], ['throwing his stick', .3], ['abuse of officials', .3]];
  const BANCS = [['too many men on the ice', 80], ['too many men on the ice', 8], ['leaving the bench', 4], ['bench abuse of officials', 8]];
  const DU_GARDIEN = ['delay of game', 'tripping', 'roughing', 'high-sticking', 'puck over the glass', 'slashing'];
  const GESTES = [['a kicking motion', 4, 10, 1], ['slew-footing', 2, 5, 2], ['head-butting', 3, 8, 1], ['spearing', 2, 6, 2], ['butt-ending', 2, 5, 1], ['a violent charge', 2, 5, 4], ['a hit to the head', 2, 4, 25], ['a check from behind', 2, 8, 18], ['a slash', 2, 6, 15], ['a cross-check to the face', 2, 6, 12], ['an elbow', 2, 8, 10], ['a knee', 2, 5, 10], ['a dangerous trip', 2, 5, 6], ['butt-ending an opponent', 2, 5, 3], ['spearing an opponent', 3, 6, 2], ['excessive roughness', 1, 2, 4]];
  // Très rares, hors de la glace : [motif, matchs]
  const HORS_GLACE = [['a positive test for a banned substance', 20], ['a breach of the sports betting rules', 41]];
  function horsGlace(S) {
    if (S.ph !== 'season' || R() > .0012) return; // environ un cas aux dix saisons
    const p = pick(S.P.filter(x => x.t >= 0 && !x.sus)), [w, matchs] = pick(HORS_GLACE);
    p.sus = matchs;
    news(S, `${p.f} ${p.l} suspended ${((n,m)=>n+" "+(+n===1?m:m+"s"))(matchs,'game')} for ${w}.`, p.t);
    chez(S, p.t, () => majeur(S, 'Suspension', p.i, `Suspended ${((n,m)=>n+" "+(+n===1?m:m+"s"))(matchs,'game')} for ${w}.`));
  }
  // Ce que le joueur cache : on l'apprend seulement après les séries
  const CACHEES = ['a fractured wrist', 'a torn shoulder', 'cracked ribs', 'a sports hernia', 'an unstable knee', 'a broken thumb'];
  function reveler(S) {
    const autres = [];
    for (const p of S.P) if (p.cache) {
      if (humain(S, p.t)) {
        chez(S, p.t, () => { news(S, `We’re only learning it now: ${p.f} ${p.l} played for weeks with ${p.cache}.`, p.t);
          majeur(S, 'Hidden injury', p.i, `He was playing with ${p.cache} and didn’t say so. His play suffered.`); });
      } else if (p.t >= 0) autres.push(p);
      delete p.cache;
    }
    if (!autres.length) return;
    const noms = autres.sort((a, b) => ovr(b) - ovr(a)).slice(0, 3).map(p => `${p.f} ${p.l} (${S.teams[p.t].city})`);
    news(S, autres.length === 1 ? `We’re only learning it now: ${noms[0]} played hurt for part of the season.`
      : `The season is over and the truth comes out: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(autres.length,'player')} were playing hurt, including ${noms.join(', ')}.`);
  }
  // La vie hors de la glace
  function vie(S) {
    for (const p of S.P) {
      if (p.t >= 0) {
        // Échangé : parfois la famille ne suit pas
        if (p.club >= 0 && p.club !== p.t && R() < .18) { p.moral = Math.max(0, (p.moral ?? 70) - 14); news(S, `${p.f} ${p.l}’s partner doesn’t want to move: his mind is elsewhere.`, p.t); chez(S, p.t, () => majeur(S, 'Personal life', p.i, 'His partner doesn’t want to move. He needs time.')); }
        p.club = p.t;
        if (p.age <= 22 && !['CAN', 'USA'].includes(p.pays) && R() < .0025) { p.moral = Math.max(0, (p.moral ?? 70) - 12); news(S, `${p.f} ${p.l} is homesick.`, p.t); chez(S, p.t, () => majeur(S, 'Personal life', p.i, 'He’s homesick. A meeting could help.')); }
        if (p.p !== 'G' && !p.cache && !p.inj && R() < .0004 * frequenceBlessures(S)) p.cache = pick(CACHEES);
      }
    }
    // Un virus fait le tour d'un vestiaire
    if (R() < .007) {
      const t = ri(0, S.teams.length - 1), c = roster(S, t).filter(p => !p.inj && !p.grippe).sort(() => R() - .5).slice(0, 4);
      c.forEach(p => p.grippe = ri(6, 9));
      if (c.length) { news(S, `A virus is going through the ${S.teams[t].nick} locker room: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(c.length,'player')} weakened for a week.`, t); chez(S, t, () => majeur(S, 'Virus', c[0].i, `A virus is going through the locker room: ${c.map(p => `${p.f} ${p.l}`).join(', ')}.`)); }
    }
  }
  // Grippe et naissances, tirées pour la prochaine journée de matchs
  function imprevus(S, gap) {
    S.P.forEach(p => {
      // Un malade qui a joué peut contaminer un coéquipier
      if (p.expo) { const pres = R() < p.expo ? roster(S, p.t).filter(x => x.i !== p.i && !x.inj && !x.grippe) : []; if (pres.length) { const v = pick(pres); v.grippe = ri(3, 5) + gap; chez(S, p.t, () => news(S, `${p.f} ${p.l} played sick: ${v.f} ${v.l} now has the flu.`)); } delete p.expo; }
      if (p.grippe && (p.grippe -= gap) <= 0) delete p.grippe;
      delete p.repos; delete p.grf;
    });
    if (S.ph !== 'season' && S.ph !== 'playoffs') return;
    for (const p of S.P) if (p.t >= 0 && !p.inj && !p.grippe && R() < .0012) { p.grippe = ri(3, 6); chez(S, p.t, () => news(S, `${p.f} ${p.l} has the flu: he’d play at less than 100% for ${((n,m)=>n+" "+(+n===1?m:m+"s"))(p.grippe,'day')}.`)); }
    // Une naissance par saison environ dans toute la ligue
    if (R() < .012) { const c = S.P.filter(p => p.t >= 0 && p.age >= 23 && p.age <= 36 && !absent(S, p)); if (!c.length) return; const p = pick(c); p.conge = 1; p.moral = Math.min(100, (p.moral ?? 70) + 8); news(S, `${p.f} ${p.l} is expecting a baby any hour now: he’s off for the next game.`, p.t); }
  }
  function commit(S, m, ser) {
    const key = m.po ? 'q' : 's', b = m.box(); S.lastG ||= {};
    m.sd.forEach((s, k) => {
      S.lastG[s.t] = s.g; (S.lieu ||= {})[s.t] = m.sd[0].t;
      // Départs de suite de chaque gardien
      if (!m.po) { const d1 = S.P[s.used[0]]; d1.ds = (S.gap >= 5 ? 0 : d1.ds || 0) + 1; for (const i of s.L.G) if (i !== d1.i && S.P[i]) delete S.P[i].ds; }
      for (const i in s.b) { const p = S.P[i], v = s.b[i]; if (key === 's' && (p.p === 'G' ? v[7] : v[14])) passer(p, m.sd[0] === s ? m.sd[0].t : m.sd[1].t); v.forEach((x, j) => p[key][j] += x); noter(p, v, key, s.av[i]); const min = v[p.p === 'G' ? 7 : 14] / 60; if (min) { const en = p.p === 'G' ? p.a[6] : p.a[5]; p.c = clamp(p.c - min * (p.p === 'G' ? .13 : p.p === 'D' ? .29 : .36) * (1.35 - en * .03) * (s.T.fore === 'agr' ? 1.1 : 1), 30, 100); } p.fo = +clamp(p.fo * .93 + N(0, .32), -2.2, 2.2).toFixed(2); }
    });
    // Les petits compteurs de la saison ; S.menuAn dit qu'ils ont été tenus depuis le premier match de l'année
    if (!m.po && !S.r) S.menuAn = S.yr;
    m.sd.forEach(s => m.menu(s.used[0], 3));
    for (const i in m.menus) { const c = (S.P[i].menu ||= {})[key] ||= [0, 0, 0, 0]; m.menus[i].forEach((n, x) => c[x] += n); }
    // Le sommaire garde les notes des matchs d'un club dirigé par quelqu'un
    if (m.sd.some(s => humain(S, s.t))) b.nt = m.sd.map(s => Object.keys(s.b).map(i => [+i, note(S.P[i], s.b[i], s.av[i])]).filter(x => x[1] !== null).sort((x, y) => y[1] - x[1]));
    m.sd.forEach((s, k) => { if (humain(S, s.t)) (typeof Diagnostic !== 'undefined' ? Diagnostic : require('./diagnostic.js')).noter(S, m, k); });
    // Les gardiens ont des passes : quelques matchs en feu, ou à se chercher
    m.sd.forEach(s => s.used.forEach(i => {
      const p = S.P[i], v = s.b[i];
      if (p.gar) { if (--p.gar.n <= 0) delete p.gar; return; }
      if (v[4] < 18) return;
      const taux = 1 - v[5] / v[4], signe = taux >= .935 && R() < .3 ? 1 : taux <= .87 && R() < .3 ? -1 : 0;
      if (!signe) return;
      p.gar = { n: ri(3, 8), v: +(signe * (.8 + R() * .6)).toFixed(2) };
      if (humain(S, p.t)) chez(S, p.t, () => news(S, signe > 0 ? `${p.f} ${p.l} is on fire: make the most of it.` : `${p.f} ${p.l} is in a slump.`));
    }));
    // Séquences : matchs d'affilée avec au moins un point
    m.sd.forEach(s => { for (const i in s.b) { const p = S.P[i], v = s.b[i]; if (p.p === 'G' || !v[14]) continue; if (v[1] + v[2]) p.serie = (p.serie || 0) + 1; else delete p.serie;
      if (!m.po && p.serie >= 5 && p.serie > ((S.records ||= {}).seriePts?.v ?? 0)) S.records.seriePts = { v: p.serie, i: p.i, qui: `${p.f} ${p.l}`, t: p.t, detail: `${2025 + S.yr}-${String(26 + S.yr).slice(-2)} season` }; } });
    (m.faits || []).forEach(([i, texte, record]) => { const p = S.P[i]; if (record) chez(S, p.t, () => { news(S, texte); majeur(S, 'Record', i, texte); }); });
    // Un match de suspension purgé pour chaque suspendu des deux équipes
    m.sd.forEach(s => roster(S, s.t).forEach(p => { if (p.conge) delete p.conge; }));
    m.sd.forEach(s => roster(S, s.t).forEach(p => { if (p.sus > 0 && !--p.sus) { delete p.sus; chez(S, p.t, () => news(S, `${p.f} ${p.l} has served his suspension.`)); } }));
    // Un compte réglé ou non : la rancune vaut pour le prochain match entre ces deux clubs
    const cle = paire(m.sd[0].t, m.sd[1].t);
    // Le compte se règle en un match ; un nouveau geste en ouvre un autre
    m.sd.forEach((s, k) => { for (const i in s.b) if (S.P[i].compte?.t === m.sd[1 - k].t) delete S.P[i].compte; });
    for (const [i, v, t] of m.coupables || []) S.P[i].compte = { t, v, yr: S.yr };
    if (S.rancunes) delete S.rancunes[cle];
    if (m.sale) { (S.rancunes ||= {})[cle] = { yr: S.yr, ...m.sale }; for (const [k, x] of m.sd.entries()) if (humain(S, x.t)) chez(S, x.t, () => news(S, `The next game against ${S.teams[m.sd[1 - k].t].city} should get physical: nobody has forgotten ${m.sale.mot}.`)); }
    (m.clous || []).forEach(i => { const p = S.P[i]; p.moral = Math.max(0, (p.moral ?? 70) - 5); news(S, `${p.f} ${p.l} watched the third period from the bench.`); });
    // Le gardien d'urgence a joué : toute la ligue en parle
    for (const [i, t] of m.urgences || []) { const p = S.P[i], x = m.sd.find(s => s.t === t).b[i], ab = S.teams[t].city; news(S, `${p.f} ${p.l}, ${p.metier} and emergency goalie for ${ab}, played in the big league: ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x[4] - x[5],'save')} on ${((n,m)=>n+" "+(+n===1?m:m+"s"))(x[4],'shot')}.`); }
    (m.inj || []).forEach(([i, d, w, per, t]) => { const p = S.P[i]; if (p.t >= 0) Pers_().noter(S, p.t, 'bl'); d = (typeof Finances !== 'undefined' ? Finances : require('./finances.js')).soigner(S, p.t, d); p.inj = d; p.iw = w; delete p.soin; delete p.risque; delete p.joue; delete p.rechute; (p.hb ||= []).unshift({ yr: S.yr, d: S.d, iw: w, j: d }); p.hb.length = Math.min(p.hb.length, 8); if (d >= 60) vivre(S, p, 'blessure'); if (d >= 20) (p.fil ||= []).push([`${2025 + S.yr}-${String(26 + S.yr).slice(-2)}`, `Injury (${w}), about ${duree(d)}`]); chez(S, p.t, () => { news(S, `${p.f} ${p.l} injured (${w}), out about ${duree(d)}.`); majeur(S, 'Injury', i, `${w[0].toUpperCase() + w.slice(1)}. Out about ${duree(d)}.`, { w, d, per, t }, d < 14 && ovr(p) < 80); }); });
    if (m.po) eprouver(S, m);
    (m.exp || []).forEach(([i, x]) => { const p = S.P[i], j = Discipline_().juger(S, p, x), w = x.w, matchs = j.n; if (matchs) { p.sus = matchs; if (humain(S, p.t)) chez(S, p.t, () => Discipline_().annoncer(S, p, x, j)); } chez(S, p.t, () => {
      const suite = matchs ? `Suspended ${matchs} game${(matchs !== 1 ? 's' : '')?'s':''}.` : `No suspension, $${pick(['2,000', '3,500', '5,000'])} fine.`;
      news(S, `${p.f} ${p.l} ejected (${w}). ${suite}`); majeur(S, matchs ? 'Suspension' : 'Ejection', i, `Ejected for ${w}. ${suite}`); }); });
    m.sd.forEach((s, k) => { for (const i in s.b) { const p = S.P[i], v = s.b[i]; if (p.p !== 'G' && v[1] >= 3) news(S, `${p.f} ${p.l} scores ${((n,m)=>n+" "+(+n===1?m:m+"s"))(v[1],'goal')} against ${S.teams[m.sd[1 - k].t].city}.`, p.t); if (p.p === 'G' && v[6]) news(S, `Shutout for ${p.f} ${p.l}, ${((n,m)=>n+" "+(+n===1?m:m+"s"))(v[4],'save')}.`, p.t); } });
    if (ser) { b.d = S.d; const w = b.s[0] > b.s[1] ? b.h : b.a; ser.w[w === ser.a ? 0 : 1]++; ser.g.push(b); }
    return b;
  }
  // En séries, on joue avec ce qu'on a : des bobos qui diminuent, et de courtes blessures qu'on endure
  const BOSSES = ['banged-up ribs', 'a sore wrist', 'a swollen ankle', 'a sore shoulder', 'a shaky knee', 'a locked-up back'];
  function eprouver(S, m) {
    for (const [i, d] of m.inj || []) { const p = S.P[i]; if (p.p !== 'G' && !humain(S, p.t) && p.inj && d <= 14 && !p.iw.startsWith('concussion') && R() < .6) { p.joue = { iw: p.iw, j: d + 7, risque: .03 }; p.inj = 0; } }
    for (const s of m.sd) for (const i in s.b) {
      const p = S.P[i];
      if (p.p === 'G' || p.inj || p.joue || !s.b[i][14] || R() >= .012) continue;
      p.joue = { iw: pick(BOSSES), j: ri(6, 14), risque: .008 };
      chez(S, p.t, () => news(S, `${p.f} ${p.l} will play with ${p.joue.iw}: he’s at less than 100%.`));
    }
  }
  function finishDay(S, live) {
    const gs = today(S), out = gs.map(g => { const m = live && live.sd[0].t === g.h && live.sd[1].t === g.a ? live.run() : mk(S, g).run(); return commit(S, m, g.ser); });
    horsGlace(S);
    let gap = 2;
    if (S.ph === 'season') { S.res[S.r] = out; alleger(S, S.r - 12); gap = ecart(S.d, S.r); S.r++; if (S.r >= S.sched.length) { endSeason(S); gap = 5; } }
    else if (S.ph === 'playoffs' && S.po[S.po.length - 1].every(serOver)) { nextRound(S); gap = 4; }
    riposter(S);
    S.gap = gap; S.d += gap;
    imprevus(S, gap);
    if (S.ph === 'season') vie(S);
    if (S.ph === 'done') reveler(S);
    // Le médecin et le préparateur de chaque club : guérison, rechutes, récupération
    const soins = S.pers ? S.teams.map(t => [Pers_().eff(S, t.id, 'med', 0), Pers_().eff(S, t.id, 'med', 1), Pers_().eff(S, t.id, 'phy', 0)]) : null, soin9 = p => soins?.[p.t] || [0, 0, 0];
    S.P.forEach(p => { const en = p.p === 'G' ? p.a[6] : p.a[5], [gue, rec, end] = soin9(p); p.c = clamp(p.c + gap * (2.7 + en * .13) * (1 + .015 * end), 0, 100); soigner(p, gap);
      // Il a joué un seul soir avant sa guérison : soit il l'a aggravée, soit il lui reste les mêmes jours à soigner
      if (p.joue?.soir) { const x = p.joue; delete p.joue; if (p.inj) return; if (R() < x.risque) { p.inj = ri(14, 28); p.iw = x.iw; chez(S, p.t, () => news(S, `${p.f} ${p.l} aggravated his injury by playing: out about ${duree(p.inj)}.`)); } else if (x.j > gap) { p.inj = x.j - gap; p.iw = x.iw; } else delete p.soin; return; }
      if (p.joue) { if (!p.inj && R() < p.joue.risque * gap) { p.inj = ri(14, 35); p.iw = p.joue.iw; delete p.joue; chez(S, p.t, () => news(S, `${p.f} ${p.l} aggravated his injury by playing: out about ${duree(p.inj)}.`)); return; } p.joue.j -= gap; if (p.joue.j <= 0) delete p.joue; } if (p.inj) { p.inj = Math.max(0, p.inj - gap - (gue && R() < Math.abs(gue) * .02 * gap ? Math.sign(gue) : 0)); bilanMedical(p, gap, S.d); if (!p.inj) {
        // Retour au jeu : une blessure sérieuse laisse des traces, et une commotion peut revenir
        if (p.iw.startsWith('concussion') && !p.rechute && R() < .15 * (1 - .05 * rec)) { Pers_().noter(S, p.t, 'rec'); p.inj = ri(5, 15); p.rechute = true; chez(S, p.t, () => news(S, `Setback for ${p.f} ${p.l}: concussion, about ${p.inj} more days.`)); return; }
        const risque = p.risque ?? risqueRepos(p);
        if (risque && !p.rechute && R() < risque * (1 - .05 * rec)) { Pers_().noter(S, p.t, 'rec'); p.rechute = true; p.inj = ri(10, 30); delete p.risque; chez(S, p.t, () => news(S, `Setback for ${p.f} ${p.l}: ${p.iw}, about ${duree(p.inj)} more.`)); return; }
        Pers_().noter(S, p.t, 'ret'); delete p.soin; delete p.risque; p.rechute = false; p.c = Math.min(p.c, 78); marquer(p); chez(S, p.t, () => news(S, `${p.f} ${p.l} is back in action.`));
      } } });
    S.teams.forEach(t => { if (!humain(S, t.id) && S.r % 4 === 0) t.L = autoLines(S, t.id); });
    if (S.ph === 'season') for (const t of S.teams) if (!humain(S, t.id) && S.r % FEN === t.id % FEN) revoir(S, t.id);
    return out;
  }
  function alleger(S, r) {
    for (const b of S.res[r] || []) if (!humain(S, b.h) && !humain(S, b.a)) { b.go = []; b.pn = []; b.st = []; b.stt = []; }
  }
  const pts = s => s[1] + s[2], sv = s => s[4] ? 1 - s[5] / s[4] : 0, gaa = s => s[7] ? s[5] * 3600 / s[7] : 0;
  const Prix_ = () => typeof Trophees !== 'undefined' ? Trophees : require('./trophees.js');
  function endSeason(S) {
    const T = table(S);
    Prix_().saison(S, T);
    const q = [0, 1].flatMap(c => qualifies(S, c, T).series);
    S.ph = 'playoffs'; S.po = [q.map(([a, b]) => ser(a, b))];
    for (const c of S.choix || []) {
      if (!c.cond || c.cond.yr !== S.yr) continue;
      const { de } = c.cond, remplie = q.flat().includes(de) && S.choix.some(x => x !== c && x.an === c.an && x.ronde === c.ronde - 1 && x.t === de);
      (typeof Trade !== 'undefined' ? Trade : require('./trade.js')).conditionFinie(S, c, remplie); delete c.cond;
      const haut = q.flat().includes(de) && S.choix.find(x => x !== c && x.an === c.an && x.ronde === c.ronde - 1 && x.t === de);
      if (haut) { haut.t = c.t; c.t = de; }
      news(S, haut ? `Condition met: ${S.teams[de].city} is in the playoffs, the pick becomes a ${haut.ronde === 1 ? '1st' : (v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(haut.ronde)}-round pick for ${S.teams[haut.t].city}.` : `Condition not met: ${S.teams[de].city}’s ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(c.ronde)}-round pick stays as is.`, haut ? haut.t : c.t);
    }
    news(S, q.flat().includes(S.me) ? `The ${S.teams[S.me].nick} are in the playoffs! They finish ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(T.findIndex(x => x.t === S.me) + 1)}.` : `Season over in ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(T.findIndex(x => x.t === S.me) + 1)} place. No playoffs this year.`);
    news(S, `${S.teams[T[0].t].city} finishes atop the standings with ${((n,m)=>n+" "+(+n===1?m:m+"s"))(T[0].pts,'point')}.`, T[0].t);
  }
  /* ---------- La réputation du DG, de 0 à 100 ---------- */
  const reput = S => S.reput ?? 50;
  // Note un geste qui fait parler, pour le club dont le bureau est ouvert
  function noterDg(S, delta, motif) {
    if (!delta) return;
    S.reput = Math.round(Math.max(0, Math.min(100, reput(S) + delta)) * 10) / 10;
    const l = S.reputFil ||= [], an = S.yr;
    // Les petits gestes répétés d'une même saison tiennent sur une ligne
    if (l[0]?.motif === motif && l[0].yr === an) l[0].v = Math.round((l[0].v + delta) * 10) / 10;
    else l.unshift({ yr: an, motif, v: delta });
    l.length = Math.min(l.length, 8);
  }
  // Un DG respecté paie un peu moins cher, un DG mal vu un peu plus (±7,5 %)
  const attrait = S => 1 - (reput(S) - 50) * .0015;
  const ser = (a, b) => ({ a, b, w: [0, 0], g: [] }), winner = s => s.w[0] === 4 ? s.a : s.b;
  function nextRound(S) {
    const last = S.po[S.po.length - 1];
    if (last.length === 1) { const c = winner(last[0]); if (humain(S, c)) chez(S, c, () => noterDg(S, 15, 'Cup champion')); }
    last.forEach(s => news(S, `${S.teams[winner(s)].city} eliminates ${S.teams[winner(s) === s.a ? s.b : s.a].city} in ${((n,m)=>n+" "+(+n===1?m:m+"s"))(s.g.length,'game')}.`, winner(s)));
    if (last.length > 1) {
      const rk = table(S).map(x => x.t), w = last.map(winner), suite = [];
      for (let i = 0; i < w.length; i += 2) { const [a, b] = [w[i], w[i + 1]].sort((x, y) => rk.indexOf(x) - rk.indexOf(y)); suite.push(ser(a, b)); }
      S.po.push(suite); return;
    }
    const c = winner(last[0]), T = table(S), my = T.findIndex(x => x.t === S.me), r = T[my];
    S.ph = 'done'; S.champ = c;
    const mvp = Prix_().series(S, last[0]);
    const nm = i => S.P[i].f + ' ' + S.P[i].l;
    S.hist.unshift({ yr: S.yr, champ: S.teams[c].city + ' ' + S.teams[c].nick, ct: c, my: my + 1, rec: `${r.w}-${r.l}-${r.o}`, pts: r.pts, top: nm(S.aw[0][1]) + ', ' + S.aw[0][2], mvp: mvp ? nm(mvp.i) : '' });
    news(S, `The ${S.teams[c].city} ${S.teams[c].nick} win the War Room Cup!`, c);
  }
  // Version 1 : on rejoue une saison avec les mêmes joueurs (pas encore de vieillissement ni de repêchage)
  function replay(S) {
    // La ligue se recalibre d'un été à l'autre : autour de six buts par match, comme la LNH
    const butsAn = S.P.reduce((t, x) => t + (x.p !== 'G' ? x.s[1] : 0), 0), matchsAn = table(S).reduce((t, l) => t + l.w + l.l + l.o, 0) / 2;
    if (matchsAn > 400) {
      // Le pourcentage d'arrêts aussi, autour de ,895 : la relève des gardiens ne suit pas toujours celle des marqueurs. Moins de buts par tir, donc plus de tirs
      const g = S.P.filter(p => p.p === 'G' && p.s[0]), tirs = g.reduce((t, p) => t + p.s[4], 0), buts = g.reduce((t, p) => t + p.s[5], 0), avant = S.cag || 1;
      if (tirs > 1000) S.cag = +clamp(avant * Math.pow(.105 / (buts / tirs), .9), .7, 1.25).toFixed(3);
      S.cal = +clamp((S.cal || CAL) * Math.pow(6.1 / (butsAn / matchsAn), .8) * avant / (S.cag || 1), .8, 1.45).toFixed(3);
    }
    S.rangP = table(S).map(x => x.t); // la priorité au ballottage jusqu'au 1er novembre
    S.yr++; S.r = 0; S.d = 0; S.gap = 0; S.ph = 'season'; S.sched = schedule(); S.res = []; S.po = null; S.news = []; S.aw = null; S.awc = null; delete S.gala; S.champ = null; S.lastG = {}; S.lieu = {};
    S.majeurs = []; S.P.forEach(p => { delete p.serie; delete p.menu; delete p.nt; delete p.av; delete p.gar; delete p.grippe; delete p.conge; delete p.eq; delete p.et; p.dern = p.s[0]; if (p.k?.type === 'ELC' && p.age <= 19 && p.q[0]) p.dser = p.q[0]; p.dmin = p.p !== 'G' && p.s[0] ? p.s[14] / p.s[0] / 60 : 0; delete p.sus; delete p.susp; p.s = p.p === 'G' ? gStat() : sStat(); p.q = p.p === 'G' ? gStat() : sStat(); p.c = 100; soigner(p, 110); if (p.inj) { p.inj = Math.max(0, p.inj - 110); if (!p.inj) marquer(p); } p.fo = +N(0, 1).toFixed(2); });
    S.teams.forEach(t => { if (!humain(S, t.id)) { t.L = autoLines(S, t.id); t.T = autoTactics(S, t.id); } }); S.pred = power(S); news(S, `New season. The experts pick the ${S.teams[S.me].nick} to finish ${(v=>{const n=parseInt(v);return n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')})(S.pred.indexOf(S.me) + 1)}.`);
  }
  /* La sauvegarde n'écrit pas les valeurs de départ des joueurs : une ligue de 32 clubs en a des milliers.
     Le champ z note ce qui a été omis, pour tout remettre à la lecture. */
  const vide = (n) => v => Array.isArray(v) && v.length === n && v.every(x => x === 0);
  const OMIS = [['s', vide(15), () => sStat()], ['s', vide(8), () => gStat()], ['q', vide(15), () => sStat()], ['q', vide(8), () => gStat()], ['inj', v => v === 0, () => 0], ['c', v => v === 100, () => 100],
    ['chim', v => v === 0, () => 0], ['graveAn', v => v === false, () => false], ['rechute', v => v === false, () => false], ['demande', v => v === false, () => false], ['courbe', v => v === 'normale', () => 'normale']];
  const PERDU = ['hb', 'ref', 'moral', 'demande', 'chim', 'courbe', 'graveAn', 'rechute', 'iw', 'err', 'cen', 'vu', 'serie', 'menu', 'nt', 'grippe', 'conge', 'jf', 'jm', 'jeq', 'jbl', 'vie', 'vecu', 'mef', 'eq', 'et', 'ev', 'avi', 'reval']; // sans objet à la retraite
  /* La saison d'un joueur, club par club. p.eq : son club au dernier match joué ; p.et : ses totaux au moment de chaque départ. */
  function passer(p, t) { if (p.eq !== undefined && p.eq !== t && p.s[0]) (p.et ||= []).push([p.eq, sansFin([...p.s])]); p.eq = t; }
  function etapes(p) {
    if (!p.s?.[0]) return [];
    const t = p.eq ?? (p.t >= 0 ? p.t : null); if (t === null) return [];
    let avant = [];
    return [...(p.et || []), [t, p.s]].map(([club, s]) => { const l = p.s.map((_, j) => (s[j] || 0) - (avant[j] || 0)); avant = s; return { t: club, s: l }; });
  }
  const matchsVie = p => Math.max(p.mj || 0, (p.car || []).reduce((t, c) => t + (c.s?.[0] || 0), p.s?.[0] || 0));
  // Moins de 200 matchs et aucun chandail en vue : la retraite n'en garde que le nom
  /* Trois ans plus tard, on allège aussi les carrières moyennes (moins de 600 matchs), sauf celles passées chez moi :
     sans cela, une longue partie ne tient plus dans l'appareil. */
  const lointain = (p, S) => p.rt?.fini !== undefined && S.yr - p.rt.fini >= 3 && matchsVie(p) < 600 && !p.car?.some(c => c.t === S.me) && !S.anciens?.some(a => (a.i ?? a) === p.i);
  const fantome = (p, S) => p.t === -2 && (matchsVie(p) < 200 || lointain(p, S)) && p.rt?.fini !== S.yr && !S.candidats?.includes(p.i) && !S.chandails?.some(x => x.i === p.i);
  const revenant = x => ({ i: x.i, t: -2, n: 0, p: x.p, r: '', age: x.age, h: 'G', a: Array(x.g).fill(5), c: 100, fo: 0, inj: 0, s: x.p === 'G' ? gStat() : sStat(), q: x.p === 'G' ? gStat() : sStat(), f: x.f, l: x.l, pays: x.pays, sais: 0, k: { sal: 0, an: 0, cl: null, ret: [] } });
  /* L'historique de carrière est le plus gros morceau d'une sauvegarde : on l'écrit en rangées, sans les zéros de la fin.
     [année, équipe, longueur, stats, longueur, séries, salaire] ; une ligne inhabituelle garde sa forme d'origine */
  const CAR = ['an', 't', 's', 'q', 'sal'], anneeDe = n => `${n}-${String((n + 1) % 100).padStart(2, '0')}`;
  const sansFin = a => { let n = a.length; while (n && a[n - 1] === 0) n--; return a.slice(0, n); };
  const tasser = c => Array.isArray(c.s) && Array.isArray(c.q) && Object.keys(c).every(k => CAR.includes(k)) && c.an === anneeDe(+c.an.slice(0, 4))
    ? [+c.an.slice(0, 4), c.t, c.s.length, sansFin(c.s), c.q.length, sansFin(c.q), ...(c.sal === undefined ? [] : [c.sal])] : c;
  const plein = (a, n) => a.concat(Array(n - a.length).fill(0));
  const detasser = x => Array.isArray(x) ? { an: anneeDe(x[0]), t: x[1], s: plein(x[3], x[2]), q: plein(x[5], x[4]), ...(x.length > 6 ? { sal: x[6] } : {}) } : x;
  const mien = (p, S) => p.t >= 0 && humain(S, p.t) || p.ferme !== undefined && p.t === -4 && humain(S, p.ferme) || p.droits === S.me || !!p.car?.some(c => c.t === S.me);
  function compacter(S) {
    return { ...S, P: S.P.map(p => {
      if (fantome(p, S)) return { i: p.i, f: p.f, l: p.l, p: p.p, age: p.age, pays: p.pays, g: p.a.length };
      const x = { ...p }; let z = 0;
      if (x.car?.length) { x.cz = x.car.map(tasser); delete x.car; }
      if (p.t === -2) { for (const k of PERDU) delete x[k]; if (!mien(p, S)) delete x.ce; }
      // Chez les autres clubs : les trois dernières blessures et les longues suffisent ; le fil n'a pas à les répéter
      if (!mien(p, S)) {
        if (x.hb?.length > 3) x.hb = x.hb.filter((h, n) => n < 3 || h.j >= 60);
        if (x.fil?.length) { x.fil = x.fil.filter(f => !/^(Blessure|Injury) \(/.test(f[1])); if (!x.fil.length) delete x.fil; }
      }
      for (const k of ['err', 'cen']) if (typeof x[k] === 'number') x[k] = Math.round(x[k] * 100) / 100;
      OMIS.forEach(([k, egal], i) => { if (k in x && egal(x[k])) { delete x[k]; z |= 1 << i; } });
      if (x.k && Array.isArray(x.k.ret) && !x.k.ret.length) { x.k = { ...x.k }; delete x.k.ret; z |= 1 << OMIS.length; }
      if (z) x.z = z; return x;
    }) };
  }
  /* Une partie peut venir de n'importe qui (copie restaurée, ligue à deux). Le jeu n'écrit jamais
     ces caractères dans ses textes : on les retire, pour qu'aucun code caché n'arrive à l'écran. */
  const DOUTEUX = /[<>"`]/g;
  function nettoyer(x) {
    if (typeof x === 'string') return x.replace(DOUTEUX, '');
    if (Array.isArray(x)) return x.map(nettoyer);
    if (!x || typeof x !== 'object') return x;
    const y = {}; for (const k of Object.keys(x)) if (k !== '[object Object]') y[k.replace(DOUTEUX, '')] = nettoyer(x[k]);
    return y;
  }
  // Une partie normale n'a rien à nettoyer : on ne la parcourt que si son texte est suspect
  // Une partie sauvegardée en anglais écrit ses positions LW et RW : chaque version garde les siennes
  const codes = t => t.replace(/([,[:])"AG"(?=[,\]}])/g, '$1"LW"').replace(/([,[:])"AD"(?=[,\]}])/g, '$1"RW"').replace(/,"AN",/g, ',"PP",').replace(/,"IN",/g, ',"SH",').replace(/,"FD",/g, ',"EN",').replace(/,"TP",/g, ',"PS",');
  const ouvrir = brut => { const texte = codes(brut), x = JSON.parse(texte); return etendre(/[<>`]|\\["u]|__proto__/.test(texte) ? nettoyer(x) : x); };
  function etendre(S) {
    // Surnom changé : les parties commencées suivent
    for (const t of S?.teams || []) if (t.city === 'Miami' && t.nick === 'Manatees') t.nick = 'Flamingos'; else if (t.city === 'Tampa Bay' && t.nick === 'Barracudas') t.nick = 'Makos';
    if (S?.P) S.P = S.P.map(p => p.g ? revenant(p) : p);
    for (const p of S?.P || []) if (p.cz) { p.car = p.cz.map(detasser).concat(p.car || []); delete p.cz; }
    for (const p of S?.P || []) if (p.z) { OMIS.forEach(([k, , defaut], i) => { if (p.z & 1 << i) p[k] = defaut(); }); if (p.z & 1 << OMIS.length) p.k.ret = []; delete p.z; }
    // Une ancienne version écrivait la date d'une discussion par-dessus le dossier disciplinaire
    for (const p of S?.P || []) if (p.disc && !(p.disc.s && p.disc.g)) delete p.disc;
    for (const p of S?.P || []) if (p.eq === undefined && p.t >= 0 && p.s?.[0]) p.eq = p.t;
    if (S?.P && !S.freres) lierFreres(S);
    if (S?.P) distinguer(S.P);
    if (S?.P && !S.noms) varier(S);
    return S;
  }
  return { bassin, NIVEAUX_DIFF, difficulte, regler, defensif, MAIN, malPlace, unCote, pos2, postes, dispo, etapes, vivre, nerf, parole, mefiance, urgenceG, recents, revoir, JEUX, jeuDuMatch, choisirJeu, jeuFit, rivalite, planDuMatch, suivreClubs, retourne, elanRetour, brouiller: rivaux, auj, GEL, gel, note, noteMoy, conseilTrio, liens, mentor, ambiance, gardienPrevu, conseilGardien, initiale, anglophone, jourDe, sixiemes, tireurs, AJUSTEMENTS, ajustements, ajustement, ajuster, serieDe, reput, noterDg, matchsVie, attrait, majeur,  HAB, hab, style, fragile, traits, absent, VRAIS, BUREAU, humains, humain, prendre, chez, pris, jumeler, lierFreres, compacter, etendre, nommer, PAYS, BLESSURES, duree, risqueRepos, SK, GK, ST, GS, TAC, USE, TEAMS, DIVISIONS, ASSOCIATIONS, qualifies, enSeries, newPlayer, newLeague, diriger, power, ouvrir, roster, ovr, raw, fit, cat, autoLines, units, gameLines, tacFit, effets, arbitre, voyage, autoTactics, Match, mk, today, myGame, finishDay, table, serG, serOver, winner, replay, teamOvr, pts, sv, gaa, GAP };
})();
if (typeof module !== 'undefined') module.exports = E;
