/* Ce que les joueurs et toi vous dites en tête-à-tête : beaucoup de phrases, bâties sur de vrais faits,
   et une mémoire du club pour ne pas réentendre la même. Aucun accès à la page.
   Une phrase est un texte, ou une fonction des faits qui rend une chaîne vide quand le fait manque. */
const Repliques = (() => {
  const MEMOIRE = 150;
  // Son problème, dans ses mots. « tous » : bâti sur les faits, bon pour n'importe quel caractère.
  const LUI = {
    depart: {
      tous: [x => x.pj ? `${x.pj} matchs que j’y pense. Je veux partir.` : '', 'Ma demande tient toujours. J’attends des nouvelles.', x => x.rang > 20 ? `${x.rang}es au classement… Tu comprends que je veuille partir.` : ''],
      competiteur: ['Tu le sais : je veux partir. Je veux jouer pour gagner.', 'On perd notre temps tous les deux. Trouve-moi une équipe.', 'J’ai pas changé d’idée. Je change pas souvent d’idée.'],
      sensible: ['C’est pas facile à dire, mais je suis plus à ma place ici.', 'J’ai essayé, je te jure. J’ai besoin de partir.', 'Je dors mal depuis des semaines. Faut que ça change.'],
      veteran: ['On est deux adultes. Je veux finir ça ailleurs.', 'Je ferai pas de vagues. Mais je veux partir.', 'Il m’en reste pas cent, des saisons. Je veux bien les choisir.'],
      jeune: ['Je pense que ce serait mieux pour moi d’aller ailleurs.', 'Mon agent t’a parlé, non ? Je veux partir.', 'J’ai pas de chance ici. Ailleurs, peut-être que oui.'],
      egal: ['Tu le sais : je veux partir.', 'Rien contre toi. Je veux juste être échangé.', 'As-tu eu des appels à mon sujet ?'],
    },
    promesse: {
      tous: [x => x.gage?.type === 'role' && x.gage.joues ? `${x.gage.tenus} match${x.gage.tenus > 1 ? 's' : ''} sur ${x.gage.joues} avec le rôle promis. Je tiens les comptes.` : '', x => x.gage?.type === 'gagner' && x.gage.joues ? `${x.gage.tenus} victoire${x.gage.tenus > 1 ? 's' : ''} depuis ta promesse. Il en faut dix.` : '', x => x.gage?.type === 'contrat' ? `Il te reste ${x.gage.reste} match${x.gage.reste > 1 ? 's' : ''} pour mon contrat. Mon agent attend ton appel.` : '', 'J’ai rien dit aux autres. Mais je compte les matchs.', 'Tu m’as donné ta parole. Moi, je fais ma part.', 'Je suis patient. Pas éternel, mais patient.', 'Mon agent me demande où ça en est. Je lui dis d’attendre.', 'On s’est serré la main là-dessus. Pour moi, ça veut dire quelque chose.', 'Je t’ai pas mis de pression cette semaine. T’as remarqué ?'],
      competiteur: ['Tu m’as fait une promesse. Je compte les matchs.', 'Je fais ma part. Fais la tienne.', 'Une parole, pour moi, ça se tient.'],
      sensible: ['Je te fais confiance pour ce que tu m’as promis.', 'J’ai dit à ma famille que tu tiendrais parole.', 'J’essaie de pas trop y penser, mais j’y pense.'],
      veteran: ['On s’est entendus. Je te laisse faire.', 'J’ai connu des DG qui oublient vite. J’espère que t’en es pas un.', 'Je te relancerai pas aux deux jours. Tu sais ce que t’as dit.'],
      jeune: ['Ce que tu m’as promis, ça tient toujours, hein ?', 'Je travaille fort pour mériter ce que tu m’as promis !', 'Les gars me demandent si c’est vrai, ce que tu m’as dit.'],
      egal: ['On verra bien si tu tiens parole.', 'J’ai rien de neuf. J’attends de voir.', 'Ta promesse court encore. C’est tout ce que j’ai à dire.'],
    },
    role: {
      tous: [x => x.t && x.rival ? `Tu me fais jouer sur ${x.unite}. ${x.rival} joue avant moi, pis je pense pas qu’il le mérite plus.` : '', x => !x.t ? 'Je regarde les matchs d’en haut, en complet. C’est pas pour ça que je joue au hockey.' : '', x => x.min ? `${x.min} minutes par match. Je suis à peine réchauffé que c’est fini.` : '', x => x.stats && x.t ? `J’ai ${x.stats} sur ${x.unite}. Imagine avec plus de glace.` : '', x => x.ami ? `J’aime jouer avec ${x.ami}, mais on finit la soirée assis sur le banc.` : '', x => x.rival ? `Explique-moi ce que ${x.rival} fait de mieux que moi.` : '', 'Je suis le premier arrivé pis le dernier parti. J’aimerais que ça paraisse sur la feuille.', 'Je refroidis sur le banc. Quand mon tour arrive, j’ai plus de jambes.', 'Mets-moi une semaine à l’essai. Si ça marche pas, je dirai plus rien.', 'L’entraîneur me dit que je fais tout bien. Alors pourquoi je joue pas ?'],
      competiteur: ['Je suis pas venu ici pour réchauffer le banc.', 'Mets-moi dans la mêlée. Tu vas voir la différence.', 'En fin de match, je veux être sur la glace. Pas à côté.'],
      sensible: ['Je me demande si le coach me fait encore confiance.', 'Quand on m’appelle pas en troisième, ça me rentre dedans.', 'J’ose pas en parler au coach. Mais je voudrais jouer plus.'],
      veteran: ['J’ai encore du bon hockey dans le corps. Sers-toi-z-en.', 'Je sais lire une feuille de match. Je descends chaque mois.', 'Je suis pas fini. Mais un gars rouille, assis.'],
      jeune: ['Je veux juste avoir ma chance. Une vraie.', 'J’apprends plus en jouant qu’en regardant, non ?', 'Mon père m’appelle après les matchs. Il me demande pourquoi je joue pas.'],
      egal: ['J’aimerais jouer plus. C’est aussi simple que ça.', 'Le rôle que j’ai, c’est pas celui dont on avait parlé.', 'Je vaux plus que ça. Tu le sais aussi.'],
    },
    gagner: {
      tous: [x => `On est ${x.fiche}, ${x.rang}es au classement. Je vois pas où on s’en va.`, x => x.n5 === 5 && x.v5 <= 1 ? `${x.v5 ? 'Une victoire' : 'Aucune victoire'} dans les cinq derniers matchs. C’est long, une semaine de même.` : '', x => x.stats && !x.gardien ? `J’ai ${x.stats}. Je les échangerais tous contre une série de victoires.` : '', x => `${x.rang}es. Je regarde même plus le classement le matin.`, 'On commence nos matchs en dormant. Le temps qu’on se réveille, c’est déjà 2-0.', 'Le plan, je le comprends. C’est de l’appliquer pendant soixante minutes qui marche pas.', 'Les autres clubs ont plus peur de venir jouer ici. Ça, ça me dérange.', 'Après le deuxième but, on baisse la tête. Je le vois sur le banc.', 'Mon père m’appelle après chaque match. Il sait plus quoi dire.', 'On joue pour pas perdre. C’est pas pareil que jouer pour gagner.', 'J’ai regardé le calendrier. Ça devient pas plus facile.', 'On est meilleurs que ça. Le problème, c’est que je suis tanné de le dire.', 'Dans les partys de famille, on me parle de n’importe quoi, sauf de hockey.', 'Les journalistes me posent la même question tous les soirs. J’ai plus de réponse.', 'On a trois plans de match par semaine, pis on en suit pas un.', 'Il nous manque une étincelle. Je sais pas d’où elle va venir, mais pas de la vidéo.'],
      competiteur: ['Moi, je joue pas pour participer.', 'Perdre, ça me rend malade. Pis là, je suis malade souvent.', 'Y a des gars qui rient dans la chambre après une défaite. Pas moi.'],
      sensible: ['L’ambiance est lourde. On se parle presque plus dans l’autobus.', 'Je ramène les défaites chez nous. Ma famille le sent.', 'J’entends les huées, tu sais. Ça reste dans la tête.'],
      veteran: ['J’ai joué dans des bonnes équipes. Je sais ce qui manque ici.', 'À mon âge, une saison perdue, ça se reprend pas.', 'Il faut un coup de barre. Pas demain, là.'],
      jeune: ['C’est-tu toujours dur de même, dans la grande ligue ?', 'J’ai jamais perdu autant de ma vie. Je sais pas comment gérer ça.', 'Tout le monde a l’air découragé. Je sais plus qui regarder.'],
      egal: ['On perd trop. Je pense que tu le vois aussi.', 'Ça prend du renfort. Je t’apprends rien.', 'C’est plate, perdre. Y a pas grand-chose à ajouter.'],
    },
    contrat: {
      tous: [x => `Je suis à ${x.sal}, mon contrat finit cette année, pis personne m’en a glissé un mot.`, x => x.stats && !x.gardien ? `J’ai ${x.stats} et pas de contrat pour l’an prochain. C’est spécial.` : '', x => x.age >= 30 ? `J’ai ${x.age} ans. L’an prochain, je veux savoir où je me lève le matin.` : '', x => x.age <= 24 ? `J’ai ${x.age} ans, pis mon agent me parle juste de l’été qui vient.` : ''],
      competiteur: ['Paie-moi ce que je vaux, ou dis-moi que c’est non.', 'Je joue pour un contrat chaque soir. Fais que ça compte.', 'D’autres clubs vont appeler cet été. Tu le sais.'],
      sensible: ['On vient de s’acheter une maison ici. Je sais même pas si on reste.', 'Mes enfants me demandent si on déménage. J’ai rien à leur répondre.', 'J’essaie de penser au hockey, mais le contrat revient toujours.'],
      veteran: ['C’est peut-être mon dernier contrat. J’aimerais le signer ici.', 'Je demande pas la lune. Je demande une réponse.', 'J’ai vu des gars attendre jusqu’en juillet. Ça finit rarement bien.'],
      jeune: ['C’est mon premier vrai contrat. Je sais pas trop comment ça marche.', 'Mon agent dit d’attendre. Moi, je voudrais juste signer.', 'J’aimerais ça, rester ici longtemps.'],
      egal: ['Mon contrat achève. Il va falloir s’en parler.', 'As-tu un plan pour moi après cette saison ?', 'Je suis ouvert à rester. À toi de jouer.'],
    },
    panne: {
      tous: [x => x.stats && !x.gardien ? `J’ai ${x.stats}. Regarde pas la feuille, je la connais par cœur.` : '', x => x.gardien ? 'Je vois la rondelle en retard. Une demi-seconde, mais ça suffit.' : 'Mes tirs frappent des jambes, des poteaux, tout sauf le filet.', x => x.ami ? `${x.ami} me met la rondelle sur la palette, pis je fais rien avec.` : '', 'La rondelle roule jamais pour moi. J’ai arrêté de lui en vouloir.', x => x.gardien ? '' : 'Je serre trop mon bâton. Tout le monde me le dit, pis ça aide pas.', 'J’ai changé de bâton, de gants, de lacets. Il me reste à changer de tête.', x => x.gardien ? '' : 'Je refais mes présences dans mon lit. Je les rate là aussi.'],
      competiteur: ['Je joue mal. Pas besoin de me le dire.', 'J’ai cassé deux bâtons à l’entraînement. Ça a rien réglé.', 'Je me sors de là tout seul. Donne-moi le temps.'],
      sensible: ['Rien ne rentre. J’en dors mal.', 'J’ai peur de l’erreur, alors j’en fais plus.', 'Je lis ce qui s’écrit sur moi. Je devrais pas.'],
      veteran: ['Ça va revenir. J’en ai vu d’autres, mais là c’est long.', 'Les jambes sont là. C’est entre les deux oreilles que ça bloque.', 'J’ai changé de bâton, de lacets, de déjeuner. Rien à faire.'],
      jeune: ['Je sais plus trop quoi faire avec la rondelle.', 'Dans le junior, tout marchait. Ici, tout va trop vite.', 'Je veux tellement bien faire que je pense trop.'],
      egal: ['C’est un creux. Ça arrive.', 'Je fais les mêmes affaires qu’avant. Ça rentre pas, c’est tout.', 'Ça débloquera quand ça débloquera.'],
    },
    confiance: {
      tous: [x => x.stats && !x.gardien ? `J’ai ${x.stats}, pis j’ai l’impression que ça change rien. Personne me dit où je m’en vais.` : '', x => x.t ? `Je fais mon travail sur ${x.unite}, sans bruit. J’ai l’impression que personne le voit.` : '', x => x.pj >= 20 ? `${x.pj} matchs, pis c’est la première fois qu’on s’assoit ensemble.` : '', 'Ça fait un bout qu’on s’est pas parlé. Je commençais à me demander.', 'Je sais pas ce que t’attends de moi. Dis-le-moi, je vais le faire.', 'Je rentre, je joue, je m’en vais. J’ai l’impression que ça change rien pour personne.', 'Un bon mot de temps en temps, ça coûte pas cher sur la masse salariale.', 'Je lis ton nom dans le journal plus souvent que je te vois.', 'J’ai changé de casier. Personne s’en est rendu compte.'],
      competiteur: ['Si j’ai pas ma place dans tes plans, dis-le.', 'Je me bats chaque soir. J’aimerais savoir pour qui.', 'Le silence, je prends ça comme une réponse.'],
      sensible: ['J’ai l’impression d’être un numéro.', 'Je me sens tout seul ces temps-ci.', 'Quand tu passes dans le corridor, tu me regardes même pas.'],
      veteran: ['Dans mon temps, le DG descendait nous voir.', 'J’ai pas besoin de compliments. Juste de savoir où on en est.', 'Je me fais oublier tranquillement. Je connais le signe.'],
      jeune: ['Je sais pas si je fais les bonnes affaires. Personne me le dit.', 'J’ose pas déranger, mais je me pose des questions.', 'Est-ce que tu penses encore que j’ai de l’avenir ici ?'],
      egal: ['Ça pourrait aller mieux.', 'Je sais pas trop ce que t’attends de moi.', 'J’ai pas de nouvelles de vous autres. Bonnes ou mauvaises.'],
    },
    bien: {
      tous: [x => x.ami ? `Avec ${x.ami}, ça clique. On se trouve les yeux fermés.` : '', x => x.n5 === 5 && x.v5 >= 4 ? `${x.v5 === 5 ? 'Cinq' : 'Quatre'} victoires en cinq matchs. La musique est forte dans la chambre !` : '', x => x.stats && x.bon ? `J’ai ${x.stats} et je me sens bien. Touchons à rien.` : '', x => x.gardien ? 'Je vois la rondelle grosse comme un ballon ces temps-ci.' : '', x => x.gardien ? 'La défense me facilite la vie. Dis-leur merci de ma part.' : '', x => x.ami ? `${x.ami} me doit un souper. On avait gagé sur le dernier match.` : '', x => x.min >= 18 ? `${x.min} minutes par match, pis j’en prendrais encore.` : '', x => x.t ? `J’aime mon rôle sur ${x.unite}. Je sais ce que j’ai à faire.` : '', x => x.age >= 32 ? `À ${x.age} ans, je me réveille sans avoir mal. C’est déjà une victoire.` : '', x => x.age <= 21 ? `J’ai ${x.age} ans et je vis de mon hockey. Tu veux que je me plaigne de quoi ?` : '', 'Le café de l’aréna est mauvais. À part ça, tout va bien.', 'Le préposé à l’équipement m’a raconté ses histoires toute la semaine. Je suis bien ici.', 'Je me suis trouvé un bon resto à côté de l’aréna. La vie est belle.', 'Si tu cherches un problème, essaie le casier d’à côté.', x => x.rang <= 5 && x.pj >= 5 ? `${x.rang === 1 ? 'Premiers' : `${x.rang}es`} au classement. Je me lève de bonne humeur.` : ''],
      competiteur: ['Ça va. Mets-moi sur la glace, pis je m’occupe du reste.', 'Je suis bien, mais je serai content en juin. Pas avant.', 'Rien à redire. J’ai déjà hâte au prochain match.', 'J’ai battu tout le monde au ping-pong. Le reste suit.', 'Le vestiaire a faim. J’aime ça de même.', 'Demande-moi pas comment je vais. Demande-moi combien on va en gagner.'],
      sensible: ['Je suis bien ici. Merci de demander.', 'Les gars m’ont organisé un souper. Je me sens chez nous.', 'Ça fait du bien, de se faire demander comment ça va.', 'Ma mère vient voir le prochain match. J’ai hâte.', 'J’ai le goût de venir à l’aréna le matin. Ça veut tout dire.', 'Je me suis fait des vrais amis ici. C’est pas partout de même.', 'Je me sens écouté, ici. Ça change ma façon de jouer.', 'On a ri dans l’avion pendant deux heures. Un bon groupe, ça se sent.'],
      veteran: ['Tout est beau. Le groupe est bon.', 'Les jeunes me tiennent en forme. Dis-leur pas.', 'Le genou tient, le moral aussi. Je me plains pas.', 'J’ai vu des chambres malades. Celle-ci est en santé.', 'Je dors, je mange, je joue. À mon âge, c’est le bonheur.', 'Les jeunes m’appellent « monsieur ». Je fais semblant que ça me dérange.'],
      jeune: ['Ça va super bien ! J’apprends chaque jour.', 'Je me pince encore quand j’entre dans l’aréna.', 'J’ai gardé la rondelle de mon premier match sur ma table de chevet.', 'Un vétéran m’a payé à souper hier. Je fais partie de la gang !', 'Mes chums regardent tous les matchs. J’en reviens pas.', 'Des fois, j’ai peur de me réveiller. C’est tellement le fun.'],
      egal: ['Rien à dire. On continue.', 'Tout roule. T’avais besoin de quelque chose ?', 'Ça va. Je fais mes affaires.', 'Pas de drame, pas de nouvelles. C’est bon signe.', 'J’ai rien à demander. Profites-en, c’est rare.', 'Je joue, je rentre chez nous, je recommence. Ça me va.'],
    },
  };
  // On s'est déjà parlé du même problème, et il est encore là
  const REDITE = ['On s’en est déjà parlé. Rien n’a bougé depuis.', 'Tu te souviens de notre dernière conversation ? Je suis au même point.', x => `Le ${x.jour}, je t’ai dit la même chose. Je suis encore là à te le dire.`, 'Je vais me répéter, mais c’est parce que ça me dérange encore.', 'Encore moi, avec la même histoire. J’aimerais mieux en avoir une nouvelle.', x => x.echo?.e > 0 ? 'La dernière fois, ça m’avait fait du bien. Mais le problème est pas réglé.' : ''];
  // Ce que tu lui dis
  const MOI = {
    promesse: [x => `Tu vas jouer sur mes deux premi${x.def ? 'ères paires' : 'ers trios'}. À toi de garder ta place.`, 'Je te monte dans l’alignement. Huit matchs pour me donner raison.', 'Tu veux de la glace ? Tu vas en avoir. Sois prêt.', x => x.rival ? `Je te place devant ${x.rival}. Fais-moi pas mentir.` : ''],
    defi: ['Montre-moi que j’ai tort. La glace, ça se gagne.', 'Je veux te voir en colère à l’entraînement demain matin.', 'T’as le talent. Là, je veux voir le reste.', 'Rends-moi la décision impossible à prendre autrement.'],
    franc: ['Je te le dis en pleine face : pour le moment, ça reste comme ça.', 'Je pourrais te conter une belle histoire. J’aime mieux te dire non.', 'Rien ne change cette semaine. Je voulais que tu l’entendes de moi.', 'J’ai pas de bonne nouvelle pour toi. Mais j’ai pas de cachette non plus.'],
    renfort: ['Donne-moi 20 matchs. On va en gagner au moins 10.', 'Je suis tanné autant que toi. Dix victoires dans les vingt prochains, je m’y engage.', 'Je lâche pas cette saison. Dix victoires en vingt matchs. Tiens-moi à ça.', 'On vire ça de bord. Vingt matchs, dix victoires. T’as ma parole.'],
    prolonger: ['Je te propose un contrat d’ici 15 matchs. Tu as ma parole.', 'Je veux te garder. Mon offre arrive d’ici 15 matchs.', 'Dis à ton agent de garder son téléphone ouvert. D’ici 15 matchs, on se parle de chiffres.', 'Tu ne te rendras pas à l’été sans nouvelles. Quinze matchs, maximum.'],
    ecoute: ['Vide ton sac. Je veux comprendre.', 'J’ai fermé mon téléphone. Prends ton temps.', 'Oublie que je suis le DG. Parle-moi.', 'Dis-moi ce que tu ne dirais pas devant les autres.'],
    confiance: ['Je crois en toi, dans les bonnes comme dans les mauvaises passes.', 'Je t’ai pas choisi pour deux bonnes semaines. Je t’ai choisi pour longtemps.', 'Si je devais recommencer mon équipe, tu serais encore dedans.', 'Je ne regarde pas juste la feuille de pointage. Je vois ce que tu fais.'],
    felicite: ['Je voulais te dire que j’apprécie ce que tu fais.', 'On ne te le dit pas assez : beau travail.', 'Les gens ne le voient pas toujours. Moi, oui.', x => x.stats && !x.gardien ? `${x.stats[0].toUpperCase()}${x.stats.slice(1)} : je les ai tous vus. Chapeau.` : '', 'Ton effort de cette semaine, je l’ai remarqué.'],
    meneur: ['Les gars te regardent. J’ai besoin que tu les tires vers le haut.', 'Dans la chambre, ta voix porte plus que la mienne.', 'Prends un gars sous ton aile cette semaine. N’importe lequel.', 'Quand ça va mal, je veux que ce soit toi qui te lèves.'],
    reste: ['Tu ne bouges pas. Je compte sur toi.', 'Les rumeurs, oublie ça. Tu es ici pour rester.', 'J’ai eu des appels pour toi. J’ai raccroché.', 'Défais tes valises. Tu restes avec nous.'],
    echange: ['Je veux que tu l’apprennes de moi : je regarde pour t’échanger.', 'Je vais être direct : ton nom circule, et c’est moi qui le fais circuler.', 'J’écoute les offres pour toi. Je voulais te le dire avant les journalistes.', 'Ça se peut que tu changes de club. Je te devais la vérité.'],
  };
  // Comment il le prend : bien, tiède, mal
  const ECHO = {
    competiteur: [['Parfait. Je vais te le prouver sur la glace.', 'Bon. Ça, c’est parler.', 'Garde un œil sur moi au prochain match.', 'C’est tout ce que je voulais entendre.'], ['Correct. On continue.', 'OK. On jugera aux résultats.', 'Mouais. On verra samedi.', 'Je prends note.'], ['J’en fais déjà assez. C’est tout ?', 'Garde tes discours pour les médias.', 'T’as rien compris à ce que je viens de dire.', 'Bon. J’ai un entraînement, moi.']],
    sensible: [['Merci. J’avais besoin de l’entendre.', 'Je vais mieux dormir à soir. Merci.', 'Tu sais pas à quel point ça me fait du bien.', 'Je sors d’ici plus léger que je suis entré.'], ['OK… merci d’avoir pris le temps.', 'C’est gentil. Je vais y réfléchir.', 'D’accord. On s’en reparlera peut-être.', 'Je vais essayer de voir ça du bon côté.'], ['Ah. Je pensais que tu me verrais autrement.', 'OK… Je vais y aller, moi.', 'J’aurais dû garder ça pour moi.', 'Ça fait mal à entendre, mettons.']],
    veteran: [['Ça, je respecte ça. Tu peux compter sur moi.', 'Bien dit. Je vais passer le mot aux gars.', 'Ça fait longtemps qu’un DG m’a parlé de même.', 'Entre toi pis moi, c’est ça qu’il fallait dire.'], ['C’est noté. On se comprend.', 'Correct. J’en ai entendu des pires.', 'On va laisser le temps faire son affaire.', 'Je t’écoute. Je hoche la tête. On verra.'], ['J’ai passé l’âge pour ça, tu penses pas ?', 'J’ai joué pour assez de DG pour voir venir ça.', 'Avec tout le respect, non.', 'Tu parles à un gars qui a vu neiger.']],
    jeune: [['Vraiment ? Tu le regretteras pas !', 'Wow, OK ! Merci ! Je retourne m’entraîner.', 'Ça me donne le goût de rechausser mes patins tout de suite !', 'Yes ! Euh… je veux dire, merci.'], ['OK, je vais faire de mon mieux.', 'D’accord. Je pense que je comprends.', 'OK. Je vais en parler avec les vétérans.', 'Merci, là. Je sais jamais trop quoi dire.'], ['Ah… OK. Je comprends.', 'J’ai-tu dit quelque chose de pas correct ?', 'OK. Je vais… je vais y aller.', 'C’est pas ce que j’espérais.']],
    egal: [['Bien reçu. J’apprécie.', 'Ça me va. Merci.', 'Bon, une bonne affaire de réglée.', 'C’est clair. J’aime ça quand c’est clair.'], ['C’est bon.', 'OK. Autre chose ?', 'Ça change pas grand-chose, mais merci.', 'Pas de problème.'], ['Comme tu veux.', 'Bof. OK.', 'Je m’attendais à mieux, mais bon.', 'C’est toi le DG.']],
  };
  // Des réactions propres à ta réponse, quand elle porte
  const PORTE = {
    promesse: [x => x.ami ? `Je m’ennuierai de ${x.ami}, mais pas du banc.` : '', 'Huit matchs. J’en demande pas plus pour te convaincre.'],
    renfort: ['Dix sur vingt. Je l’écris sur mon ruban de bâton.', 'Si tu y crois, je vais y croire aussi.'],
    prolonger: ['Je vais dire à mon agent de pas s’éloigner du téléphone.', 'Quinze matchs. Je peux vivre avec ça.'],
    ecoute: ['Juste de le dire, c’est déjà moins lourd.', 'T’as écouté jusqu’au bout. C’est rare.'],
    confiance: ['Je vais garder cette phrase-là pour les mauvais soirs.', 'OK. Je lâche pas.'],
    felicite: ['Tu viens de faire ma journée.', 'Ça se prend bien, un compliment, finalement.'],
    meneur: ['Je vais en emmener deux ou trois souper à soir.', 'Compte sur moi pour brasser la chambre un peu.'],
    defi: ['Demain matin, je suis le premier sur la glace.', 'T’aurais pas dû dire ça. Là, je suis réveillé.'],
  };
  // Et quand elle passe mal : il répond à ce que tu viens de dire
  const REFUS = {
    meneur: ['Demande ça à quelqu’un d’autre. J’en ai déjà assez sur les épaules.', 'Moi, parler devant le groupe ? Non, je suis pas à l’aise là-dedans.', 'Je suis pas un gars de discours. Laisse-moi juste jouer.', 'C’est beaucoup de pression, ça.', 'Un meneur, ça se nomme pas dans un bureau.'],
    defi: ['Mériter ma place ? Je la mérite depuis longtemps.', 'Me piquer, ça marche pas avec moi.', 'J’avais besoin d’un coup de main. Pas d’un coup de pied.', 'OK. Je pensais que je faisais déjà mes preuves.', 'Garde tes défis pour l’entraînement.'],
    franc: ['Donc on s’est assis ici pour rien.', 'Au moins, c’est clair. C’est pas ce que je voulais, mais c’est clair.', 'Rien ? Même pas un peu ?', 'OK. Je vais le dire à mon agent.', 'J’espérais mieux que ça de toi.'],
  };
  const ANNONCE = {
    echange: { competiteur: ['Correct. Envoie-moi dans une équipe qui gagne.', 'Tu vas le regretter la première fois qu’on va s’affronter.', 'Fais ça vite, d’abord.'], sensible: ['Ah… Je m’attendais pas à ça. Je me sentais chez nous ici.', 'Je sais pas quoi te dire. Il faut que j’appelle chez nous.', 'J’avais commencé à aimer la ville, en plus.'], veteran: ['Merci de me le dire en face. C’est rare.', 'C’est le métier. Laisse-moi juste le temps d’avertir ma famille.', 'J’ai déjà vécu ça. On s’habitue pas.'], jeune: ['J’ai-tu fait quelque chose de pas correct ?', 'Déjà ? Je pensais que j’étais dans vos plans…', 'OK… Est-ce que je joue quand même ce soir ?'], egal: ['C’est la business. Tiens-moi au courant.', 'Bon. Préviens-moi avant que ça sorte.', 'Je m’en doutais un peu.'] },
    reste: { competiteur: ['Bon. Asteure, bâtis-moi une équipe.', 'Tant mieux. J’ai pas fini ici.', 'Je bouge pas ? Alors on gagne.'], sensible: ['Ça me fait du bien d’entendre ça. Vraiment.', 'J’avais commencé à regarder les boîtes. Merci.', 'Je vais pouvoir arrêter de lire les rumeurs.'], veteran: ['Apprécié. Ma famille va être soulagée.', 'Bien. J’ai pas envie de réapprendre les noms de tout le monde.', 'Je vais prendre ta parole.'], jeune: ['Vraiment ? Merci ! Je vais te le remettre.', 'Je peux signer un bail, d’abord ?', 'Yes ! Je voulais tellement pas partir.'], egal: ['Parfait. On continue.', 'Bonne nouvelle. Merci.', 'OK. Une affaire de moins à penser.'] },
  };
  const TRAHI = ['Tu m’as déjà promis quelque chose. On verra.', 'Ta parole, je l’ai déjà achetée une fois.', 'J’aimerais te croire. Mais la dernière fois m’est restée en travers de la gorge.', 'Cette fois-ci, je vais attendre de le voir.'];

  const memoire = S => S.teams[S.me].dits ||= [];
  const melange = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return (n ^ (n >>> 16)) >>> 0; };
  /* Choisir une phrase que le club n'a pas entendue ; si tout a été dit, la plus ancienne.
     Sans hasard : la même tant que personne n'a parlé, pour ne pas changer sous les yeux du DG. */
  function choisir(S, p, x, sources) {
    const vus = S.teams[S.me].dits || [], graine = p.i * 977 + S.yr * 131 + (p.nCauses || 0) * 7919, l = [];
    for (const [famille, phrases] of sources) (phrases || []).forEach((t, k) => { const texte = typeof t === 'function' ? t(x) : t; if (texte) l.push({ cle: famille + k, texte, vu: vus.lastIndexOf(famille + k), o: melange(graine + l.length * 104729) }); });
    return l.sort((a, b) => a.vu - b.vu || a.o - b.o)[0];
  }
  const retenir = (S, ...l) => { const m = memoire(S); l.forEach(c => { if (c) m.push(c.cle); }); if (m.length > MEMOIRE) m.splice(0, m.length - MEMOIRE); };
  const sien = (S, p, x, cle, c) => choisir(S, p, x, x.echo && x.redite ? [['re', REDITE]] : [[`${cle}t`, LUI[cle].tous], [`${cle}${c[0]}`, LUI[cle][c]]]);
  const mien = (S, p, x, k) => choisir(S, p, x, [[`m${k}`, MOI[k]]]);
  const echo = (S, p, x, k, c, n) => choisir(S, p, x, n === 2 && REFUS[k] ? [[`r${k}`, REFUS[k]]] : [[`e${c[0]}${n}`, ECHO[c][n]], ...(n === 0 ? [[`p${k}`, PORTE[k]]] : [])]);
  const annonce = (S, p, x, k, c) => choisir(S, p, x, [[`a${k}${c[0]}`, ANNONCE[k][c]]]);
  const doute = (S, p, x) => choisir(S, p, x, [['tr', TRAHI]]);
  return { sien, mien, echo, annonce, doute, retenir, LUI, MOI, ECHO };
})();
if (typeof module !== 'undefined') module.exports = Repliques;
