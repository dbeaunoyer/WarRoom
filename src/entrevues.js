/* La banque des entrevues du repêchage : questions, réponses, notes et scènes de souper.
   Traits : c compétitif, t travaillant, f sang-froid, e esprit d'équipe.
   Une question : [famille, trait, texte, [réponse forte, moyenne, faible], condition]. Aucun accès à la page. */
const Entrevues = (() => {
  const FAMILLES = { video: 'Séquence vidéo', echec: 'Échec', equipe: 'Équipe', ambition: 'Ambition', piege: 'Question piège', vie: 'Hors glace' };
  const QUESTIONS = [
    ['video', 'e', 'Sur ce revirement, qu’est-ce que tu voyais ?', ['J’ai forcé la passe. C’est mon erreur, pas celle de mon ailier.', 'La ligne de passe était ouverte, puis elle s’est refermée. Ça arrive.', 'Mon ailier n’était pas à sa place. Regarde, il est en retard.']],
    ['video', 'c', 'Ici, tu perds la course à la rondelle. Pourquoi ?', ['J’ai lâché une seconde. Ça me fâche encore de le voir.', 'Il avait un pas d’avance. J’ai choisi de me replier.', 'On menait 5 à 1, ça ne changeait plus rien.']],
    ['video', 'f', 'Deux minutes à faire, un but d’avance. Explique-moi ton jeu.', ['J’ai pris une seconde de plus. J’avais le temps, personne ne me pressait.', 'Je voulais juste sortir la rondelle. La bande, c’était le plus simple.', 'Je ne sais plus trop. Tout allait vite, je l’ai lancée devant.']],
    ['video', 't', 'Cette mise au jeu perdue, tu l’as retravaillée ?', ['Quarante par jour depuis. J’ai changé ma prise de bâton.', 'Mon entraîneur m’en a parlé, on l’a vue à la vidéo.', 'Pas vraiment. J’en gagne assez d’habitude.'], 'pasG'],
    ['video', 'c', 'Tu te relèves lentement après cette mise en échec. Ça va ?', ['J’ai fini ma présence, puis je suis retourné le voir.', 'J’étais sonné. J’ai repris mon souffle au banc.', 'Il aurait dû être puni. J’attendais l’arbitre.']],
    ['video', 'e', 'Tu avais un coéquipier seul devant le filet. Tu l’as vu ?', ['Oui, trop tard. Je me suis excusé au banc.', 'Je l’ai vu, mais j’avais un bon angle.', 'Je suis le marqueur. C’est à moi de tirer.'], 'pasG'],
    ['video', 't', 'Ton repli défensif est lent ici. Qu’est-ce qui se passe ?', ['Je n’avais pas les jambes. J’ai refait mon été au complet pour ça.', 'C’était ma troisième présence de suite.', 'Le repli, ce n’est pas ce qu’on me demande.'], 'pasG'],
    ['video', 'f', 'Ce but-là t’a sorti du match, non ?', ['Un but, c’est un but. La présence d’après, j’étais correct.', 'Un peu. Ça m’a pris une période.', 'Oui. Je l’ai revu toute la soirée.']],

    ['echec', 't', 'Raconte-moi un échec.', ['J’ai été retranché à 15 ans. J’ai demandé pourquoi, puis j’ai fait la liste.', 'Une saison ordinaire à 16 ans. J’ai appris à être patient.', 'Honnêtement, je ne vois pas. Ça a toujours bien été.']],
    ['echec', 'e', 'As-tu déjà laissé tomber tes coéquipiers ?', ['Une punition stupide en séries. J’ai parlé à tout le monde le lendemain.', 'J’ai raté un entraînement une fois. Ça s’est réglé.', 'Non. C’est plutôt l’inverse.']],
    ['echec', 'f', 'Ton pire match cette année, il s’est passé quoi après ?', ['J’ai bien dormi. Le lendemain, je l’ai regardé une fois, pas deux.', 'J’étais fâché une journée ou deux.', 'J’ai gâché la semaine. J’y pensais tout le temps.']],
    ['echec', 'c', 'Tu perds une finale. Tu fais quoi le soir même ?', ['Rien. Je suis resté assis avec mon équipement deux heures.', 'J’ai appelé mes parents, puis on a mangé ensemble.', 'On est sortis. La saison était finie de toute façon.']],
    ['echec', 't', 'Quelle critique revient le plus souvent à ton sujet ?', ['Mon premier pas. J’ai un entraîneur de patin depuis un an.', 'Ma constance. J’y travaille.', 'Les gens parlent beaucoup. Je n’écoute pas ça.']],
    ['echec', 'f', 'Tu as déjà figé dans un gros moment ?', ['Oui, à 14 ans. Maintenant, je respire et je regarde l’horloge.', 'Peut-être un peu, comme tout le monde.', 'Je préfère ne pas en parler.']],
    ['echec', 'e', 'Une chicane dans le vestiaire. Tu étais où ?', ['Au milieu. J’ai fait sortir les deux gars, puis on a jasé.', 'J’ai attendu que ça passe. Les vétérans s’en sont occupés.', 'C’était à cause de moi, mais j’avais raison.']],
    ['echec', 'c', 'On t’a rétrogradé sur le quatrième trio. Réaction ?', ['J’ai frappé tout ce qui bougeait. Trois matchs plus tard, j’étais remonté.', 'J’ai demandé ce que je devais changer.', 'J’ai pensé demander un échange.'], 'pasG'],

    ['equipe', 'e', 'Comment tes coéquipiers te décrivent ?', ['Celui qui reste après pour ramasser les rondelles avec les plus jeunes.', 'Tranquille. Je parle quand il faut.', 'Celui qui fait gagner les matchs.']],
    ['equipe', 'e', 'Un nouveau arrive et prend ta place. Tu fais quoi ?', ['Je l’aide à s’installer. S’il est meilleur, on gagne plus.', 'Je travaille pour la reprendre.', 'J’irais voir l’entraîneur. Ce n’est pas normal.']],
    ['equipe', 'c', 'Tu préfères gagner 1 à 0 sans point, ou perdre 5 à 4 avec quatre points ?', ['Gagner. La question ne se pose même pas.', 'Gagner… mais quatre points, c’est quand même quatre points.', 'Cette année, avec le repêchage ? Les quatre points.']],
    ['equipe', 't', 'À quelle heure tu arrives à l’aréna ?', ['Le premier. Le gars de la surfaceuse me connaît par mon prénom.', 'Une bonne heure avant, comme les autres.', 'À l’heure prévue. Je n’ai pas besoin de plus.']],
    ['equipe', 'e', 'Parle-moi du dernier gars de ton alignement.', ['Il bloque des tirs que personne ne voit. Je lui ai donné la rondelle de mon 30e but.', 'Un bon gars. Il travaille fort.', 'Euh… je ne le connais pas beaucoup.']],
    ['equipe', 'f', 'Ton entraîneur crie après toi devant tout le monde. Et là ?', ['J’écoute ce qu’il dit, pas comment il le dit.', 'Sur le coup, ça pique. Ça passe.', 'Je lui réponds. Je ne me laisse pas faire.']],
    ['equipe', 'c', 'Il reste dix secondes et tu mènes. Tu bloques le tir ?', ['Avec le visage, s’il faut.', 'Oui, si je suis bien placé.', 'Dix secondes, le gardien peut s’en occuper.'], 'pasG'],
    ['equipe', 't', 'Qui travaille le plus fort dans ton équipe ?', ['Notre troisième centre. J’essaie de le suivre et je n’y arrive pas toujours.', 'On est plusieurs. Moi aussi, je pense.', 'Le talent compte plus que ça.']],

    ['ambition', 't', 'Tu te vois où dans trois ans ?', ['Là où vous me direz d’être. D’ici là, dix livres de plus et un meilleur tir.', 'Dans la grande ligue, j’espère.', 'Sur votre premier trio. Je suis prêt maintenant.']],
    ['ambition', 'e', 'On te demande de jouer dans l’ombre pendant deux ans. Oui ?', ['Oui, si ça aide le club. J’apprendrai.', 'Oui, mais j’aimerais savoir le plan après.', 'Je ne pense pas que ce soit un bon usage de mon talent.']],
    ['ambition', 'c', 'À qui tu te compares ?', ['À celui qui est classé juste devant moi. Je veux le battre.', 'À personne en particulier. J’en regarde plusieurs.', 'Je ne pense pas à ça. Je m’amuse.']],
    ['ambition', 'f', 'Tout le monde te voit premier trio. Ça pèse ?', ['Non. Ce n’est pas eux qui jouent.', 'Des fois. J’en parle avec mon père.', 'Oui, beaucoup. Je lis tout ce qui s’écrit.']],
    ['ambition', 't', 'Qu’est-ce que tu vas améliorer cet été ?', ['Mes départs arrêtés, ma main faible et mon sommeil. C’est déjà à l’horaire.', 'Ma force, je dirais.', 'Je vais surtout me reposer. L’année a été longue.']],
    ['ambition', 'c', 'Une carrière de quinze ans sans coupe, ou cinq ans avec une ?', ['Cinq ans. Je veux mon nom dessus.', 'Quinze ans… avec une chance chaque année.', 'Quinze ans, c’est plus payant.']],
    ['ambition', 'e', 'Et si on te prend en troisième ronde ?', ['Je vais remercier le monde à ma table, puis me mettre au travail.', 'Je serais déçu, mais je serais là.', 'Je pense que vous feriez une erreur.']],
    ['ambition', 'f', 'Le soir du repêchage, tu glisses de dix rangs. Tu fais quoi ?', ['Je reste assis et je garde la liste. J’ai de la mémoire.', 'Je regarderais mon agent, je pense.', 'Je ne sais pas si je resterais dans la salle.']],

    ['piege', 'f', 'Pourquoi ne devrait-on pas te repêcher ?', ['Si vous cherchez un gars pour demain matin, ce n’est pas moi. Pour dans deux ans, oui.', 'Euh… je ne patine pas assez bien vers l’arrière ?', 'C’est quoi, cette question-là ?']],
    ['piege', 'f', 'Combien de balles de tennis entrent dans cette pièce ?', ['Je mesurerais un coin, puis je multiplierais. Disons cent mille ?', 'Beaucoup. Cinquante mille ?', 'Je… je ne sais pas. C’est important ?']],
    ['piege', 'c', 'On fait une partie de tir au poignet, là, maintenant.', ['Pousse la table. Je suis gaucher, mais je te laisse choisir.', 'Correct, si vous voulez vraiment.', 'Non merci. Je pourrais me blesser.']],
    ['piege', 'e', 'Nomme-moi un coéquipier que tu ne repêcherais pas.', ['Je vous parlerai de moi. Eux, ils ne sont pas ici pour répondre.', 'Je… je préfère ne pas nommer personne.', 'Notre gardien. Il nous a coûté la saison.'], 'pasG'],
    ['piege', 'f', 'Je pense que tu n’as pas ce qu’il faut. Convaincs-moi.', ['Regardez mes dix derniers matchs. Je n’ai rien à ajouter.', 'J’ai eu une bonne saison, quand même…', 'Alors pourquoi vous m’avez invité ?']],
    ['piege', 'c', 'Si tu étais un animal ?', ['Un carcajou. C’est petit et personne ne veut lui prendre son repas.', 'Un loup, je pense. Ça vit en groupe.', 'Mon chat. Il dort dix-huit heures par jour.']],
    ['piege', 't', 'Regarde cette liste de dix mots trente secondes. Récite-la.', ['Neuf. Donnez-moi la même demain, je les aurai tous.', 'Six ou sept… je les mélange.', 'Trois. Je ne suis pas bon là-dedans.']],
    ['piege', 'e', 'Tes deux meilleurs amis de l’équipe trichent à un test. Tu fais quoi ?', ['Je leur parle avant que l’entraîneur l’apprenne. Ils comprendraient.', 'Je ne m’en mêle pas.', 'Tout le monde le fait, non ?']],

    ['vie', 't', 'Une journée de congé, ça ressemble à quoi ?', ['Un étirement, du bois à fendre chez mon grand-père, puis je me couche tôt.', 'Des amis, un film, rien de spécial.', 'Je dors jusqu’à midi, puis je joue en ligne.']],
    ['vie', 'e', 'Qui t’a le plus aidé à te rendre ici ?', ['Ma mère. Elle a fait les routes d’hiver à cinq heures du matin.', 'Mes entraîneurs, surtout au midget.', 'Moi. Personne n’a patiné à ma place.']],
    ['vie', 'f', 'Les réseaux sociaux, tu gères ça comment ?', ['Mon application est supprimée d’octobre à juin.', 'Je regarde un peu, je ne réponds pas.', 'Je réponds quand on m’attaque. C’est normal.']],
    ['vie', 'c', 'À quoi tu joues avec tes amis ?', ['À n’importe quoi, mais je ne laisse pas gagner mon petit frère.', 'Au golf. Je suis moyen, c’est correct.', 'Je n’aime pas trop les jeux où on compte les points.']],
    ['vie', 't', 'L’école, ça se passe comment ?', ['J’ai fini avec deux mois d’avance. J’étudiais dans l’autobus.', 'Ça passe. Les maths, moins.', 'J’ai arrêté. Le hockey prend toute la place.']],
    ['vie', 'e', 'As-tu déjà fait du bénévolat ?', ['Je donne un coup de main au hockey adapté le dimanche. Ils patinent mieux que mon frère.', 'Avec l’équipe, une fois ou deux.', 'Non, mon agent dit que je pourrais commencer.']],
    ['vie', 'f', 'Tu dors comment la veille d’un gros match ?', ['Comme un bébé. Je dors même dans l’autobus.', 'Correct, avec de la musique.', 'Pas beaucoup. Je le joue dans ma tête.']],
    ['vie', 'c', 'Quel sport as-tu laissé pour le hockey ?', ['Le soccer. J’étais bon, mais je n’étais pas le meilleur.', 'Le baseball. Les saisons se chevauchaient.', 'Aucun. Mes parents avaient choisi pour moi.']],

    // Des questions qui dépendent de lui
    ['video', 'f', 'Ce but entre les jambières, tu y penses encore ?', ['Non. J’ai fermé la porte au tir suivant, c’est ça qui compte.', 'Un peu. J’ai travaillé mon papillon depuis.', 'Le défenseur m’a caché la vue. Ce n’est pas sur moi.'], 'G'],
    ['equipe', 'e', 'Ton défenseur te coûte un but. Tu lui dis quoi ?', ['« J’ai la prochaine. » Puis je tape sur ses jambières.', 'Rien. On en parle après le match.', 'Je lève les bras. Il faut que les gens sachent.'], 'G'],
    ['echec', 'c', 'On te sort du filet après trois buts. Tu fais quoi au banc ?', ['Je garde mon masque. Je suis prêt à y retourner.', 'Je m’assois et j’encourage mon auxiliaire.', 'Je m’en vais au vestiaire.'], 'G'],
    ['video', 'c', 'Un contre un, il fonce sur toi. Tu penses à quoi ?', ['À son nombril. Et à lui faire regretter d’être venu de mon côté.', 'À garder mon écart.', 'À ne pas avoir l’air fou.'], 'D'],
    ['ambition', 'e', 'Un défenseur qui marque ou un défenseur qu’on oublie ?', ['Qu’on m’oublie, si on gagne.', 'Un peu des deux.', 'Qui marque. C’est ça qu’on paie.'], 'D'],
    ['vie', 't', 'Tu arrives d’Europe. Qu’est-ce qui te fait le plus peur ?', ['La petite patinoire. J’en ai loué une aux bonnes dimensions tout l’hiver.', 'La langue, un peu. Je prends des cours.', 'La nourriture. Et si ça ne marche pas, je retourne chez nous.'], 'europe'],
    ['ambition', 'e', 'Tu viendrais jouer au club-école, loin de chez toi ?', ['Demain matin. On ne traverse pas l’océan pour choisir son hôtel.', 'Oui, un an ou deux.', 'J’ai une clause pour rentrer. Mon agent insiste.'], 'europe'],
    ['piege', 't', 'Ton Wingate était ordinaire. Tu l’expliques comment ?', ['Mal préparé. Rappelez-moi dans trois mois et refaites-moi le passer.', 'J’avais les jambes lourdes ce matin-là.', 'Le vélo, ce n’est pas du hockey.'], 'mou'],
    ['ambition', 't', 'Tu as dominé le combine. C’est quoi la suite ?', ['Un vélo ne marque pas de buts. Je retourne sur la glace lundi.', 'Je suis content. J’avais travaillé fort pour ça.', 'Ça prouve ce que je disais : je suis prêt.'], 'fort'],
    ['vie', 'f', 'Parle-moi de ton dossier médical. Ça t’inquiète ?', ['Non. Je connais mon corps et je fais mes exercices tous les jours.', 'Des fois, quand il fait froid.', 'Qui vous a parlé de ça ?'], 'fragile'],
    ['equipe', 'c', 'La centrale te voit très haut. Tu es d’accord ?', ['Non. Je devrais être premier.', 'C’est flatteur. On verra.', 'C’est surtout important pour ma famille.'], 'haut'],
    ['echec', 't', 'La centrale te voit assez bas. Pourquoi ?', ['Parce que mon automne était mauvais. Regardez ce que j’ai fait après.', 'Je jouais dans une petite équipe.', 'Ils ne sont pas venus me voir, c’est tout.'], 'bas'],
    ['vie', 'e', 'Avoir un frère dans la ligue, c’est comment ?', ['Il m’a tout montré, puis il m’a dit de faire mon propre chemin.', 'Les gens me parlent de lui. J’ai l’habitude.', 'Je suis meilleur que lui au même âge.'], 'frere'],
    ['video', 't', 'Tu disparais en troisième période. Tu l’as remarqué ?', ['Oui. J’ai demandé mes données de fréquence cardiaque pour comprendre.', 'On me l’a dit. J’essaie de mieux doser.', 'C’est l’entraîneur qui me garde au banc.'], 'pasG'],
  ];
  // Un joueur aux réponses apprises : c'est propre, c'est rond, et ça pourrait venir de n'importe qui
  const APPRISES = ['Une présence à la fois. Je contrôle ce que je peux contrôler.', 'L’important, c’est l’équipe. Je veux juste aider le club à gagner.', 'Je travaille fort tous les jours pour devenir la meilleure version de moi-même.', 'C’est une excellente question. J’ai beaucoup appris de cette expérience.', 'J’ai la chance d’être bien entouré. Je reste concentré sur le processus.', 'Je respecte toutes les organisations. Ce serait un honneur, peu importe où.', 'L’adversité fait grandir. J’en ressors toujours plus fort.', 'Je laisse mon jeu parler. Le reste, ça ne m’appartient pas.'];
  // Quand on le relance, le vernis craque
  const CRAQUE = ['Bon… mon agent m’a fait pratiquer celle-là.', 'Je peux recommencer ? Ce n’est pas comme ça qu’on l’avait préparée.', 'Ben… oui, l’équipe. Mais on me doit quand même du temps de glace.', 'Honnêtement ? Je ne m’en souviens pas. J’ai dit ça parce que ça sonne bien.', 'Il regarde la porte avant de répondre. « On m’a dit de répondre ça. »'];
  const RELANCES = ['Et pour vrai ?', 'Donne-moi un exemple précis.', 'Tu m’as déjà dit ça. Creuse un peu.', 'Qui pourrait me le confirmer ?', 'Tu en es certain ?'];
  const SUITES = {
    c: [['« Demandez à mon entraîneur combien de bâtons j’ai cassés après une défaite. »', '« J’ai perdu une partie de cartes hier. J’y pense encore. »', '« J’ai refusé l’accolade du gars qui nous a éliminés. Je n’en suis pas fier. »'], ['« J’aime gagner. Je pense que tout le monde aime ça. »', '« Ça dépend du match, je dirais. »'], ['« Bof. Il y a toujours un autre match. »', '« Je ne suis pas quelqu’un qui se fâche pour une partie. »']],
    t: [['« J’ai mon cahier dans mon sac. Je note chaque entraînement depuis trois ans. »', '« Mon gym ouvre à six heures. J’ai la clé. »', '« Appelez le préparateur physique. Il me met dehors le soir. »'], ['« J’en fais assez, je pense. Je pourrais en faire plus. »', '« Ça dépend des semaines. »'], ['« Je n’ai pas d’exemple, là, comme ça. »', '« En saison, je me garde de l’énergie pour les matchs. »']],
    f: [['Il prend une gorgée d’eau et répète sa réponse, mot pour mot, sans se presser.', '« Prenez votre temps. Je suis bien ici. »', '« Des questions de même, mon père m’en pose au déjeuner. »'], ['Il réfléchit longtemps, puis donne une réponse correcte.', '« Attendez… oui. Je dirais la même chose. »'], ['Il rougit, puis il perd le fil de sa phrase.', '« Pourquoi vous insistez ? »']],
    e: [['« Appelez n’importe qui dans mon vestiaire. Choisissez le numéro. »', '« Mon capitaine m’a texté ce matin. Toute l’équipe regarde le repêchage ensemble. »', '« Je garde la rondelle du premier but de notre plus jeune. Je la lui remets en finissant. »'], ['« Je m’entends bien avec tout le monde, en général. »', '« On n’est pas tous amis, mais ça va. »'], ['« Si je marque, tout le monde est content, non ? »', '« Je n’ai pas gardé contact avec mon ancien club. »']],
  };
  // La lecture du psychologue : un indice, jamais un chiffre
  const NOTES = {
    c: [['Il déteste perdre. Ça se voit dans sa mâchoire.', 'Un compétiteur, à première vue.', 'Il s’est avancé sur sa chaise en parlant de gagner.', 'Il y a du feu là-dedans.'], ['Compétitif quand ça l’arrange. À creuser.', 'Je ne sens ni feu ni froideur.', 'Difficile à lire sur la compétition.'], ['Perdre ne semble pas le déranger beaucoup.', 'Je cherche l’étincelle. Je ne l’ai pas vue.', 'Il aime le hockey. Je ne suis pas certain qu’il aime se battre pour.']],
    t: [['Il a un plan, et il le suit.', 'Il parle de travail avec des détails. On n’invente pas ça.', 'Les habitudes d’un professionnel, déjà.', 'Il sait exactement ce qui lui manque.'], ['Il travaille, sans plus.', 'De bonnes intentions. Peu de détails.', 'Il fera ce qu’on lui demande, probablement pas davantage.'], ['Il compte beaucoup sur son talent.', 'Aucun exemple concret. Ça m’inquiète.', 'Je le vois mal seul au gymnase en juillet.']],
    f: [['Son débit n’a pas bougé d’une miette.', 'Calme, même coincé.', 'Il aime la pression, ou il la cache très bien.', 'Il a pris son temps. C’est rare à 18 ans.'], ['Un peu nerveux au début, mieux à la fin.', 'Rien d’alarmant, rien de spécial.', 'Il tient le coup, tant qu’on ne pousse pas trop.'], ['Ses mains tremblaient sous la table.', 'La pression l’atteint vite.', 'Il s’est refermé dès que ça s’est corsé.']],
    e: [['Il a parlé des autres avant de parler de lui.', 'Un gars de vestiaire, je mettrais un billet là-dessus.', 'Il prend le blâme facilement. Bon signe.', 'Les autres doivent le suivre.'], ['Correct avec ses coéquipiers, sans chaleur particulière.', 'Ni meneur ni problème.', 'Il choisit ses mots quand il parle des autres.'], ['Beaucoup de « je », peu de « nous ».', 'Il a trouvé un coupable en moins de dix secondes.', 'Je le surveillerais dans un vestiaire fragile.']],
  };
  const NOTE_APPRISE = ['Réponse très propre. Presque trop.', 'J’ai entendu la même phrase d’un autre joueur ce matin.', 'Il récite. Je ne sais pas ce qu’il y a derrière.'];
  const NOTE_CRAQUE = ['Voilà le vrai. Le reste était appris par cœur.', 'Le discours vient de son agent. Méfie-toi de ce qu’il a dit avant.'];
  // Ce qu'on retient de lui, en deux ou trois mots
  const MOTS = { c: ['Déteste perdre', '', 'Peu compétitif'], t: ['Gros travaillant', '', 'Compte sur son talent'], f: ['Calme sous pression', '', 'Nerveux'], e: ['Joueur d’équipe', '', 'Joue pour lui'] };
  // Le souper : on le voit avec les autres, sans table entre vous
  const SOUPER = {
    c: [['Il a perdu au jeu de fléchettes contre ton adjoint. Il a exigé une revanche, puis une autre.', 'Un match passait à la télé du restaurant. Il a arrêté de manger en prolongation.'], ['Ton adjoint l’a battu aux fléchettes. Il a ri et il a parlé d’autre chose.', 'On a parlé de la finale. Il ne se rappelait plus le pointage.']],
    t: [['Il a refusé le dessert et demandé à quelle heure ouvrait le gym de l’hôtel.', 'Il a posé vingt questions sur ton préparateur physique. Il prenait des notes.'], ['Il avait déjà son plan pour l’été : trois semaines de plage.', 'Quand on a parlé d’entraînement, il a regardé son téléphone.']],
    f: [['Un verre s’est renversé sur lui. Il a souri, s’est épongé et a fini sa phrase.', 'Un partisan l’a pris à partie en sortant. Il lui a serré la main.'], ['Le serveur s’est trompé de plat. Il a boudé tout le repas.', 'Il a à peine parlé. Il a vérifié trois fois ce qui s’écrivait sur lui.']],
    e: [['Il a remercié le serveur par son prénom et ramassé son assiette.', 'Il a passé la soirée à raconter les bons coups de ses coéquipiers.'], ['Il s’est servi en premier et il n’a parlé que de lui.', 'Il a ri d’un coéquipier coupé la veille. Personne d’autre n’a ri.']],
  };
  const SOUPER_VRAI = 'Loin de la table d’entrevue, il parle comme en après-midi. Pas de masque.';
  const SOUPER_FAUX = 'Loin de la table d’entrevue, ce n’est plus le même. Ses belles réponses étaient apprises.';
  // Ce qu'on raconte de lui avant de le rencontrer : une réputation, vraie la plupart du temps. [bonne, mauvaise]
  const REPUTATION = {
    c: [['Un compétiteur, selon son entraîneur.', 'On dit qu’il déteste perdre, même aux cartes.'], ['On se demande s’il a vraiment le feu.', 'Certains le trouvent trop détendu.']],
    t: [['Premier arrivé au gymnase, dit-on.', 'Ses habitudes de travail sont vantées partout.'], ['On dit qu’il compte beaucoup sur son talent.', 'Ses entraîneurs aimeraient le voir travailler plus.']],
    f: [['On le dit calme dans les gros moments.', 'La pression ne semble pas l’atteindre.'], ['On le dit nerveux dans les gros matchs.', 'Il aurait mal dormi en séries.']],
    e: [['Capitaine de son club, aimé de tous.', 'Ses coéquipiers parlent de lui en bien.'], ['On parle d’un caractère à encadrer.', 'Il jouerait un peu pour ses points.']],
  };
  // Les plaidoyers des dépisteurs à la réunion : [condition, phrase]. {x} : celui qu'il défend, {y} : l'autre
  const POUR = [
    ['tete', 'Je mets ma réputation là-dessus : {x} joue dans nos deux premiers trios.'], ['tete', 'Dans cinq ans, vous allez me remercier pour {x}.'], ['tete', 'Vous regardez les points. Moi, je regarde comment {x} les fait.'], ['tete', '{x} rend ses coéquipiers meilleurs. Ça ne s’enseigne pas.'],
    ['tout', 'J’ai vu les deux. Quand le match se corse, je veux {x}.'], ['tout', '{y} a plafonné. {x} commence à peine.'], ['tout', 'Avec {y}, on sait ce qu’on achète. Avec {x}, on peut gagner gros.'], ['tout', 'Personne ne se bat pour {y} dans cette salle. Moi, je me bats pour {x}.'], ['tout', 'Si {x} glisse jusqu’à nous et qu’on passe, je ne dors plus.'], ['tout', '{y} est correct. {x} est spécial.'],
    ['vu', 'Je l’ai vu {n} fois, {x}. Pas une seule fois je ne suis reparti déçu.'], ['vu', 'Vous l’avez vu un soir. Moi, {n}. {x} est meilleur que son dossier.'],
    ['region', 'Je connais son entraîneur à {ville}. Il n’a jamais parlé d’un joueur comme il parle de {x}.'], ['region', 'À {ville}, {x} joue contre des plus vieux et il tient le coup.'],
    ['test', '{x} a fini {test}, au combine. {y} n’est pas dans la même catégorie.'], ['test', 'Regardez le combine : {x}, {test}. Le moteur est là.'],
    ['marge', '{x} n’a jamais touché à une barre. Imaginez-le avec quinze livres de plus.'], ['bati', '{y} est déjà bâti comme un homme. Il ne grandira plus. {x}, oui.'],
    ['genou', 'Le dossier médical de {y} me fait peur. Je prends {x} et je dors bien.'], ['saison', 'Sa fiche parle toute seule : {saison}. Donnez-moi {x}.'],
    ['besoin', 'On manque de {poste}. {x} règle ça, {y} non.'], ['caractere', 'Tu l’as rencontré, {x}. « {mot} », c’est ce qu’on cherche ici.'],
  ];
  // Ce qu'on voit pendant qu'il répond, selon le ton de la réponse
  const GESTES = [
    ['Il répond sans hésiter.', 'Il te regarde dans les yeux.', 'Il se redresse sur sa chaise.', 'Il hoche la tête avant même la fin de la question.', 'Il pose ses mains à plat sur la table.', 'Il sourit, puis il redevient sérieux.', 'Il laisse passer deux secondes, exprès.'],
    ['Il réfléchit un moment.', 'Il regarde le plafond.', 'Il joue avec son bracelet.', 'Il prend une gorgée d’eau.', 'Il hausse les épaules.', 'Il cherche ses mots.', 'Il jette un œil à ton adjoint.'],
    ['Il regarde le plancher.', 'Il croise les bras.', 'Il soupire.', 'Il regarde l’heure.', 'Sa jambe bouge sous la table.', 'Il répond trop vite.', 'Il rit, mais personne d’autre ne rit.'],
  ];
  // Un détail bien à lui, ajouté à une réponse sur deux : [condition, phrase]
  const COULEURS = [
    ['', '« À {ville}, il fallait déneiger la patinoire avant de jouer. »'], ['', '« Toute la rue de mon enfance, à {ville}, va regarder le repêchage. »'], ['', '« Mon premier entraîneur m’appelle encore tous les dimanches. »'], ['', '« J’ai gardé mes premiers patins. Ils sont dans mon sac. »'], ['', '« J’ai déménagé à {ville} à quinze ans. J’ai appris à faire mon lavage. »'], ['', '« Ma pension, à {ville}, c’est une deuxième famille. »'],
    ['', '« On faisait huit heures d’autobus pour jouer un match. »'], ['', '« Mon père conduisait la surfaceuse. J’avais la glace à moi le matin. »'], ['', '« J’ai deux petites sœurs. Elles ne me laissent rien passer. »'], ['ici', '« En {pj} matchs cette saison, j’en ai raté un seul pour un examen. »'],
    ['F', '« J’ai fini avec {pts} points. Il y en a dix que j’aurais dû avoir. »'], ['F', '« J’ai joué aux trois positions d’avant cette année. Ça ne me dérange pas. »'], ['F', '« Je regarde mes mises au jeu avant de regarder mes buts. »'],
    ['D', '« Un défenseur, on en parle juste quand il se trompe. »'], ['D', '« J’étais attaquant jusqu’à treize ans. Je pense encore un peu comme eux. »'], ['D', '« Mon partenaire a changé quatre fois cette saison. »'],
    ['G', '« J’ai choisi le filet parce que mon frère voulait tirer. »'], ['G', '« Je parle à mes poteaux. Oui, je sais. »'], ['G', '« Je peins mes masques moi-même. »'],
    ['europe', '« Chez nous, je jouais contre des hommes de trente ans. »'], ['europe', '« J’ai appris le français avec des bandes dessinées. »'], ['europe', '« Je n’ai jamais joué sur une petite glace avant cette semaine. »'], ['europe', '« Mes parents se lèvent la nuit pour suivre le repêchage. »'],
  ];
  return { GESTES, COULEURS, REPUTATION, FAMILLES, QUESTIONS, APPRISES, CRAQUE, RELANCES, SUITES, NOTES, NOTE_APPRISE, NOTE_CRAQUE, MOTS, SOUPER, SOUPER_VRAI, SOUPER_FAUX, POUR };
})();
if (typeof module !== 'undefined') module.exports = Entrevues;
