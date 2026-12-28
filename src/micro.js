/* Le point de presse après les gros moments : l'entraîneur au micro (tu choisis ses mots, ou il y va seul),
   le DG convoqué autour de la date limite, et un joueur qui se vide le cœur. Aucun accès à la page.
   Un seul point de presse attend à la fois (S.micro.att) ; sans réponse, l'entraîneur s'en charge avant le match suivant.
   Le hasard vient de la date et du club : recharger la partie ne change pas la suite. */
const Micro = (() => {
  const Eng = typeof E !== 'undefined' ? E : require('./engine.js');
  const V = () => typeof Vestiaire !== 'undefined' ? Vestiaire : require('./room.js');
  const K = () => typeof Entraineurs !== 'undefined' ? Entraineurs : require('./coachs.js');
  const Vi = () => typeof Vie !== 'undefined' ? Vie : require('./vie.js');
  const Cr = () => typeof Courrier !== 'undefined' ? Courrier : require('./courrier.js');
  const Re = () => typeof Relations !== 'undefined' ? Relations : require('./relations.js');
  const Presse = () => typeof News !== 'undefined' ? News : require('./news.js');
  const borne = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), nom = p => `${p.f} ${p.l}`;
  const ECART = 12;

  /* ---------- La banque ----------
     [situation ou sujet, style du journaliste, question, [ton, réponse][]]
     {j} joueur, {l} son nom de famille, {v} ville adverse, {c} l'autre entraîneur, {s} le pointage, {n} un nombre */
  const QUESTIONS = [
    ['ouv', 'hist', 'Premier match de l’année. Qu’est-ce que vous avez dit aux joueurs ce matin ?', [['sob', 'Joue ton match, pas celui du voisin. Le reste va suivre.'], ['exi', 'Que les postes gagnés au camp se perdent en deux semaines.'], ['gag', 'Qu’on allait gagner ce soir.']]],
    ['ouv', 'chif', 'Les experts ne s’entendent pas sur votre équipe. Où la placez-vous ?', [['fla', 'Plus haut qu’eux. J’ai vu ce groupe travailler.'], ['sob', 'Demandez-moi ça après vingt matchs.'], ['exi', 'Là où notre effort va nous mettre. Pour l’instant, nulle part.']]],
    ['ouv', 'chic', 'L’an passé, c’est l’an passé ? Ou ça traîne encore dans la chambre ?', [['pro', 'La page est tournée. Ces gars-là ont travaillé tout l’été.'], ['exi', 'J’espère que ça traîne. Il faut que ça fasse un peu mal.'], ['hum', 'Quelle année passée ?']], 'passeDur'],
    ['der', 'hist', 'Dernier match du calendrier. Qu’est-ce que vous retenez de l’année ?', [['fla', 'Un groupe qui ne s’est jamais lâché.'], ['exi', 'Trop de points laissés sur la table.'], ['sob', 'On fera le bilan quand ce sera fini.']]],
    ['der', 'chif', 'Allez-vous reposer vos réguliers pour le dernier match ?', [['pro', 'Ceux qui ont mal vont souffler. Ils l’ont mérité.'], ['exi', 'Non. On ne ferme pas la lumière avant la fin.'], ['sob', 'On va décider demain matin.']], 'qualifie'],
    ['der', 'chic', 'Il y a des gars qui jouent leur poste demain, non ?', [['men', 'Oui. Et ils savent qui ils sont.'], ['pro', 'Un match n’efface pas une saison. Personne ne joue sa vie.'], ['hum', 'Même moi, je joue le mien.']]],
    ['ser', 'hist', 'Une série contre {v} qui commence. Vous dormez bien ?', [['hum', 'Comme un bébé. Je me réveille aux deux heures.'], ['sob', 'On est prêts. On a hâte que ça commence.'], ['gag', 'Très bien. On va gagner le premier match.']]],
    ['ser', 'chic', '{v} dit être meilleur que vous. Vous leur répondez quoi ?', [['piq', 'Ça se gagne sur la glace, pas au micro. Ils vont l’apprendre.'], ['sal', 'C’est une excellente équipe. Il va falloir être à notre mieux.'], ['sob', 'Je n’ai rien lu. Je regardais de la vidéo.']], 'eux'],
    ['ser', 'chif', 'Où est-ce que cette série va se jouer ?', [['exi', 'Sur la discipline. Si on se fait punir comme en saison, on est morts.'], ['fla', 'Sur la profondeur. J’ai quatre trios en qui j’ai confiance.'], ['piq', 'Devant leur filet. Leurs défenseurs n’aiment pas se faire frapper.']]],
    ['sep', 'hist', 'Un septième match. C’est pour ça qu’on fait ce métier ?', [['fla', 'J’irais à la guerre avec ce groupe-là.'], ['sob', 'C’est un match de soixante minutes, comme les autres.'], ['gag', 'Oui. Et on va le gagner.']]],
    ['sep', 'chic', 'Si vous perdez demain, est-ce que c’est un échec ?', [['exi', 'Oui. On n’est pas venus ici pour bien paraître.'], ['pro', 'Non. Personne ne va rougir de ce que ces gars-là ont donné.'], ['bla', 'Si on perd, venez me voir, moi. Pas eux.']]],
    ['sep', 'chif', 'Six matchs plus tard, il reste quoi à inventer contre {v} ?', [['sal', 'Rien. {c} a répondu à tout ce qu’on a essayé.'], ['piq', 'Eux, plus rien. Nous, il nous en reste.'], ['sob', 'On va faire mieux ce qu’on fait déjà.']]],
    ['bor', 'hist', 'Une défaite et c’est fini. Comment on parle à un groupe dans cette position ?', [['pro', 'On parle moins. Ils savent, et ils sont prêts.'], ['exi', 'On leur demande s’ils veulent vraiment aller jouer au golf.'], ['gag', 'On leur dit qu’il y aura un autre match. Il va y en avoir un.']]],
    ['bor', 'chic', 'Allez-vous changer quelque chose, ou couler avec les mêmes ?', [['men', 'Il va y avoir du changement. Des gros noms aussi.'], ['fla', 'Avec les mêmes. Ils nous ont menés ici.'], ['hum', 'Je préfère nager.']]],
    ['bor', 'chif', 'Qu’est-ce que {v} fait mieux que vous depuis le début ?', [['sal', 'À peu près tout. Il faut leur donner le crédit.'], ['exi', 'Ils ont plus faim. C’est dur à dire, mais c’est ça.'], ['bla', 'J’ai été trop lent à m’ajuster. Ça commence par moi.']], 'domine'],
    ['cha', 'hist', 'Une victoire et vous passez. Ça commence à sentir la prochaine ronde ?', [['sob', 'La quatrième est la plus dure. On n’a rien gagné.'], ['gag', 'On finit ça au prochain match.'], ['fla', 'Le groupe est prêt. Je l’ai rarement vu aussi calme.']]],
    ['cha', 'chic', '{v} a l’air fini. Vous êtes d’accord ?', [['piq', 'Je vois des gars qui regardent l’horloge, oui.'], ['sal', 'Pas du tout. Une équipe blessée, c’est la plus dangereuse.'], ['exi', 'Occupez-vous de nous. On a mal fini le dernier match.']], 'balai'],
    ['cha', 'chif', 'Est-ce que vous abordez ce match-là différemment des trois autres ?', [['sob', 'Non. On refait ce qui marche, en mieux.'], ['exi', 'On va mettre le pied sur l’accélérateur dès le début.'], ['hum', 'Je vais essayer de moins parler. Souhaitez-moi bonne chance.']], 'trois'],
    ['gag', 'hist', 'Vous venez de sortir {v}. À qui pensez-vous en premier ?', [['fla', 'Aux gars qui ont joué blessés sans en parler à personne.'], ['sal', 'À {c}. On s’est serré la main longtemps.'], ['sob', 'Au prochain adversaire. Ça va vite.']]],
    ['gag', 'chic', 'Plusieurs vous voyaient perdre. Vous avez gardé la liste ?', [['hum', 'Elle est sur mon frigo.'], ['piq', 'Oui. Et {v} était en haut.'], ['sob', 'Je n’ai pas le temps de lire.']], 'surprise'],
    ['gag', 'chif', 'Est-ce que c’est assez bon pour battre le prochain adversaire ?', [['exi', 'Non. Il va falloir en donner plus, et ils le savent.'], ['fla', 'Ce groupe trouve toujours une manière.'], ['sob', 'On va d’abord dormir un peu.']]],
    ['cpe', 'hist', 'Vous êtes champions. Vous réalisez ?', [['fla', 'C’est eux, la Coupe. Pas moi. Allez leur parler.'], ['hum', 'Demain, peut-être. Ce soir, je cherche mes souliers.'], ['sob', 'Pas encore. Je pense à ceux qui y ont cru en premier.']]],
    ['cpe', 'chic', 'Tout le monde voudra vous battre l’an prochain. Déjà inquiet ?', [['piq', 'Qu’ils viennent. Ils savent où on habite.'], ['exi', 'Ceux qui vont trop fêter vont m’entendre en septembre.'], ['hum', 'Donnez-moi une journée. Une.']]],
    ['cpe', 'chif', 'À quel moment avez-vous su que c’était possible ?', [['fla', 'Dans une défaite. Personne n’a cherché d’excuse.'], ['sal', 'Quand {v} nous a poussés au bout. Quelle équipe.'], ['sob', 'Quand la sirène a sonné. Pas avant.']]],
    ['deh', 'hist', 'C’est fini pour cette année. Qu’est-ce que vous dites aux partisans ?', [['bla', 'Que je m’excuse. Ils méritaient mieux.'], ['pro', 'Que ces gars-là ont tout donné, même quand ça ne paraissait pas.'], ['gros', 'Qu’on va revenir plus forts. Notez-le.']]],
    ['deh', 'chic', 'Est-ce que ce groupe a fait son temps ?', [['men', 'Il va falloir se poser des questions. De vraies questions.'], ['fla', 'Pas du tout. Il lui manque de l’expérience, pas du talent.'], ['sob', 'Je ne prends pas de décision le lendemain d’une défaite.']]],
    ['deh', 'chif', 'Qu’est-ce qui a manqué, concrètement ?', [['exi', 'De la constance. Un soir sur trois, on n’était pas là.'], ['bla', 'Un meilleur plan. C’est mon travail.'], ['sob', 'Rien du tout. D’autres clubs ont été meilleurs que nous, point.']]],
    ['gv', 'hist', 'Un {s} contre {v}. C’était votre meilleur match ?', [['fla', 'Pas loin. Tout le monde a mis la main à la pâte.'], ['exi', 'Non. On a relâché en troisième et je n’ai pas aimé ça.'], ['sal', 'Ils ont eu un mauvais soir. Ils vont rebondir.']]],
    ['gv', 'chic', 'À {s}, aviez-vous besoin de continuer à attaquer ?', [['piq', 'Ce n’est pas à moi de les arrêter.'], ['sal', 'J’ai fait jouer le quatrième trio. J’ai du respect pour {c}.'], ['sob', 'On joue soixante minutes, peu importe le pointage.']]],
    ['gv', 'chif', 'Est-ce que ce {s} vous montre le vrai visage de votre équipe ?', [['gag', 'Oui. Et vous allez le revoir au prochain match.'], ['sob', 'Un match, c’est un match.'], ['exi', 'J’aimerais le voir contre un club qui se défend.']]],
    ['gv', 'hist', 'On entendait la musique jusqu’ici. C’est la fête dans la chambre ?', [['pro', 'Laissez-les en profiter. La saison est longue.'], ['exi', 'Elle va arrêter à minuit.'], ['hum', 'Oui, et ils ont mauvais goût.']]],
    ['gd', 'chic', '{s}. C’est embarrassant, non ?', [['exi', 'Oui. Et ceux qui ne sont pas gênés ont un problème.'], ['bla', 'Le plan de match était mauvais. C’est le mien.'], ['pro', 'C’est un match sur la saison. On ne va pas brûler l’aréna.']]],
    ['gd', 'hist', 'Qu’est-ce qui se dit dans une chambre après un {s} ?', [['pro', 'Rien. Ils étaient assis, la tête basse. Ça leur tient à cœur.'], ['exi', 'J’ai parlé. Ils ont écouté. Je ne le répéterai pas ici.'], ['hum', 'Surtout : où est la sortie ?']]],
    ['gd', 'chif', 'À quel moment le match vous a-t-il échappé ?', [['sob', 'Après leur deuxième but. On a arrêté de jouer simple.'], ['exi', 'À l’hymne national.'], ['sal', 'Ils ont été plus rapides partout. Bravo à {v}.']]],
    ['gd', 'chic', 'Est-ce qu’il y a des joueurs qui vont payer pour ce {s} ?', [['men', 'Regardez l’alignement du prochain match.'], ['pro', 'On a perdu ensemble. On va réagir ensemble.'], ['gag', 'Oui, {v} aussi, la prochaine fois. Et on gagne le prochain match.']]],
    ['rob', 'chic', 'Ça a brassé contre {v}. Vous allez vous en souvenir ?', [['piq', 'Nous, on n’oublie rien. Le calendrier non plus.'], ['sal', 'C’est du hockey. J’ai parlé à {c}, c’est réglé.'], ['exi', 'On s’est fait sortir de notre match. C’est ça que je retiens.']]],
    ['rob', 'hist', 'Vos joueurs se sont défendus les uns les autres. Ça vous touche ?', [['fla', 'Beaucoup. On ne peut pas enseigner ça.'], ['sob', 'C’est normal. C’est une équipe.'], ['exi', 'Oui, mais pas à cinq contre trois.']]],
    ['rob', 'chif', 'Toutes ces minutes de punition, c’est trop ?', [['exi', 'Beaucoup trop. Il y en a la moitié qui sont niaiseuses.'], ['arb', 'Il y en a que je cherche encore sur la vidéo.'], ['pro', 'Je préfère ça à une équipe qui se laisse faire.']]],
    ['rob', 'chic', 'Est-ce que les arbitres ont perdu le contrôle ?', [['arb', 'Ils ne l’ont jamais eu.'], ['hum', 'Mon portefeuille me dit de ne pas répondre.'], ['sob', 'C’est un métier difficile. Ils ont fait de leur mieux.']]],
    ['sv', 'hist', '{n} victoires de suite. Quel est le secret ?', [['fla', 'Personne ne regarde qui a le crédit.'], ['hum', 'Je n’ai pas changé de cravate. Ne le dites pas à ma famille.'], ['exi', 'On gagne malgré certaines mauvaises habitudes.']]],
    ['sv', 'chic', 'Vous allez bien finir par en perdre une. Vous y pensez ?', [['gag', 'Pas au prochain match, en tout cas.'], ['sob', 'On pense à la première présence. C’est tout.'], ['pro', 'Le jour où ça va arriver, je vais être fier d’eux quand même.']]],
    ['sv', 'chif', 'Est-ce que cette séquence dit que vous êtes parmi les meilleurs ?', [['fla', 'Oui. Je n’ai pas peur de le dire.'], ['sob', 'Elle dit qu’on est en santé et qu’on travaille.'], ['exi', 'Les meilleurs font ça en avril. On est loin d’avril.']], 'avantAvril'],
    ['sd', 'chic', '{n} défaites de suite. Est-ce que les joueurs vous écoutent encore ?', [['bla', 'Si le message ne passe pas, c’est que je le livre mal.'], ['exi', 'Certains, oui. Les autres vont regarder le match d’en haut.'], ['pro', 'Venez à un entraînement. Vous n’en douterez plus.']]],
    ['sd', 'hist', '{n} défaites. Comment fait-on pour rentrer à l’aréna avec le sourire ?', [['hum', 'On passe par la porte d’en arrière.'], ['pro', 'On se rappelle que ces gars-là ont déjà gagné ensemble.'], ['exi', 'On ne sourit pas. On travaille.']]],
    ['sd', 'chif', 'Quand est-ce que ça s’arrête ?', [['gag', 'Au prochain match. Vous pouvez l’écrire.'], ['sob', 'Quand on va marquer le premier but. On court toujours après.'], ['men', 'Quand j’aurai trouvé vingt gars qui veulent que ça arrête.']]],
    ['avl', 'chic', 'La date limite arrive. Dites-nous : vous achetez ou vous vendez ?', [['fla', 'J’achète. Ce groupe mérite de l’aide.'], ['men', 'J’écoute sur tout le monde. Tout le monde.'], ['sob', 'Le téléphone sonne. Je réponds. C’est tout.']]],
    ['avl', 'hist', 'Des joueurs regardent leur téléphone toute la journée. Vous leur dites quoi ?', [['pro', 'Que s’il se passe quelque chose, ils vont l’apprendre de moi. Pas de vous.'], ['exi', 'Qu’il n’y a qu’une manière de rester : bien jouer.'], ['hum', 'De le mettre en mode avion.']]],
    ['avl', 'chif', 'Avez-vous la place sous le plafond pour faire un gros coup ?', [['sob', 'Assez pour être dans la conversation.'], ['men', 'Pour en faire entrer un, il faudrait en sortir un.'], ['piq', 'Plus que {v}, et ça les dérange.']]],
    ['apl', 'hist', 'La date limite est passée. Vous êtes satisfait de votre travail ?', [['fla', 'C’est le groupe que je veux. On va à la guerre avec.'], ['sob', 'On saura ça au printemps.'], ['bla', 'J’aurais voulu faire plus. Je n’ai pas trouvé le bon prix.']]],
    ['apl', 'chic', 'Les partisans s’attendaient à autre chose. Vous les avez déçus ?', [['bla', 'S’ils sont déçus, c’est moi le responsable. Pas l’équipe.'], ['exi', 'Aux joueurs de leur répondre, maintenant.'], ['hum', 'Ma mère aussi avait des suggestions.']], 'pasTete'],
    ['apl', 'chif', 'Avec cette équipe-là, l’objectif, c’est quoi ?', [['gros', 'Aller loin. Je le dis tout haut.'], ['sob', 'Bien finir la saison. Une étape à la fois.'], ['exi', 'Plus que ce qu’on a montré jusqu’ici.']]],
    ['froid', 'chif', '{j} n’a pas un point à ses {n} derniers matchs. Vous êtes inquiet ?', [['pro', 'Non. Il fait plein de choses que vous ne comptez pas.'], ['exi', 'Il est payé pour marquer. Il le sait mieux que moi.'], ['hum', 'Ça va rentrer. Il a déjà essayé le bâton de tout le monde.']]],
    ['froid', 'chic', 'Où est passé {j} ? On ne le voit plus.', [['men', 'Il pourrait se retrouver plus loin sur le banc.'], ['bla', 'C’est moi qui l’utilise mal. Je vais lui trouver de meilleurs ailiers.'], ['sob', 'Il traverse un creux. Ça arrive aux meilleurs.']]],
    ['froid', 'hist', 'On a vu {l} rester tard après l’entraînement. Il se met trop de pression ?', [['pro', 'C’est ce que j’aime de lui. Ça va débloquer.'], ['exi', 'Il devrait en mettre autant pendant les matchs.'], ['sob', 'On lui a dit de rentrer souper.']]],
    ['chaud', 'hist', '{j} est en feu. Qu’est-ce que ça fait de le voir jouer ?', [['fla', 'C’est spécial. J’ai la meilleure place dans l’aréna.'], ['sob', 'Il joue simple. C’est là qu’il est à son meilleur.'], ['exi', 'Il peut encore faire mieux sans la rondelle.']]],
    ['chaud', 'chif', 'Est-ce que {j} peut tenir ce rythme-là ?', [['fla', 'Pourquoi pas ? Il travaille plus que n’importe qui.'], ['sob', 'Personne ne tient ça toute l’année. Il va aider autrement.'], ['hum', 'Je ne touche à rien. Même pas à lui.']]],
    ['chaud', 'chic', 'Sans {l}, est-ce que vous gagnez ce match-là ?', [['fla', 'Non. Il faut le dire quand un gars nous porte.'], ['sob', 'On gagne à vingt. Il serait le premier à le dire.'], ['exi', 'Il faudrait que d’autres se réveillent, oui.']], 'porte'],
    ['garb', 'chic', '{j} a connu un match difficile. Va-t-il garder le filet la prochaine fois ?', [['gar', 'Oui. C’est mon gardien, il part le prochain match.'], ['men', 'On va en parler demain. Rien n’est garanti.'], ['pro', 'On l’a laissé tout seul. Regardez les chances qu’on a données.']]],
    ['garb', 'chif', 'Est-ce que {j} aurait dû arrêter un ou deux de ces tirs ?', [['exi', 'Oui. Il va vous le dire lui-même.'], ['pro', 'Quelques-uns ont dévié sur nos propres joueurs.'], ['sob', 'Je n’ai pas revu les buts. On en reparlera.']]],
    ['garb', 'hist', 'Un gardien se sent seul dans un soir comme ça. Avez-vous parlé à {l} ?', [['pro', 'Je lui ai mis la main sur l’épaule. Il a compris.'], ['gar', 'Oui. Je lui ai dit qu’il jouait le prochain match.'], ['hum', 'On ne parle pas à un gardien après un match. C’est écrit dans le contrat.']]],
    ['garv', 'hist', '{j} a fermé la porte. Quel était l’arrêt du match ?', [['fla', 'Tous. Il nous a volé deux points.'], ['sob', 'Le premier. Il a calmé tout le monde.'], ['exi', 'Aucun gardien ne devrait avoir à en faire autant.']]],
    ['garv', 'chif', 'Est-ce que {j} est maintenant votre numéro un, sans discussion ?', [['gar', 'Oui. Et il est devant le filet au prochain match.'], ['sob', 'On a deux gardiens. On aura besoin des deux.'], ['hum', 'Demandez à l’autre, je suis curieux aussi.']], 'deuxG'],
    ['puni', 'chic', '{j} a passé la soirée au banc des punitions. Vous l’avez encore à travers la gorge ?', [['exi', 'Oui. Il nous a coûté des minutes et des jambes.'], ['pro', 'Il défendait un coéquipier. Je prends ça tous les soirs.'], ['arb', 'On devrait demander à l’arbitre ce qu’il a vu.']]],
    ['puni', 'chif', 'Est-ce que {j} aide encore l’équipe avec autant de punitions ?', [['men', 'Pas comme ça. S’il continue, il va s’asseoir.'], ['fla', 'Oui. Les autres jouent plus grands quand il est là.'], ['sob', 'On lui demande de jouer sur la ligne, pas de la dépasser.']]],
    ['rec', 'hist', '{j} apprend le métier devant tout le monde. Comment il s’en sort ?', [['fla', 'Mieux que moi à son âge. Il n’a peur de rien.'], ['exi', 'Il a du talent. Il lui manque des habitudes de pro.'], ['pro', 'Il va faire des erreurs. On va le laisser les faire.']]],
    ['rec', 'chic', 'Est-ce que {j} serait mieux au club-école ?', [['men', 'On y pense. Il n’y a pas de cadeau ici.'], ['fla', 'Non. Il a mérité sa place.'], ['sob', 'On regarde ça semaine après semaine.']], 'jeunePeine'],
    ['bles', 'hist', 'Vous jouez sans {j}. Est-ce que l’équipe pense à lui ?', [['fla', 'Tous les jours. On ne remplace pas un gars comme ça.'], ['pro', 'Oui, et il n’y a aucune presse. Sa santé passe avant.'], ['sob', 'Son chandail est accroché. Ça dit tout.']]],
    ['bles', 'chif', 'Est-ce que l’absence de {j} explique vos résultats ?', [['exi', 'Non. Toutes les équipes ont des blessés.'], ['fla', 'En partie. C’est un gros morceau.'], ['sob', 'Je ne me cache pas derrière ça.']], 'blesMal'],
    ['cap', 'hist', 'Qu’est-ce que {j} apporte comme capitaine quand ça compte ?', [['fla', 'Il parle peu. Quand il parle, on entend voler une mouche.'], ['sob', 'Il fait la même chose tous les jours. C’est rassurant.'], ['exi', 'J’attends qu’il prenne encore plus de place.']]],
    ['cap', 'chic', 'Est-ce que {j} est assez dur avec ses coéquipiers ?', [['pro', 'Vous ne voyez pas ce qui se passe quand la porte est fermée.'], ['exi', 'Il pourrait lever le ton. Je lui ai dit.'], ['hum', 'Demandez-lui. Je vais regarder de loin.']]],
    ['banc', 'chic', '{j} regarde les matchs d’en haut. Il vous a fait quelque chose ?', [['exi', 'Il connaît la raison. Ça commence à l’entraînement.'], ['pro', 'Rien du tout. C’est le meilleur coéquipier de la gang en ce moment.'], ['bla', 'C’est injuste pour lui. C’est ma décision, et elle est difficile.']]],
    ['banc', 'hist', 'Comment garde-t-on un gars comme {j} motivé quand il ne joue pas ?', [['fla', 'Il se motive tout seul. C’est un vrai pro.'], ['sob', 'On lui parle tous les jours. Son tour va venir.'], ['exi', 'S’il a besoin de moi pour ça, c’est un problème.']]],
    ['ctr', 'chif', 'Le contrat de {j} se termine. Allez-vous le garder ?', [['fla', 'Je veux qu’il finisse sa carrière ici.'], ['men', 'Au bon prix. Sinon, on lui souhaitera bonne chance.'], ['sob', 'On parle avec son agent. Pas avec vous.']]],
    ['ctr', 'chic', 'Est-ce que {j} pourrait partir pour rien cet été ?', [['men', 'Je ne laisserai pas ça arriver. D’une manière ou d’une autre.'], ['pro', 'Il a mérité de décider. Je lui fais confiance.'], ['hum', 'Tout le monde peut partir. Même vous.']], 'ufa'],
    ['mec', 'chic', 'On dit que {j} veut partir. C’est vrai ?', [['exi', 'Celui qui ne veut pas être ici n’a qu’à me le dire en face.'], ['pro', 'C’est un des nôtres, et je le veux ici.'], ['sob', 'Ça reste entre lui et nous.']]],
    ['mec', 'hist', '{j} semble malheureux ces temps-ci. Vous vous êtes parlé ?', [['bla', 'Oui. Et il avait raison sur une couple d’affaires.'], ['fla', 'Il reste un joueur important. Je lui ai dit.'], ['men', 'Ma porte est ouverte. La porte de sortie aussi.']]],
    ['tout', 'chif', 'Votre avantage numérique, vous en pensez quoi ?', [['exi', 'On passe trop, on ne tire pas assez. C’est simple.'], ['pro', 'Les chances sont là. Ça va rentrer.'], ['hum', 'J’en rêve la nuit. Ce ne sont pas de beaux rêves.']], 'anFaible'],
    ['tout', 'chic', 'Une question sur l’arbitrage : ça vous convient ?', [['arb', 'Si je réponds, je paie. Mais vous avez vu la même chose que moi.'], ['sob', 'On contrôle ce qu’on contrôle.'], ['exi', 'Restons loin du banc des punitions et on n’en parlera plus.']]],
    ['tout', 'hist', 'Une école primaire vous a écrit ce matin. Vous avez lu leurs lettres ?', [['fla', 'Toutes. Elles sont collées dans la chambre.'], ['hum', 'Oui. Leurs combinaisons de trios sont meilleures que les vôtres.'], ['sob', 'Pas encore. Ce soir, promis.']]],
    ['tout', 'chic', '{c} a dit que votre équipe joue sur les talons. Votre réaction ?', [['piq', '{c} devrait regarder son propre banc.'], ['sal', 'C’est quelqu’un que je respecte. On va écouter.'], ['hum', 'J’étais en train de chercher mes talons, justement.']], 'creux'],
    ['tout', 'chif', 'Vos deux dernières lignes jouent peu. Est-ce voulu ?', [['bla', 'Non. Je dois mieux répartir la glace.'], ['exi', 'La glace, ça se gagne.'], ['fla', 'Ils font le travail que personne ne voit. Ils en auront plus.']], 'courtBanc'],
    ['tout', 'hist', 'Le voyage a été long. Les gars sont fatigués ?', [['pro', 'Oui. On va annuler l’entraînement de demain matin.'], ['exi', 'Tout le monde voyage. Ce n’est pas une excuse.'], ['hum', 'Moi, oui. Eux, ils ont vingt-quatre ans.']], 'route'],
    ['tout', 'chic', 'Est-ce que tout le monde tire dans la même direction, dans cette chambre ?', [['fla', 'Oui. C’est la force de ce groupe.'], ['men', 'Presque. On travaille sur le presque.'], ['sob', 'Une chambre, c’est vingt-trois caractères. C’est normal que ça brasse.']], 'tendu'],
    ['tout', 'hist', 'Vous avez eu un mot avec {c} après le match. On peut savoir ?', [['sal', 'On s’est félicités. On fait le même métier de fou.'], ['piq', 'Je lui ai demandé si ça allait. Vraiment.'], ['sob', 'Ça reste entre nous deux.']], 'apres'],
    ['tout', 'chif', 'Qu’est-ce que les statistiques avancées ne nous disent pas sur votre équipe ?', [['fla', 'Combien de tirs ils bloquent avec le sourire.'], ['exi', 'Qu’on perd trop de batailles le long des bandes.'], ['hum', 'Qui a mangé tous les biscuits dans l’avion.']]],
    // Ajoutées à la fin : les parties sauvegardées retiennent les questions par leur numéro
    ['bles', 'chif', 'Vous gagnez même sans {j}. Comment vous faites ?', [['fla', 'Tout le monde en fait un peu plus. Je suis fier d’eux.'], ['sob', 'On joue à vingt, avec ou sans lui.'], ['exi', 'On gagne, mais la marge est mince. Ils doivent le savoir.']], 'blesBien'],
    ['tout', 'chif', 'Votre avantage numérique fonctionne bien. C’est quoi, la recette ?', [['fla', 'Cinq gars qui veulent la rondelle.'], ['sob', 'On tire et on va au filet.'], ['hum', 'Bien essayé. Elle reste dans mon cahier.']], 'anBon'],
    ['apl', 'chic', 'Vous êtes parmi les meilleurs. Avez-vous hésité avant de toucher à cette équipe ?', [['fla', 'Oui. Ce groupe m’a déjà tout montré.'], ['sob', 'On regarde toujours. On ne bouge pas toujours.'], ['exi', 'Non. Être parmi les meilleurs en saison, ça ne donne rien.']], 'tete'],
    ['ser', 'chic', 'Vous êtes favoris contre {v}. Est-ce que ça change quelque chose ?', [['sob', 'Non. Ça ne marque pas de buts, un favori.'], ['sal', 'Regardez leur alignement. Personne n’est favori ici.'], ['gag', 'Oui. On doit gagner, et on va gagner le premier match.']], 'nous']
  ];
  /* Une question se pose seulement si les faits lui donnent raison (le cinquième élément nomme la condition).
     x : t l'autre club, b le match joué, gagne, i le joueur visé */
  const rangDe = (S, t) => Eng.table(S).findIndex(z => z.t === t) + 1;
  const points = S => { const r = Eng.recents(S, S.me); return S.ph === 'season' && r.n >= 10 ? r.pts : null; };
  const avantage = S => { const r = Eng.recents(S, S.me); return r.an >= 20 ? r.anb / r.an : null; };
  const manques = (S, i) => { let n = 0; for (const b of miens(S).reverse()) { if (!b.nt || b.nt[b.h === S.me ? 0 : 1]?.some(z => z[0] === i)) break; n++; } return n; };
  const serie = S => { const s = S.ph === 'playoffs' ? Eng.serieDe(S, S.me) : null; if (!s) return null; const k = s.a === S.me ? 0 : 1; return { moi: s.w[k], eux: s.w[1 - k] }; };
  const FAITS = {
    blesMal: (S, x) => manques(S, x.i) >= 3 && points(S) !== null && points(S) <= 9 && rangDe(S, S.me) > 8,
    blesBien: (S, x) => manques(S, x.i) >= 5 && points(S) >= 12,
    passeDur: S => { const h = S.hist?.[0]; return !!h && h.yr === S.yr - 1 && h.ct !== S.me && h.my > 8; },
    qualifie: S => Eng.enSeries(S, S.me),
    eux: (S, x) => x.t != null && rangDe(S, x.t) < rangDe(S, S.me), nous: (S, x) => x.t != null && rangDe(S, x.t) > rangDe(S, S.me) + 3,
    surprise: (S, x) => x.t != null && rangDe(S, x.t) < rangDe(S, S.me),
    domine: S => { const s = serie(S); return !!s && s.eux - s.moi >= 2; }, balai: S => { const s = serie(S); return !!s && s.moi - s.eux >= 2; }, trois: S => { const s = serie(S); return !!s && s.moi + s.eux === 3; },
    avantAvril: S => S.r < S.sched.length * .75,
    tete: S => rangDe(S, S.me) <= 8, pasTete: S => rangDe(S, S.me) > 8,
    jeunePeine: (S, x) => { const p = S.P[x.i]; return p.p !== 'G' && Eng.ovr(p) < 80 && p.s[0] >= 8 && (p.s[1] + p.s[2]) / p.s[0] < .3; },
    ufa: (S, x) => (typeof Contrats !== 'undefined' ? Contrats : require('./contracts.js')).autonome(S.P[x.i]),
    anFaible: S => avantage(S) !== null && avantage(S) < .17, anBon: S => avantage(S) >= .24,
    creux: S => points(S) !== null && points(S) <= 10,
    // Six attaquants sous onze minutes par match : les deux derniers trios jouent peu
    courtBanc: S => S.r >= 10 && club(S).filter(p => p.p !== 'G' && p.p !== 'D' && p.s[0] >= 8 && p.s[14] / p.s[0] < 660).length >= 6,
    route: S => { const [a, b] = miens(S).slice(-2); return !!b && S.ph === 'season' && b.h !== S.me && Eng.voyage({ ...S, lieu: { ...S.lieu, [S.me]: a.h } }, S.me, b.h).km >= 1500; },
    tendu: S => { const l = club(S); return l.reduce((n, p) => n + V().moral(p), 0) / l.length < 62 || l.some(p => p.demande); },
    apres: (S, x) => !!x.b, porte: (S, x) => !!x.b && x.gagne === true && (x.b.go || []).filter(g => g[0] === (x.b.h === S.me ? 0 : 1) && g[3] === x.i).length >= 2,
    deuxG: (S, x) => { const p = S.P[x.i]; return club(S).some(q => q !== p && q.p === 'G' && q.s[0] >= p.s[0] * .6 && q.s[0] >= 3); },
  };
  const juste = (S, n, x = {}) => { const c = QUESTIONS[n][4]; return !c || !!FAITS[c](S, x); };
  // Ce que vaut un ton : m vestiaire, c propriétaire, f partisans, l le joueur visé, r l'autre club
  const TONS = {
    pro: { m: 1, c: -1, l: 5 }, exi: { m: -1, c: 2, f: 1 }, fla: { m: 2, f: 1, c: -1, l: 6 }, sob: { c: 1 }, piq: { m: 2, f: 2, c: -1, r: -1 }, sal: { c: 1, f: -1, r: 1 },
    gag: { m: 2, f: 2 }, gros: { m: 1, f: 3, c: 1 }, gar: { l: 6, f: 1 }, arb: { m: 2, f: 2, c: -3 }, hum: { m: 1, f: 1, c: -1 }, bla: { m: 2, c: -2, l: 5 }, men: { m: -2, c: 2, f: 1 }, rien: { f: -1 },
  };
  // Une critique ne tombe pas pareil sur chacun
  const PIQUE = { competiteur: 4, sensible: -8, jeune: -4, veteran: -2, egal: -3 }, MENACE = { competiteur: 1, sensible: -10, jeune: -7, veteran: -6, egal: -6 };
  const STYLES = { hist: 'Aime les belles histoires', chic: 'Cherche la chicane', chif: 'Ne parle que de chiffres' }, QUI = ['hist', 'chic', 'chif', 'chif', 'hist', 'chic'];

  /* ---------- Outils ---------- */
  function etat(S) {
    if (!S.bancs) K().assurer(S);
    const m = S.micro ||= { rel: {}, vus: [], tons: [], gages: [] };
    if (m.an !== S.yr) { m.an = S.yr; m.fait = {}; m.gages = []; delete m.dern; delete m.att; delete m.res; }
    return m;
  }
  function hasard(S) {
    const v = etat(S); v.tir = (v.tir || 0) + 1;
    let t = (S.yr * 6151 + S.d * 98317 + S.me * 1572869 + v.tir * 12582917 + (S.P[0]?.n || 0) * 53 + (S.ts || 0) % 1e6) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const parmi = (S, l) => l[Math.floor(hasard(S) * l.length)], dire = (S, cle, l) => Vi().dire(S, `mic_${cle}`, l);
  const club = S => Eng.roster(S, S.me), bouge = (p, d) => { p.moral = borne(V().moral(p) + d); };
  const miens = S => S.res.slice(0, S.r).map(r => r?.find(b => b.h === S.me || b.a === S.me)).filter(Boolean);
  const pris = b => [...(b.go || [])].flatMap(g => [g[3], g[4], g[5]]);
  const maSerie = S => (S.po || []).flat().filter(s => s.a === S.me || s.b === S.me).at(-1);
  const prochain = S => S.ph === 'season' || S.ph === 'playoffs' ? Eng.today(S).find(g => g.h === S.me || g.a === S.me) : null;
  const limite = S => Math.round(S.sched.length * .81);
  const remplir = (S, t, x) => {
    const p = x.i != null ? S.P[x.i] : null, v = { j: p && nom(p), l: p?.l, v: x.t != null ? S.teams[x.t].city : '', c: x.t != null ? K().coach(S, x.t).nom : '', s: x.s, n: x.nb };
    return t.replace(/\b(de|que) \{([jlvc])\}/gi, (_, m, k) => /^[aeiouyhàâéèêëîïôöùûüáíóúøå]/i.test(v[k] || '') ? `${m.slice(0, -1)}’${v[k]}` : `${m} ${v[k]}`).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
  };

  /* ---------- De qui on parle ---------- */
  function sujets(S, b) {
    const l = club(S), out = {}, ro = V().roles(S), k = b ? (b.h === S.me ? 0 : 1) : 0, j = miens(S), sain = l.filter(p => !p.inj);
    if (S.ph === 'season') for (const p of sain.filter(p => p.p !== 'G' && p.p !== 'D' && ro.habilles.has(p.i)).sort((x, y) => Eng.ovr(y) - Eng.ovr(x)).slice(0, 6)) {
      let n = 0; for (const x of [...j].reverse()) { if (!x.nt?.[x.h === S.me ? 0 : 1]?.some(z => z[0] === p.i) || pris(x).includes(p.i)) break; n++; }
      if (n >= 5) { out.froid = { i: p.i, nb: n }; break; }
    }
    const chaud = sain.filter(p => p.p !== 'G').map(p => [p, (b?.go || []).filter(g => g[0] === k && g[3] === p.i).length]).filter(([p, n]) => n >= 2 || p.serie >= 5).sort((x, y) => y[1] - x[1] || (y[0].serie || 0) - (x[0].serie || 0))[0];
    if (chaud) out.chaud = { i: chaud[0].i };
    if (b) {
      const g = b.g?.[k], ga = b.s[1 - k];
      if (S.P[g]?.t === S.me) { if (ga >= 5) out.garb = { i: g }; else if (ga <= 1 && b.s[k] > ga) out.garv = { i: g }; }
      const pun = {}; for (const x of b.pn || []) if (x[0] === k && S.P[x[3]]?.t === S.me) pun[x[3]] = (pun[x[3]] || 0) + (x[5] || 2);
      const pire = Object.entries(pun).sort((x, y) => y[1] - x[1])[0]; if (pire?.[1] >= 7) out.puni = { i: +pire[0] };
    }
    const un = (cle, p) => { if (p) out[cle] = { i: p.i }; }, tri = f => l.filter(f).sort((x, y) => Eng.ovr(y) - Eng.ovr(x))[0];
    un('rec', tri(p => p.age <= 22 && Eng.matchsVie(p) <= 82 && !p.inj && ro.habilles.has(p.i))); un('bles', tri(p => p.inj >= 10 && Eng.ovr(p) >= 75)); un('cap', sain.find(p => p.i === S.capitaine));
    un('banc', S.ph === 'season' && S.r >= 5 ? tri(p => !ro.habilles.has(p.i) && p.p !== 'G' && Eng.dispo(S, p) && Eng.ovr(p) >= 70) : null);
    un('mec', tri(p => p.demande)); un('ctr', S.r >= 30 ? tri(p => p.k?.an === 1 && !p.k.prol && Eng.ovr(p) >= 76) : null);
    return out;
  }
  // Une question ne revient pas tant que les autres du même genre n'ont pas passé
  function tirer(S, cle, sauf = [], x = {}) {
    const vus = etat(S).vus, l = QUESTIONS.map((q, n) => n).filter(n => QUESTIONS[n][0] === cle && !sauf.includes(n) && juste(S, n, x)); if (!l.length) return null;
    const min = Math.min(...l.map(n => vus.lastIndexOf(n))), n = parmi(S, l.filter(n => vus.lastIndexOf(n) === min));
    vus.push(n); if (vus.length > QUESTIONS.length * 2) vus.shift();
    return n;
  }
  const journaliste = (S, style) => { const l = QUI.map((s, i) => i).filter(i => QUI[i] === style); return parmi(S, l); };

  /* ---------- Quand on sort les micros ---------- */
  const TITRES = {
    ouv: 'Premier match de l’année', der: 'Avant le dernier match', ser: 'Avant la série', sep: 'Avant le septième match', bor: 'Dos au mur', cha: 'À une victoire de la prochaine ronde', gag: 'La série est gagnée', cpe: 'Champions', deh: 'La saison est finie',
    gv: 'Une grosse victoire', gd: 'Une grosse défaite', rob: 'Un match robuste', sv: 'L’équipe roule', sd: 'Rien ne va plus', avl: 'La date limite approche', apl: 'La date limite est passée',
  };
  function ouvrir(S, sit, x = {}) {
    const m = etat(S), dg = sit === 'avl' || sit === 'apl', su = sujets(S, x.b), qs = [], base = { t: x.t, s: x.s, nb: x.nb };
    const poser = (cle, plus = {}) => { const n = tirer(S, cle, qs.map(q => q.n), { ...x, ...plus }); if (n != null) qs.push({ n, jr: journaliste(S, QUESTIONS[n][1]), ...base, ...plus }); };
    if (x.avant != null) poser('gag', { t: x.avant });
    poser(sit);
    const chauds = ['garb', 'garv', 'puni', 'chaud', 'froid', 'mec'], autres = ['bles', 'rec', 'banc', 'cap'], ici = l => l.filter(k => su[k] && !(x.gagne && ['garb', 'puni'].includes(k)) && !(x.gagne === false && k === 'garv'));
    const suj = dg ? ici(['mec', 'ctr', 'froid', 'bles']) : ici(chauds).length ? ici(chauds) : ici(autres);
    if (suj.length && !['cpe', 'deh'].includes(sit)) { const k = parmi(S, suj); poser(k, su[k]); }
    const libre = !['cpe', 'deh'].includes(sit) && !dg;
    while (qs.length < 3) { const avant = qs.length; poser(dg || sit !== 'cpe' && sit !== 'deh' && x.t != null && hasard(S) < .4 && !dg && !qs.some(q => QUESTIONS[q.n][0] === 'tout') ? dg ? sit : 'tout' : sit); if (qs.length === avant && libre) poser('tout'); if (qs.length === avant) break; }
    m.att = { sit, qui: dg ? 'dg' : 'coach', d: S.d, r: S.r, ...base, qs: qs.slice(0, 3), rep: [] }; m.dern = S.d;
    return m.att;
  }

  /* ---------- Un joueur au micro ----------
     [genre, phrases, qui prend le coup] : {a} un coéquipier */
  const JOUEUR = {
    groupe: ['On a des passagers. Je ne les nommerai pas, ils se reconnaissent.', 'Il y a des gars qui comptent leurs points pendant qu’on perd.', 'J’aimerais qu’on soit aussi fâchés dans la chambre que nos partisans dans les gradins.'],
    coeq: ['{a} doit se regarder dans le miroir.', 'On ne peut pas défendre à quatre. {a} le sait.', 'Je suis tanné de courir pour {a}. Écrivez-le.'],
    coach: ['On change de système toutes les semaines. À un moment donné, on s’y perd.', 'Posez la question à l’entraîneur. Moi, je saute quand on me tape sur l’épaule.', 'On a fini le match avec nos meilleurs au banc. Je n’ai pas compris.'],
    dg: ['On attend de l’aide. Tout le monde le sait, même vous.', 'On ne gagnera pas la Coupe avec des trous dans l’alignement.', 'La direction voit les mêmes matchs que nous. J’espère.'],
    adv: ['{v}, ça joue salaud. On va s’en rappeler.', 'Je n’ai aucun respect pour ce qu’ils ont fait ce soir.', 'Il y en a un, de l’autre bord, qui a parlé toute la soirée. Il va m’entendre la prochaine fois.'],
    louange: ['Arrêtez de me filmer. Allez voir {a}, c’est lui le match.', '{a} fait toutes les petites choses. On ne serait pas ici sans lui.', 'Je jouerais dix ans de plus à côté de {a}.'],
    blame: ['C’est sur moi. J’ai été mauvais et je le sais.', 'Ne cherchez pas plus loin. Le troisième but, c’est ma faute.', 'Un gars avec mon rôle doit en donner plus. Point.'],
  };
  const SENS = { groupe: 'Il s’en prend à toute la chambre', coeq: 'Il vise un coéquipier', coach: 'Il vise son entraîneur', dg: 'Il te vise, toi', adv: 'Il vise l’adversaire', louange: 'Il lève son chapeau à un coéquipier', blame: 'Il prend le blâme' };
  function parler(S, gagne, x) {
    const m = etat(S), l = club(S).filter(p => !p.inj && V().roles(S).habilles.has(p.i)), c = p => V().caractere(p);
    const cap = l.find(p => p.i === S.capitaine), autres = l.filter(p => Eng.ovr(p) >= 72 && p !== cap), qui = cap && hasard(S) < .5 ? cap : parmi(S, autres.length ? autres : l); if (!qui) return null;
    const fache = V().moral(qui) < 50 || c(qui) === 'competiteur';
    const g = parmi(S, gagne ? ['louange', 'louange', 'adv', 'blame'] : fache ? ['groupe', 'coeq', 'coach', 'dg', 'adv', 'blame'] : ['groupe', 'blame', 'blame', 'adv', 'coeq']);
    const pos = l.filter(p => p !== qui && p.p !== 'G'), liens = p => Eng.liens(S, qui.i).find(z => z.j === p.i);
    const a = g === 'louange' ? pos.sort((p, q) => (q.s[1] + q.s[2]) - (p.s[1] + p.s[2]))[Math.floor(hasard(S) * Math.min(5, pos.length))] : g === 'coeq' ? pos.sort((p, q) => (liens(q)?.h || 0) - (liens(p)?.h || 0) || V().moral(p) - V().moral(q))[0] : null;
    m.att = { sit: x.sit, qui: 'joueur', g, i: qui.i, a: a?.i, d: S.d, r: S.r, t: x.t, s: x.s, dit: Vi().dire(S, `mic_${g}`, JOUEUR[g]) }; m.dern = S.d;
    return m.att;
  }
  const REACTIONS = {
    app: ['L’appuyer', 'Tu dis qu’il a raison. Lui apprécie, les autres un peu moins.'], pri: ['Lui parler en privé', 'Rien ne sort dans les médias. Personne n’est humilié.'], pub: ['Le recadrer en public', 'Ces choses-là se règlent dans la chambre. Il n’aimera pas.'],
    plus: ['En remettre', 'Tu vas voir les journalistes et tu dis la même chose.'], sim: ['Laisser ça là', 'Le geste parle tout seul.'],
  };
  const choixJoueur = g => g === 'louange' || g === 'blame' ? ['plus', 'sim'] : ['app', 'pri', 'pub'];

  /* ---------- Les effets ---------- */
  const visage = p => V().caractere(p);
  function effet(S, q, n) {
    const Q = QUESTIONS[q.n], ton = n === 'rien' ? 'rien' : Q[3][n][0], x = { m: 0, c: 0, f: 0, l: 0, r: 0, ...TONS[ton], ton }, st = Q[1], p = q.i != null ? S.P[q.i] : null;
    if (p) { if (ton === 'exi') x.l = PIQUE[visage(p)]; else if (ton === 'men') x.l = MENACE[visage(p)]; if (x.m > 1) x.m = 1; } else x.l = 0;
    // Le style de celui qui pose la question : la chicane grossit le mauvais, les belles histoires grossissent le bon
    if (st === 'chic') { if (x.l < 0) x.l -= 2; if (x.m < 0) x.m--; if (ton === 'piq' || ton === 'arb') x.f++; } else if (st === 'hist') { if (x.l > 0) x.l++; if (ton === 'fla' || ton === 'pro') x.f++; } else if (ton === 'sob' || ton === 'exi') x.c++;
    if (ton === 'rien' && st === 'chic') { x.m = -1; if (p) x.l = -3; }
    if (x.r && q.t == null) x.r = 0;
    return x;
  }
  const indice = (S, q, n) => { const x = effet(S, q, n), p = q.i != null ? S.P[q.i] : null; return { ...V().indice({ moral: x.m, conf: x.c, fans: x.f, joueur: p, lui: x.l }), gage: x.ton === 'gag' ? 'Promesse : il faudra gagner le prochain match' : x.ton === 'gar' ? 'Promesse : il devra commencer le prochain match' : '' }; };
  function attend(S) {
    const a = S.micro?.an === S.yr ? S.micro.att : null; if (!a) return null;
    const J = Cr().journalistes(S), x = { ...a, titre: TITRES[a.sit], coach: K().coach(S) };
    if (a.qui === 'joueur') return { ...x, dit: remplir(S, a.dit.replace('{a}', a.a != null ? nom(S.P[a.a]) : ''), a), sens: SENS[a.g], choix: choixJoueur(a.g).map(k => [k, ...REACTIONS[k]]) };
    const q = a.qs[a.rep.length];
    return { ...x, no: a.rep.length + 1, total: a.qs.length, question: q && { texte: remplir(S, QUESTIONS[q.n][2], q), de: J[q.jr % J.length][0], media: J[q.jr % J.length][1], style: STYLES[QUESTIONS[q.n][1]], i: q.i, choix: QUESTIONS[q.n][3].map(([, t], n) => [n, remplir(S, t, q), indice(S, q, n)]) } };
  }
  // Rivaux ou amis, d'un banc à l'autre : de -5 à 5, ça reste d'une saison à l'autre
  const relation = (S, t) => S.micro?.rel?.[t] || 0;
  const motRelation = (S, t) => { const r = relation(S, t); return r <= -3 ? 'Les deux entraîneurs se détestent. Vos matchs brassent plus.' : r < 0 ? 'Les deux entraîneurs se sont lancé des pointes.' : r >= 3 ? 'Les deux entraîneurs sont devenus amis. Leur DG t’écoute mieux.' : r > 0 ? 'Les deux entraîneurs se respectent.' : ''; };
  const REPLIQUES = {
    piq: ['J’ai entendu. On va répondre sur la glace.', 'Quand on parle autant, c’est qu’on a peur.', 'Je vais l’afficher dans notre chambre. Merci pour le cadeau.', 'Il y a du monde qui aime les caméras plus que les entraînements.', 'Dites-leur qu’on connaît leur adresse, nous aussi.'],
    sal: ['Ça me touche. C’est la même chose de notre côté.', 'C’est de la classe. Je lui dois un café.', 'On se bat pendant soixante minutes, puis on se respecte.', 'Venant de ce banc-là, ça veut dire quelque chose.'],
    calme: ['Je ne joue pas à ça.', 'Sans commentaire. On a un match à préparer.', 'Ça fait partie du spectacle.'],
  };
  function lier(S, t, sens) {
    const m = etat(S), autre = K().coach(S, t), sec = sens < 0 && autre.patience >= 4 && hasard(S) < .5, d = sec ? -1 : sens < 0 ? -2 : 1.5;
    const r = m.rel[t] = borne((m.rel[t] || 0) + d, -5, 5), cle = S.me < t ? `${S.me}-${t}` : `${t}-${S.me}`;
    if (sens < 0 && r <= -3) { const x = (S.rancunes ||= {})[cle]; if (!x || x.yr !== S.yr) S.rancunes[cle] = { yr: S.yr, n: 1, mot: 'les mots des deux entraîneurs' }; }
    if (sens > 0 && S.dgs) (typeof Carriere !== 'undefined' ? Carriere : require('./carriere.js')).toucher(S, t, .015);
    return { t, r, nom: autre.nom, dit: dire(S, sec ? 'calme' : sens < 0 ? 'piq' : 'sal', REPLIQUES[sec ? 'calme' : sens < 0 ? 'piq' : 'sal']), mot: motRelation(S, t) };
  }
  function amis(S, i, d) { const l = Eng.liens(S, i).filter(x => x.duo && !x.riv && S.P[x.j]?.t === S.me).map(x => S.P[x.j]); l.forEach(p => bouge(p, d)); return l; }
  const banc = (S, p, d) => { const v = Re().rapport(S, p); if (v !== null && S.rapport?.v) S.rapport.v[p.i] = borne(v + d, 4, 96); };
  const LUI = { haut: ['Il a lu la citation avant de quitter l’aréna. Il souriait.', 'Il l’a envoyée à ses parents.', 'Il est arrivé le premier à l’entraînement.', 'Il n’en a pas parlé, mais ça paraît.'], bas: ['Il a vu la citation avant tout le monde. Il n’a rien dit.', 'Il est parti par la porte d’en arrière.', 'Il aurait préféré l’apprendre dans un bureau.', 'Son agent a appelé avant le déjeuner.'], pique: ['Ça l’a piqué. Il a demandé d’en faire plus.', 'Il a découpé l’article et l’a collé dans son casier.', 'Il a dit : « Il a raison. »'] };
  const GROUPE = { haut: ['Personne ne s’est senti vendu.', 'Les gars ont aimé le ton.', 'La phrase a fait le tour de la chambre, du bon bord.'], bas: ['Le silence était lourd ce matin.', 'Chacun s’est demandé si c’était pour lui.', 'Les gars auraient aimé l’entendre en dedans.'], zero: ['Rien qui change la journée.', 'Les gars n’ont pas écouté.'] };
  const HAUT = { haut: ['Il a aimé la fermeté.', 'Il a trouvé ça digne du club.'], bas: ['Il aurait voulu un autre ton.', 'Il a lu ça au déjeuner, et il a reposé sa tasse.'], zero: ['Il n’a pas réagi.'] };
  const FOULE = { haut: ['La phrase tourne partout ce soir.', 'Les partisans en redemandent.'], bas: ['Les tribunes téléphoniques n’ont pas aimé.', 'Ils s’attendaient à plus.'], zero: ['Ils ont déjà oublié.'] };
  const sens = d => d > 0 ? 'haut' : d < 0 ? 'bas' : 'zero';

  // Trois réponses données : tout le monde a entendu
  function conclure(S, seul, gaffe) {
    const m = etat(S), a = m.att, J = Cr().journalistes(S), tot = { m: 0, c: 0, f: 0 }, eux = {}, lignes = [], liens = {};
    let une = null;
    a.qs.forEach((q, k) => {
      const n = a.rep[k], x = effet(S, q, n), Q = QUESTIONS[q.n], texte = n === 'rien' ? null : remplir(S, Q[3][n][1], q);
      if (gaffe === k) { x.m--; if (x.l < 0) x.l -= 3; }
      tot.m += x.m; tot.c += x.c; tot.f += x.f; if (q.i != null && x.l) eux[q.i] = [(eux[q.i]?.[0] || 0) + x.l, x.ton]; if (x.r) liens[q.t] = (liens[q.t] || 0) + x.r;
      const j = J[q.jr % J.length]; Cr().toucherPresse(S, j[0], j[1], n === 'rien' ? -.8 : x.ton === 'hum' || x.ton === 'fla' ? .4 : .1);
      if (n === 'rien') { if (!une) une = [-1, null]; } else { const poids = (gaffe === k ? 20 : 0) + Math.abs(x.l) + Math.abs(x.m) * 2 + Math.abs(x.r) * 3 + Math.abs(x.c) + (x.ton === 'gag' || x.ton === 'gar' ? 4 : 0); if (!une || poids > une[0]) une = [poids, texte, x.ton]; }
      if (x.ton === 'gag' && S.ph !== 'done' || x.ton === 'gar') m.gages = [...m.gages.filter(g => g.k !== x.ton), { k: x.ton, i: q.i, d: S.d, texte }];
      m.tons.push(x.ton); m.tons = m.tons.slice(-9);
      if (x.ton === 'gros' && a.qui === 'dg') (typeof Suites !== 'undefined' ? Suites : require('./suites.js')).declaration(S, texte, ...j);
    });
    // La réputation : toujours sévère, la chambre se méfie ; toujours doux, le propriétaire s'impatiente
    const dur = m.tons.filter(t => t === 'exi' || t === 'men').length, doux = m.tons.filter(t => t === 'pro' || t === 'bla' || t === 'fla').length; let rep = '';
    if (m.tons.length >= 9 && dur >= 6) { tot.m--; rep = 'Toujours sévère en public : la chambre commence à se méfier des micros.'; } else if (m.tons.length >= 9 && doux >= 7) { tot.c--; rep = 'Toujours à défendre tout le monde : le proprio trouve que ça manque d’exigence.'; }
    tot.m = borne(tot.m, -4, 4); tot.c = borne(tot.c, -4, 4); tot.f = borne(tot.f, -5, 5);
    for (const [i, [d0, ton]] of Object.entries(eux)) { const p = S.P[i]; if (p.t !== S.me) continue; const d = borne(d0, -13, 10); bouge(p, d); if (a.qui === 'coach') banc(S, p, d / 2); const pique = d > 0 && (ton === 'exi' || ton === 'men'), l = d <= -5 ? amis(S, p.i, -2) : []; lignes.push({ i: p.i, d, t: dire(S, pique ? 'pique' : `lui${sens(d)}`, LUI[pique ? 'pique' : sens(d)]) + (l.length ? ` ${l.length > 1 ? 'Ses amis dans la chambre non plus n’ont pas aimé.' : `${l[0].l}, son ami, n’a pas aimé non plus.`}` : '') }); }
    club(S).forEach(p => bouge(p, tot.m)); S.confiance = borne((S.confiance ?? 60) + tot.c); S.fans = borne((S.fans ?? 55) + tot.f);
    lignes.push({ n: 'Le vestiaire', d: tot.m, t: dire(S, `gr${sens(tot.m)}`, GROUPE[sens(tot.m)]) }, { n: 'Le proprio', d: tot.c, t: dire(S, `pr${sens(tot.c)}`, HAUT[sens(tot.c)]) }, { n: 'Les partisans', d: tot.f, t: dire(S, `fa${sens(tot.f)}`, FOULE[sens(tot.f)]) });
    const rel = Object.entries(liens).filter(([, r]) => r).map(([t, r]) => lier(S, +t, r))[0], qui = a.qui === 'dg' ? 'Le directeur général' : K().coach(S).nom;
    const titre = une?.[1] ? `« ${une[1].replace(/\.$/, '')} »` : a.qui === 'dg' ? 'Le directeur général n’a rien à dire' : 'L’entraîneur n’a rien à dire';
    const res = { sit: a.sit, qui: a.qui, seul: !!seul, titre, lignes, rep, rel, d: S.d, gage: m.gages.filter(g => g.d === S.d).map(g => g.k), rien: !une?.[1] };
    if (gaffe != null) { const q = a.qs[gaffe]; res.gaffe = { texte: remplir(S, QUESTIONS[q.n][3][a.rep[gaffe]][1], q), i: q.i }; }
    Presse().publier(S, { genre: 'Conférence de presse', titre, corps: [une?.[1] ? `${qui} s’est présenté devant les micros. ${lignes[0].t}` : 'Aucune réponse aux questions. Les journalistes ont écrit leur propre version.', ...(rel ? [`${rel.nom} a répondu : « ${rel.dit} »`] : [])] });
    delete m.att; m.res = res;
    return res;
  }
  function repondre(S, n) {
    const a = etat(S).att; if (!a || a.qui === 'joueur' || !(n === 'rien' || QUESTIONS[a.qs[a.rep.length].n][3][n])) return null;
    a.rep.push(n); return a.rep.length >= a.qs.length ? conclure(S) : null;
  }
  // Il y va seul : ses mots lui ressemblent, et il lui arrive d'en dire trop
  function laisser(S, vu) {
    const m = etat(S), a = m.att; if (!a) return null;
    if (a.qui === 'joueur') return reagir(S, null);
    if (a.qui === 'dg') { while (a.rep.length < a.qs.length) a.rep.push('rien'); return conclure(S, true); }
    const k = K().coach(S), gout = { exi: 6 - k.patience, men: 3.5 - k.patience, pro: k.patience, bla: k.patience - 2, fla: k.patience - .5, sob: 2.5, piq: k.phys - 2, arb: k.phys - 2.5, sal: k.patience - 1, hum: 1.2, gag: k.ment - 2.5, gar: 1.5, gros: 1 };
    while (a.rep.length < a.qs.length) { const l = QUESTIONS[a.qs[a.rep.length].n][3].map(([t], n) => [n, Math.max(.2, gout[t] ?? 1) * (.5 + hasard(S))]).sort((x, y) => y[1] - x[1]); a.rep.push(l[0][0]); }
    let g = null; const dur = a.qs.map((q, n) => n).filter(n => ['exi', 'men', 'arb', 'piq'].includes(QUESTIONS[a.qs[n].n][3][a.rep[n]][0]));
    if (vu && dur.length && hasard(S) < (k.patience <= 2 ? .4 : .2)) g = parmi(S, dur);
    return conclure(S, true, g);
  }
  const APRES = { app: ['L’appuyer', 'Ton entraîneur a le dernier mot, et tout le monde le voit.'], nua: ['Nuancer sa phrase', 'Tu donnes ta version aux médias. Ça calme la chambre.'], pri: ['Lui parler en privé', 'Le message passe. Dehors, la phrase reste.'] };
  function rattraper(S, k) {
    const r = etat(S).res; if (!r?.gaffe || r.fait || !APRES[k]) return null;
    const p = r.gaffe.i != null ? S.P[r.gaffe.i] : null, d = { app: [-1, 1, -2], nua: [2, -2, 4], pri: [1, 0, 2] }[k];
    club(S).forEach(q => bouge(q, d[0])); S.confiance = borne(S.confiance + d[1]); if (p?.t === S.me) bouge(p, d[2]);
    r.fait = { k, t: { app: 'Tu as pris son parti. La chambre a compris qui décide.', nua: 'Ta version fait maintenant le tour. Le proprio n’aime pas voir deux discours.', pri: 'Vous avez parlé dix minutes. Le prochain micro sera plus prudent.' }[k], l: [['Le vestiaire', d[0]], ...(d[1] ? [['Le proprio', d[1]]] : []), ...(p?.t === S.me ? [[p.l, d[2]]] : [])] };
    return r;
  }
  function reagir(S, k) {
    const m = etat(S), a = m.att; if (!a || a.qui !== 'joueur' || (k && !choixJoueur(a.g).includes(k))) return null;
    const p = S.P[a.i], q = a.a != null ? S.P[a.a] : null, lignes = [], fier = visage(p) === 'competiteur', dit = attend(S).dit, note = (o, d, t) => { bouge(o, d); lignes.push({ i: o.i, d, t }); };
    let g = { groupe: -2, coeq: -1, coach: -1, dg: -1, adv: 1, louange: 1, blame: 2 }[a.g], c = { groupe: 1, dg: -2, coach: -1 }[a.g] || 0, f = { adv: 2, blame: 2, louange: 1, groupe: 1 }[a.g] || 0, rel = null;
    const L = (x, y, h, d) => { const z = (S.liens ||= {})[x < y ? `${x}-${y}` : `${y}-${x}`] ||= { f: 0, h: 0, yr: S.yr }; z.h = borne(z.h + h); z.f = borne(z.f + d); z.yr = S.yr; };
    const eux = k === 'app' || k === 'plus' ? 5 : k === 'pub' ? (fier ? -3 : -6) : k === 'pri' ? -1 : 1;
    if (p.t === S.me) note(p, eux, k === 'app' ? 'Il sait que tu es derrière lui.' : k === 'plus' ? 'Il n’en demandait pas tant.' : k === 'pub' ? 'Il s’est fait parler devant tout le monde.' : k === 'pri' ? 'Il a compris le message. Il ira voir les gars.' : 'Il a dit ce qu’il avait à dire.');
    if (q?.t === S.me) { if (a.g === 'coeq') { const d = k === 'app' ? -8 : k === 'pub' ? -1 : k === 'pri' ? -2 : -5; L(p.i, q.i, k === 'pri' ? 6 : 14, -6); note(q, d, k === 'app' ? 'Il se fait pointer du doigt par deux personnes au lieu d’une.' : k === 'pri' ? 'Ils se sont expliqués. Ce n’est pas oublié.' : 'Il attend des excuses.'); } else { L(p.i, q.i, -5, 8); note(q, k === 'plus' ? 7 : 5, 'Il ne savait plus où se mettre.'); } }
    if (a.g === 'groupe' || a.g === 'coach' || a.g === 'dg') { if (k === 'app') { g += a.g === 'groupe' ? -1 : 1; c += a.g === 'groupe' ? 1 : -2; } else if (k === 'pub') { g += a.g === 'groupe' ? 2 : -1; c += 2; } else if (k === 'pri') g++; }
    if (a.g === 'coach' && p.t === S.me) banc(S, p, k === 'pri' ? -3 : -8);
    if (a.g === 'blame' && k === 'plus') f++;
    club(S).forEach(o => bouge(o, g)); S.confiance = borne((S.confiance ?? 60) + c); S.fans = borne((S.fans ?? 55) + f);
    if (a.g === 'adv' && a.t != null && k !== 'pub') rel = lier(S, a.t, -1);
    lignes.push({ n: 'Le vestiaire', d: g, t: dire(S, `gr${sens(g)}`, GROUPE[sens(g)]) }, { n: 'Le proprio', d: c, t: dire(S, `pr${sens(c)}`, HAUT[sens(c)]) }, { n: 'Les partisans', d: f, t: dire(S, `fa${sens(f)}`, FOULE[sens(f)]) });
    const titre = `« ${dit.replace(/\.$/, '')} »`, res = { sit: a.sit, qui: 'joueur', i: p.i, seul: !k, titre, lignes, rel, rep: '', gage: [], d: S.d };
    Presse().publier(S, { genre: 'Vestiaire', titre, corps: [`${nom(p)} a parlé aux journalistes après le match. ${lignes[0].t}`, ...(rel ? [`${rel.nom} a répondu : « ${rel.dit} »`] : [])] });
    delete m.att; m.res = res;
    return res;
  }

  /* ---------- La citation qui revient ---------- */
  function tenir(S, b) {
    const m = etat(S), k = b.h === S.me ? 0 : 1, gagne = b.s[k] > b.s[1 - k];
    for (const x of m.gages) {
      if (x.k === 'gag') { S.fans = borne((S.fans ?? 55) + (gagne ? 2 : -3)); if (gagne) club(S).forEach(p => bouge(p, 1)); Presse().publier(S, { genre: 'Conférence de presse', titre: gagne ? 'Promesse tenue' : 'La phrase a mal vieilli', corps: [`Avant le match, l’entraîneur avait dit : « ${x.texte} »`, gagne ? 'Son équipe lui a donné raison.' : 'Son équipe a perdu. La citation tourne en boucle depuis la sirène.'] }); continue; }
      const p = S.P[x.i]; if (!p || p.t !== S.me || p.inj) continue;
      const la = b.g?.[k] === p.i; bouge(p, la ? 2 : -9); if (!la) banc(S, p, -8);
      if (!la) Presse().publier(S, { genre: 'Conférence de presse', titre: `${p.l} attendait son match`, corps: [`L’entraîneur avait dit : « ${x.texte} »`, `${nom(p)} a regardé le match du banc. Il l’a mal pris, et la chambre l’a remarqué.`] });
    }
    m.gages = [];
  }

  /* ---------- Jour après jour ---------- */
  // Avant le tout premier match, rien ne s'est encore joué : le Bureau demande lui-même
  function avant(S) {
    if (S.ph !== 'season' || S.r !== 0 || S.ligue) return;
    // Une seule rencontre avec les médias ce jour-là : la conférence de presse du directeur général passe avant
    if (S.rentree?.yr === S.yr) { if (S.micro?.att?.sit === 'ouv') delete S.micro.att; return; }
    const m = etat(S), g = prochain(S); if (m.att || m.fait.ouv || !g) return;
    m.fait.ouv = 1; ouvrir(S, 'ouv', { t: g.h === S.me ? g.a : g.h });
  }
  function jour(S, matchs) {
    const m = etat(S), b = matchs?.find(z => z.h === S.me || z.a === S.me);
    if (m.att && (b || S.d - m.att.d > 8)) laisser(S);
    if (b) tenir(S, b);
    const f = m.fait, une = (cle, sit, x) => { if (f[cle]) return false; f[cle] = 1; ouvrir(S, sit, x); return true; }, pr = prochain(S), adv = pr ? (pr.h === S.me ? pr.a : pr.h) : null;
    if (S.ph === 'done' && S.champ === S.me) { const s = maSerie(S); une('cpe', 'cpe', { t: s ? s.a === S.me ? s.b : s.a : null }); return; }
    if ((S.ph === 'playoffs' || S.ph === 'done') && !Vi().enVie(S)) { une('deh', 'deh'); return; }
    if (S.ph === 'playoffs') {
      const s = Eng.serieDe(S, S.me); if (!s) return;
      const k = s.a === S.me ? 0 : 1, t = k ? s.a : s.b, moi = s.w[k], eux = s.w[1 - k], no = S.po.length;
      if (!s.g.length) { const av = no > 1 ? S.po[no - 2].find(z => z.a === S.me || z.b === S.me) : null; une(`ser${no}`, 'ser', { t, ...(av ? { avant: av.a === S.me ? av.b : av.a } : {}) }); return; }
      if (moi === 3 && eux === 3) { une(`sep${no}`, 'sep', { t }); return; }
      if (eux === 3) { une(`bor${no}`, 'bor', { t }); return; }
      if (moi === 3) { une(`cha${no}`, 'cha', { t }); return; }
    }
    if (S.ph === 'season') {
      if (S.r === S.sched.length - 1) { une('der', 'der', { t: adv }); return; }
      const reste = limite(S) - S.r;
      if (reste > 0 && reste <= 3) { if (une('avl', 'avl', { t: adv })) return; } else if (reste <= 0 && reste > -4) { if (une('apl', 'apl', { t: adv })) return; }
    }
    if (!b || m.dern !== undefined && S.d - m.dern < (S.ph === 'playoffs' ? 5 : ECART)) return;
    const k = b.h === S.me ? 0 : 1, d = b.s[k] - b.s[1 - k], t = k ? b.h : b.a, gagne = d > 0, x = { b, t, gagne, s: `${Math.max(...b.s)}-${Math.min(...b.s)}` };
    const pun = (b.pn || []).reduce((n, z) => n + (z[5] || 2), 0), suite = miens(S).reverse(), n = suite.findIndex(z => (z.s[z.h === S.me ? 0 : 1] > z.s[z.h === S.me ? 1 : 0]) !== gagne), serie = n < 0 ? suite.length : n;
    const sit = d >= 5 ? 'gv' : d <= -5 ? 'gd' : pun >= 50 ? 'rob' : S.ph === 'season' && serie >= 5 ? (gagne ? 'sv' : 'sd') : null;
    if (!sit || hasard(S) > [.35, .75, 1][S.dose ?? 1]) return;
    x.nb = serie;
    if (S.r >= 5 && hasard(S) < .35) parler(S, gagne, { sit, ...x }); else ouvrir(S, sit, x);
  }
  return { QUESTIONS, FAITS, juste, TONS, JOUEUR, TITRES, STYLES, APRES, etat, ouvrir, parler, attend, repondre, laisser, reagir, rattraper, relation, motRelation, sujets, avant, jour, remplir, indice };
})();
if (typeof module !== 'undefined') module.exports = Micro;
