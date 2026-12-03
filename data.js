/* Crisis Room — contenu des scénarios (tout est prédéfini, aucun appel à une IA).
   Format d'une réponse : { t: texte, q: qualité, f: drapeau?, why: explication, r: [plateforme, auteur, publication] }
   Qualités : best (excellent réflexe) · ok (acceptable) · bad (mauvaise idée) · worst (catastrophe)
   Drapeaux : censure · agressif · silence · facade — ils déclenchent des événements et orientent les fins.
   Plateformes : tiktok · insta · x · interne · presse
   {brand} et {tag} sont remplacés par la marque et le hashtag du scénario. */

window.CRISIS = (() => {
  // ------------------------------------------------------------ Événements (branches)
  const EVENTS = {
    censure: {
      title: "Effet Streisand",
      time: "Quelques heures plus tard",
      text: "Des internautes ont repéré ce que {brand} a tenté de faire disparaître. Les captures d’écran circulent plus vite que le contenu d’origine, avec un nouveau mot-clé : censure.",
      post: ["x", "@screenshot_police", "Ce que {brand} essaie d’effacer, on l’archive. Thread 🧵 {tag} #Censure"],
      question: "Les captures circulent partout. Que faites-vous ?",
      answers: [
        { t: "Reconnaître l’erreur, rétablir les contenus et répondre sur le fond", q: "ok", repair: "censure", why: "Admettre vite une maladresse limite les dégâts : vous cessez d’alimenter le soupçon et vous revenez au vrai sujet.", r: ["x", "@screenshot_police", "Bon… {brand} rétablit les commentaires et s’excuse. C’est un début."] },
        { t: "Désactiver les commentaires sur tous les comptes de la marque", q: "worst", f: "obstine", why: "Fermer la discussion confirme l’accusation de censure et déplace la colère vers d’autres plateformes, que vous ne contrôlez pas.", r: ["tiktok", "@decrypte.ta.pub", "{brand} a fermé les commentaires PARTOUT. Ils ont peur de quoi ? {tag}"] },
        { t: "Ne rien dire en espérant que ça passe", q: "bad", f: "silence", why: "Le sujet est désormais la censure elle-même : sans réponse, il grossit.", r: ["insta", "@actu.conso", "Toujours aucune explication de {brand} sur les contenus supprimés."] },
      ],
    },
    agressif: {
      title: "Le ton qui met le feu",
      time: "Le soir même",
      text: "Votre réponse a été capturée, sous-titrée et remixée. Des médias reprennent la séquence : on ne parle plus du problème de départ, mais de l’arrogance de {brand}.",
      post: ["presse", "Le Fil Conso", "« {brand} s’en prend à ses détracteurs » : la stratégie qui inquiète les communicants"],
      question: "La séquence tourne en boucle. Quelle est votre réaction ?",
      answers: [
        { t: "Présenter des excuses pour le ton employé, sans attaquer personne", q: "ok", repair: "agressif", why: "S’excuser pour la forme permet de revenir au fond. C’est inconfortable, mais c’est ce qui fait retomber la tension.", r: ["x", "@veille.marketing", "{brand} s’excuse pour son ton. Rare, et plutôt bien joué."] },
        { t: "Maintenir la ligne : il faut montrer de la fermeté", q: "worst", f: "obstine", why: "La fermeté face à des clients inquiets passe pour du mépris. Vous devenez le « méchant » de l’histoire.", r: ["tiktok", "@memes.marques", "{brand} en mode « on ne recule devant rien » 💀 {tag}"] },
        { t: "Faire publier un communiqué par la direction juridique", q: "bad", why: "Le langage juridique est froid et défensif : il répond à un risque de procès, pas à une perte de confiance.", r: ["insta", "@maman_en_colere", "Un communiqué d’avocats. On parle de nos enfants, pas d’un contrat."] },
      ],
    },
    silence: {
      title: "Le silence devient l’info",
      time: "Le lendemain matin",
      text: "Faute de réponse officielle, ce sont les autres qui racontent l’histoire. Un média titre sur le mutisme de {brand} et les mèmes « {brand} en mode avion » se multiplient.",
      post: ["tiktok", "@memes.marques", "POV : tu attends que {brand} réponde ✈️ {tag}"],
      question: "Tout le monde parle de votre silence. Que faites-vous ?",
      answers: [
        { t: "Publier un premier message honnête : « On a entendu, on vérifie, on revient vers vous à 18 h »", q: "ok", repair: "silence", why: "Un message d’attente sincère avec un rendez-vous précis vaut mieux qu’une réponse parfaite qui arrive trop tard.", r: ["x", "@veille.marketing", "{brand} sort enfin du silence et donne rendez-vous à 18 h. À suivre."] },
        { t: "Attendre encore : mieux vaut un seul message parfait", q: "bad", f: "silence", why: "Sur les réseaux, une heure est une éternité. Le « message parfait » arrivera quand plus personne n’attendra rien de vous.", r: ["presse", "Le Fil Conso", "Crise : pourquoi le silence de {brand} intrigue les experts"] },
        { t: "Publier un visuel inspirant sans parler de la polémique", q: "bad", f: "facade", why: "Faire comme si de rien n’était, c’est montrer que l’on n’écoute pas. Les commentaires sous le visuel le prouveront.", r: ["insta", "@etudiant.critique", "Ils postent un joli visuel comme si de rien n’était. Les commentaires sont un champ de bataille."] },
      ],
    },
    facade: {
      title: "Démasqués",
      time: "Deux jours plus tard",
      text: "Les internautes ont compris que le changement n’était qu’en surface. Une vidéo « avant / après » démonte la manœuvre de {brand} point par point.",
      post: ["tiktok", "@decrypte.ta.pub", "Ils ont changé l’emballage, pas le problème. Je vous montre. {tag}"],
      question: "La vidéo « avant / après » cartonne. Votre réponse ?",
      answers: [
        { t: "Admettre que ce n’était pas suffisant et détailler un vrai plan d’action", q: "ok", repair: "facade", why: "Reconnaître une réponse insuffisante et la remplacer par des actes concrets, c’est regagner un peu de crédibilité.", r: ["x", "@veille.marketing", "{brand} publie un plan d’action détaillé, avec un calendrier. Enfin du concret."] },
        { t: "Expliquer que les internautes ont mal interprété", q: "worst", f: "agressif", why: "Dire au public qu’il a « mal compris », c’est lui reprocher votre propre manque de clarté.", r: ["tiktok", "@decrypte.ta.pub", "« Vous avez mal compris. » Non, on a très bien compris. {tag}"] },
        { t: "Lancer une nouvelle opération pour faire diversion", q: "worst", f: "facade", why: "Une diversion grossière renforce l’idée que la marque cherche à manipuler son public.", r: ["insta", "@actu.conso", "Nouvelle opé de {brand} en pleine polémique. Diversion, vraiment ?"] },
      ],
    },
  };

  // ------------------------------------------------------------ Fins (communes, détaillées par scénario)
  const ENDINGS = [
    { id: "legende", tone: "pos", title: "Cas d’école", story: "Votre gestion de crise sera citée en cours de marketing. {detail} La polémique s’est transformée en preuve de sérieux.", lesson: "Une crise bien gérée peut renforcer une marque : réactivité, écoute, transparence et preuves concrètes." },
    { id: "remontada", tone: "pos", title: "La remontada", story: "Vous avez commis des erreurs, mais vous avez su les reconnaître à temps. {detail}", lesson: "Reconnaître une erreur rapidement coûte moins cher que de s’y enfermer." },
    { id: "maitrise", tone: "pos", title: "Crise maîtrisée", story: "Le bad buzz retombe en quelques jours. {detail}", lesson: "Des décisions cohérentes et une parole claire suffisent souvent à éteindre l’incendie." },
    { id: "fragile", tone: "mid", title: "Sortie de crise fragile", story: "Le sujet s’essouffle, mais rien n’est vraiment réglé. {detail}", lesson: "Sans actions visibles, une crise endormie peut se réveiller à la première occasion." },
    { id: "facade", tone: "neg", title: "Le ravalement de façade", story: "Vous avez changé l’apparence, pas le fond, et tout le monde l’a vu. {detail}", lesson: "Le public repère vite le marketing de façade : seules les preuves comptent." },
    { id: "oubli", tone: "neg", title: "Le silence qui coûte cher", story: "En ne disant rien, vous avez laissé les autres écrire votre histoire. {detail}", lesson: "En crise, le silence n’est jamais neutre : il est lu comme du mépris ou comme un aveu." },
    { id: "streisand", tone: "neg", title: "Effet Streisand", story: "En voulant faire disparaître les critiques, vous les avez rendues virales. {detail}", lesson: "Censurer une critique la rend plus visible : c’est l’effet Streisand." },
    { id: "tribunal", tone: "neg", title: "Le procès médiatique", story: "À force d’attaquer, la marque est devenue le méchant de l’histoire. {detail}", lesson: "Attaquer ses détracteurs déplace le débat… sur votre arrogance." },
    { id: "boycott", tone: "neg", title: "Boycott", story: "La confiance s’est effondrée. {detail}", lesson: "Une suite de mauvais choix transforme un bad buzz en crise durable." },
  ];

  // ------------------------------------------------------------ Scénarios
  const SCENARIOS = [
    {
      id: "sephora",
      brand: "Sephora",
      tag: "#SephoraKids",
      color: "#b04fe0",
      soft: "#f1e0fb",
      kicker: "Scénario 1 · Beauté",
      title: "Le scandale des skincare pour adolescentes",
      crisis: "Crise sanitaire et réputationnelle",
      pitch: "Une enquête TikTok accuse la marque de vendre des sérums trop puissants à des enfants de 12 ans.",
      viral: "Sephora préfère vendre des sérums à des enfants plutôt que de protéger leur peau.",
      context: [
        "Une créatrice beauté de 19 ans publie une enquête TikTok sur les routines skincare des jeunes filles de 12 à 14 ans.",
        "Dans plusieurs magasins, elle constate que de très jeunes adolescentes achètent des sérums exfoliants, des rétinoïdes et des produits conçus pour des peaux adultes.",
        "Des dermatologues reprennent la vidéo. Des parents témoignent que leurs filles ont développé des irritations après avoir suivi des routines vues sur TikTok.",
      ],
      mission: "Préparer la réponse officielle de la marque et piloter la crise sur 72 heures.",
      video: { handle: "@skinbylola", views: 2400000, caption: "J’ai 19 ans et je suis choquée de voir des filles de 12 ans utiliser des rétinoïdes." },
      timeline: [
        ["9 h 00", "La vidéo d’enquête atteint 500 000 vues."],
        ["11 h 00", "Une dermatologue explique les risques d’une mauvaise utilisation des actifs."],
        ["13 h 00", "Une mère publie la routine à 240 € de sa fille de 13 ans."],
        ["15 h 00", "Des internautes accusent la marque de profiter de l’engouement des ados."],
        ["18 h 00", "Le hashtag #SephoraKids devient viral."],
        ["J+1", "Des journalistes demandent une réaction officielle."],
      ],
      feed: [
        ["tiktok", "@skinbylola", "J’ai 19 ans et je suis choquée de voir des filles de 12 ans utiliser des rétinoïdes. Depuis quand une enfant a besoin d’une routine à 8 étapes ? #SephoraKids", "2,4 M vues"],
        ["x", "@dr.peau", "Rétinoïdes et acides exfoliants ne sont pas adaptés à une peau de 12 ans sans avis médical. Je vous explique ⬇️", "38 k"],
        ["insta", "@maman_en_colere", "Ma fille de 13 ans a dépensé toutes ses économies dans des produits qu’elle pensait adaptés à son âge. Qui est censé la conseiller quand elle entre dans vos magasins ?", "18 k commentaires"],
        ["insta", "@lea.skin", "Vous avez des vendeurs qui conseillent des filles de 13 ans comme si elles avaient 35 ans. Il y a un problème.", "9 k"],
        ["presse", "Le Fil Conso", "#SephoraKids : la skincare des 12-14 ans inquiète les dermatologues", ""],
      ],
      twist: {
        title: "Deuxième vague",
        text: "Une ancienne vendeuse témoigne publiquement : elle affirme avoir reçu des objectifs de vente sur des produits skincare très populaires auprès des mineures.",
        post: ["tiktok", "@ex.conseillere", "J’ai travaillé 3 ans en magasin. On avait des objectifs sur ces sérums, et personne ne nous a jamais parlé de l’âge des clientes. #SephoraKids", "1,1 M vues"],
      },
      questions: [
        { time: "Jour 1 · 18 h 30", q: "Quelle doit être la toute première réaction de Sephora face à la viralité de l’enquête ?", a: [
          { t: "Supprimer les commentaires négatifs sous ses publications", q: "worst", f: "censure", why: "Supprimer des critiques visibles par tous garantit que des captures d’écran circulent… et que l’on vous accuse de censure.", r: ["tiktok", "@skinbylola", "Ils suppriment nos commentaires au lieu de répondre. On a les captures 📸 #SephoraKids"] },
          { t: "Analyser les faits et activer immédiatement une cellule de crise", q: "best", why: "Bon réflexe : avant de parler, on rassemble les faits et on réunit juridique, communication, produit et service client. On décide aussi qui prend la parole.", r: ["interne", "Cellule de crise", "Cellule activée. Point toutes les 2 h : faits vérifiés, porte-parole désigné, veille des réseaux en continu."] },
          { t: "Publier une promotion pour détourner l’attention", q: "bad", f: "facade", why: "Une promotion en pleine polémique sur des enfants paraît cynique : elle confirme l’accusation de « faire du chiffre ».", r: ["insta", "@maman_en_colere", "−20 % sur les sérums ce soir. Vraiment ? C’est ça, votre réponse ?"] },
          { t: "Attendre que la polémique retombe", q: "bad", f: "silence", why: "Sur les réseaux, le silence passe pour du mépris ou un aveu. D’autres racontent l’histoire à votre place.", r: ["x", "@actu.beaute", "Toujours aucune réaction de Sephora, 12 h après le début de #SephoraKids."] },
        ] },
        { time: "Jour 1 · 19 h 00", q: "Quel est le principal risque réputationnel pour Sephora ?", a: [
          { t: "Une baisse de fréquentation des magasins uniquement", q: "bad", why: "La fréquentation est une conséquence, pas le cœur du risque. Le mot « uniquement » doit vous alerter.", r: ["interne", "Cellule de crise", "On prépare un plan pour relancer le trafic en magasin… mais personne ne parle encore aux parents."] },
          { t: "Une perte de confiance des parents et des jeunes consommateurs", q: "best", why: "Pour une marque beauté, la confiance passe avant tout. Si les parents doutent, ils éloignent leurs enfants de la marque, et pour longtemps.", r: ["interne", "Cellule de crise", "Priorité validée : regagner la confiance des parents. Le message leur sera adressé directement."] },
          { t: "Une baisse de popularité auprès des influenceurs mode uniquement", q: "bad", why: "Les influenceurs amplifient la crise, mais ce sont les familles qui achètent et qui jugent.", r: ["interne", "Cellule de crise", "On liste les influenceurs à rassurer… pendant que les parents s’organisent en groupes Facebook."] },
          { t: "Une diminution du nombre de références en rayon", q: "bad", why: "C’est une question logistique. Le problème posé est un problème de confiance et de responsabilité.", r: ["interne", "Cellule de crise", "Réunion sur les références en rayon. Pendant ce temps, #SephoraKids gagne 40 000 posts."] },
        ] },
        { time: "Jour 2 · 9 h 00", q: "Une dermatologue reconnue critique publiquement la marque. Quelle réaction adopter ?", a: [
          { t: "Lui demander de supprimer sa vidéo", q: "worst", f: "censure", why: "Demander à une experte de se taire, c’est lui offrir une deuxième vidéo, encore plus virale.", r: ["tiktok", "@dr.peau", "Sephora m’a demandé de supprimer ma vidéo. Je préfère vous la remontrer. #SephoraKids"] },
          { t: "L’ignorer, elle ne représente pas les clients", q: "bad", f: "silence", why: "Les experts sont des prescripteurs : les parents les écoutent davantage que la marque.", r: ["x", "@dr.peau", "Aucune réponse de Sephora. Je continue d’informer les parents, avec ou sans eux."] },
          { t: "Engager un échange professionnel et prendre en compte ses observations", q: "best", why: "Transformer une critique d’experte en dialogue, c’est gagner une alliée crédible et des conseils concrets.", r: ["x", "@dr.peau", "Échange constructif avec les équipes de Sephora ce matin. Je vous en dis plus bientôt."] },
          { t: "Publier une réponse agressive pour défendre les produits", q: "worst", f: "agressif", why: "Attaquer une professionnelle de santé sur un sujet qui concerne des enfants : c’est perdu d’avance.", r: ["presse", "Le Fil Conso", "Sephora s’en prend à une dermatologue : la séquence qui choque"] },
        ] },
        { time: "Jour 2 · 11 h 00", q: "Des parents accusent Sephora de mettre en danger leurs enfants. Quel ton adopter dans la réponse officielle ?", a: [
          { t: "Défensif et juridique", q: "bad", why: "Le ton juridique protège l’entreprise, mais il glace les parents : ils veulent être entendus, pas réfutés.", r: ["insta", "@maman_en_colere", "« Nos produits respectent la réglementation. » Merci, ça ne répond à rien."] },
          { t: "Humoristique pour dédramatiser", q: "worst", why: "L’humour sur un sujet de santé des enfants est perçu comme du mépris. Le mème se retournera contre vous.", r: ["tiktok", "@memes.marques", "Sephora qui fait de l’humour pendant que des ados ont la peau brûlée 💀 #SephoraKids"] },
          { t: "Empathique, responsable et transparent", q: "best", why: "C’est la base de la communication de crise : reconnaître l’inquiétude, assumer sa part, dire ce que l’on fait.", r: ["insta", "@maman_en_colere", "Le message de Sephora est enfin humain. On attend les actes, mais c’est un début."] },
          { t: "Commercial, pour rassurer sur la qualité des produits", q: "bad", f: "facade", why: "La qualité n’est pas la question : c’est l’usage par des enfants. Un ton publicitaire paraît hors sujet.", r: ["x", "@actu.beaute", "Le communiqué de Sephora ressemble à une pub. Les parents ne sont pas convaincus."] },
        ] },
        { time: "Jour 2 · 14 h 00", q: "Certains vendeurs recommandent des actifs puissants à des adolescentes sans vérifier leur usage. Quelle action prioritaire mettre en place ?", a: [
          { t: "Former les équipes et renforcer les protocoles de conseil", q: "best", why: "On agit à la source du problème : le conseil en magasin. C’est concret, vérifiable et utile.", r: ["interne", "Direction magasins", "Module « conseil par âge » envoyé à toutes les équipes. Formation obligatoire cette semaine."] },
          { t: "Interdire tous les produits skincare aux moins de 18 ans, sans analyse", q: "bad", why: "Une mesure radicale et improvisée paraît paniquée. Elle pénalise aussi des produits adaptés aux ados.", r: ["x", "@lea.skin", "Donc maintenant on ne peut même plus acheter une crème hydratante à 16 ans ? N’importe quoi."] },
          { t: "Supprimer les comptes TikTok des vendeurs", q: "worst", f: "censure", why: "Faire taire ses salariés donne l’impression qu’ils ont des choses à cacher.", r: ["tiktok", "@ex.conseillere", "On nous demande de supprimer nos comptes. Ça ne vous paraît pas bizarre ? #SephoraKids"] },
          { t: "Ne communiquer que sur les produits les plus vendus", q: "bad", f: "facade", why: "Mettre en avant les best-sellers renforce l’idée que la marque ne pense qu’aux ventes.", r: ["insta", "@maman_en_colere", "Leur réponse : un carrousel des best-sellers. On n’a pas les mêmes priorités."] },
        ] },
        // la deuxième vague est insérée ici (après la question 5)
        { time: "Jour 3 · 10 h 00", q: "Un faux témoignage accusant Sephora de vendre des produits dangereux circule massivement. Que faire ?", a: [
          { t: "Le partager pour montrer que la marque est victime", q: "bad", why: "Jouer la victime pendant que des parents s’inquiètent paraît déplacé, et donne encore plus de visibilité au faux.", r: ["x", "@actu.beaute", "Sephora repartage une fake news… pour se plaindre. Stratégie étrange."] },
          { t: "Identifier les informations fausses et publier une clarification factuelle", q: "best", why: "On corrige les faux faits avec des preuves, calmement, sans nier les vrais problèmes.", r: ["insta", "@verif.info", "Vérifié : le témoignage viral est faux. Sephora a publié une mise au point factuelle et sourcée."] },
          { t: "Menacer immédiatement tous les internautes de poursuites", q: "worst", f: "agressif", why: "Menacer des milliers de personnes est disproportionné. La marque passe pour une entreprise qui intimide.", r: ["tiktok", "@decrypte.ta.pub", "Sephora menace de procès tous ceux qui partagent. Bon courage 😅 #SephoraKids"] },
          { t: "Ne jamais répondre aux fausses informations", q: "bad", f: "silence", why: "Une fausse information non corrigée devient une vérité pour beaucoup de gens.", r: ["insta", "@maman_en_colere", "Si c’était faux, ils l’auraient dit, non ?"] },
        ] },
        { time: "Jour 3 · 14 h 00", q: "Quel indicateur permet le mieux de mesurer l’évolution de la crise sur les réseaux sociaux ?", a: [
          { t: "Le nombre de nouveaux abonnés Instagram", q: "bad", why: "Les abonnés mesurent la popularité, pas la crise. On peut gagner des abonnés en pleine polémique.", r: ["interne", "Social media", "+2 000 abonnés aujourd’hui ! (dont une bonne partie venue critiquer…)"] },
          { t: "Le nombre de produits vendus pendant la journée", q: "bad", why: "Les ventes réagissent tard. Quand elles baissent, la crise est déjà installée.", r: ["interne", "Social media", "Ventes stables aujourd’hui. On ne voit pas encore ce qui arrive."] },
          { t: "Le volume de mentions négatives, leur tonalité et leur évolution", q: "best", why: "C’est le social listening : on suit combien on parle de vous, comment, et si cela s’améliore.", r: ["interne", "Social media", "Tableau de bord en place : mentions négatives −18 % depuis ce matin, tonalité en amélioration."] },
          { t: "Le nombre de publications de la marque", q: "bad", why: "Publier beaucoup ne dit rien de ce que pense le public.", r: ["interne", "Social media", "On a publié 12 fois aujourd’hui. Aucune idée de l’effet produit."] },
        ] },
        { time: "Jour 4 · 9 h 00", q: "Une fuite interne semble confirmer que des objectifs de vente ont été privilégiés. Quelle est la meilleure démarche ?", a: [
          { t: "Nier immédiatement toute responsabilité", q: "worst", why: "Nier avant de vérifier est un pari risqué : si la fuite est vraie, vous perdez toute crédibilité.", r: ["presse", "Le Fil Conso", "Fuite interne : Sephora dément… avant même d’avoir vérifié"] },
          { t: "Accuser l’employé d’avoir divulgué des informations confidentielles", q: "worst", f: "agressif", why: "Attaquer le lanceur d’alerte détourne l’attention de la question de fond et choque l’opinion.", r: ["tiktok", "@ex.conseillere", "Ils s’en prennent à celui qui a parlé au lieu de régler le problème. #SephoraKids"] },
          { t: "Vérifier la fuite, mener un audit interne et communiquer sur les mesures correctives", q: "best", why: "Vérifier, corriger, puis rendre compte : c’est ce qui permet de reconstruire la confiance.", r: ["presse", "Le Fil Conso", "Sephora annonce un audit indépendant de ses objectifs commerciaux"] },
          { t: "Supprimer les gammes concernées sans explication", q: "bad", f: "facade", why: "Une décision brutale et non expliquée semble avouer une faute sans montrer de vraie remise en question.", r: ["insta", "@lea.skin", "Les produits ont disparu des rayons du jour au lendemain. Aucune explication. Bizarre."] },
        ] },
        { time: "Semaine 2", q: "Quel type de campagne serait le plus pertinent après la crise ?", a: [
          { t: "Une campagne avec des influenceuses beauté très populaires", q: "bad", why: "Ce sont justement les routines d’influenceuses qui sont en cause : le message serait incohérent.", r: ["x", "@dr.peau", "Une campagne avec des influenceuses… sur le sujet qui pose problème. Vraiment ?"] },
          { t: "Une campagne pédagogique construite avec des professionnels de santé indépendants", q: "best", why: "Les experts indépendants apportent la crédibilité qui manque à la marque. On informe au lieu de vendre.", r: ["insta", "@dr.peau", "Fière d’avoir participé au guide « Ma peau à mon âge ». Enfin de la vraie prévention."] },
          { t: "Une campagne promotionnelle sur les sérums", q: "worst", f: "facade", why: "Promouvoir le produit au cœur du scandale montre qu’on n’a rien compris.", r: ["tiktok", "@skinbylola", "Ils font une promo sur les sérums. Je n’ai plus de mots. #SephoraKids"] },
          { t: "Une campagne humoristique sur les routines skincare des adolescentes", q: "bad", why: "L’humour ne passe pas quand la santé d’enfants est en jeu, même après la crise.", r: ["insta", "@maman_en_colere", "Rire des routines de nos filles, quelle bonne idée…"] },
        ] },
        { time: "Mois 2", q: "Comment Sephora peut-elle durablement restaurer la confiance ?", a: [
          { t: "En publiant régulièrement des excuses", q: "bad", why: "Des excuses répétées sans actions finissent par sonner creux.", r: ["x", "@actu.beaute", "Troisième message d’excuses de Sephora ce mois-ci. Et concrètement ?"] },
          { t: "En changeant uniquement son slogan publicitaire", q: "bad", f: "facade", why: "Un nouveau slogan ne change rien en magasin. Le public le sait.", r: ["tiktok", "@decrypte.ta.pub", "Nouveau slogan, mêmes pratiques. Next. #SephoraKids"] },
          { t: "En mettant en place des engagements vérifiables, un suivi et une communication transparente", q: "best", why: "Des engagements mesurables et un suivi public : c’est la seule façon de prouver le changement dans la durée.", r: ["presse", "Le Fil Conso", "Sephora publie son premier rapport d’engagements sur le conseil aux mineurs"] },
          { t: "En attendant que les consommateurs oublient la polémique", q: "bad", f: "silence", why: "Internet n’oublie pas : la polémique ressortira à la prochaine occasion.", r: ["x", "@memes.marques", "Rappel annuel : #SephoraKids, et toujours aucune mesure."] },
        ] },
      ],
      twistAnswers: [
        { t: "Reconnaître les faits vérifiés et annoncer la révision des objectifs commerciaux", q: "best", why: "Assumer ce qui est vrai et corriger le système : c’est la seule réponse crédible à un témoignage interne.", r: ["presse", "Le Fil Conso", "Sephora reconnaît des objectifs « inadaptés » et revoit sa politique commerciale"] },
        { t: "Rappeler qu’elle ne fait plus partie de l’entreprise", q: "bad", why: "Discréditer la personne au lieu de répondre sur le fond donne l’impression d’esquiver.", r: ["tiktok", "@ex.conseillere", "« Elle ne fait plus partie de l’entreprise. » Et alors ? Ça change quoi aux faits ?"] },
        { t: "Engager une procédure contre elle pour diffamation", q: "worst", f: "agressif", why: "Poursuivre une ancienne salariée qui témoigne fait de la marque un « Goliath » face à « David ».", r: ["x", "@actu.beaute", "Sephora attaque une ex-vendeuse en justice. L’opinion bascule."] },
      ],
      endings: {
        legende: ["Sephora lance « Skin Kids » avec des dermatologues : la profession salue l’initiative", "Le programme de conseil par âge, co-construit avec des dermatologues indépendants, devient une référence du secteur."],
        remontada: ["Après un faux départ, Sephora reprend la main sur #SephoraKids", "Vos excuses sincères et la formation des conseillers ont convaincu une partie des parents de revenir."],
        maitrise: ["#SephoraKids : la marque rassure parents et dermatologues", "Les conseillers sont formés, un guide par âge est publié et les mentions négatives chutent de 70 %."],
        fragile: ["#SephoraKids : la polémique retombe, les questions restent", "Les parents restent méfiants et la moindre nouvelle vidéo pourrait relancer le hashtag."],
        facade: ["Sephora change ses étiquettes… mais pas ses pratiques, accusent des parents", "Une nouvelle enquête montre que les mêmes sérums sont toujours conseillés à des enfants de 12 ans."],
        oubli: ["Une semaine de silence : Sephora absente de sa propre crise", "Les dermatologues et les parents ont occupé tout l’espace, et le hashtag est devenu un format de vidéo à part entière."],
        streisand: ["Commentaires supprimés : #SephoraKids devient #SephoraCensure", "Les captures d’écran des commentaires effacés ont fait trois fois plus de vues que l’enquête de départ."],
        tribunal: ["Sephora contre les dermatologues : la stratégie qui choque", "Des associations de parents demandent des comptes et des élus évoquent une réglementation de la vente aux mineurs."],
        boycott: ["Des parents appellent au boycott de Sephora", "Les familles se tournent vers les pharmacies et la marque perd la confiance de toute une génération de clientes."],
      },
    },

    {
      id: "mcdo",
      brand: "McDonald’s",
      tag: "#McDoNousPrendPourDesCons",
      color: "#e07a2e",
      soft: "#fde5d2",
      kicker: "Scénario 2 · Restauration",
      title: "« La vie étudiante, on connaît »",
      crisis: "Crise d’image et déconnexion générationnelle",
      pitch: "Un menu étudiant à 12,90 € et une étude Gen Z menée… sans un seul étudiant.",
      viral: "Ils ont fait une étude sur la Gen Z sans rencontrer un seul étudiant.",
      context: [
        "McDonald’s lance une campagne nationale pour les 18-25 ans avec le slogan « La vie étudiante, on connaît ».",
        "Le menu étudiant coûte 12,90 € : un burger, une petite frite et une boisson. La pub montre des étudiants qui révisent, sortent et commandent entre deux cours.",
        "Un étudiant publie une vidéo où il compare ce menu à un repas complet préparé chez lui pour moins de 4 €. Les internautes trouvent la campagne déconnectée de leurs difficultés financières.",
      ],
      mission: "Imaginer une offre réellement adaptée aux étudiants et organiser la reconquête de la Gen Z.",
      video: { handle: "@thomas_budget", views: 1800000, caption: "Voici mon repas à 3,80 € contre leur menu étudiant à 12,90 €." },
      timeline: [
        ["10 h 00", "Lancement de la campagne sur Instagram et TikTok."],
        ["11 h 30", "Un étudiant publie son comparatif de prix."],
        ["13 h 00", "Des étudiants partagent leurs budgets alimentaires mensuels."],
        ["15 h 00", "Des influenceurs dénoncent le décalage avec le pouvoir d’achat des jeunes."],
        ["17 h 00", "Le hashtag #McDoNousPrendPourDesCons circule massivement."],
        ["J+1", "Une fuite interne remet en cause toute la campagne."],
      ],
      feed: [
        ["tiktok", "@thomas_budget", "McDonald’s pense qu’on est riches parce qu’on a un MacBook pour les cours. Voici mon repas à 3,80 € contre leur menu étudiant à 12,90 €. #BudgetEtudiant", "1,8 M vues"],
        ["insta", "@etudiant_fauche", "12,90 € pour un menu étudiant ? À ce prix-là, je mange deux jours.", "24 k"],
        ["x", "@sarah.l3", "La vie étudiante, ils connaissent tellement qu’ils pensent qu’on mange au restaurant tous les midis.", "41 k"],
        ["insta", "@asso.bde", "Petit rappel : 1 étudiant sur 5 saute des repas faute d’argent. On en parle ?", "12 k"],
        ["presse", "Le Fil Conso", "Menu étudiant à 12,90 € : la campagne de McDonald’s fait polémique", ""],
      ],
      twist: {
        title: "Deuxième vague",
        text: "Un influenceur payé pour promouvoir le menu étudiant publie une vidéo : il explique qu’il ne l’a jamais réellement mangé.",
        post: ["tiktok", "@lifestyle.max", "Confession : on m’a payé pour dire que ce menu était « parfait pour les étudiants ». Je ne l’ai jamais goûté. #McDoNousPrendPourDesCons", "2,2 M vues"],
      },
      questions: [
        { time: "Jour 1 · 12 h 00", q: "Quelle est la première décision à prendre après la viralité de la vidéo de l’étudiant ?", a: [
          { t: "Supprimer la campagne immédiatement, sans analyse", q: "bad", why: "Retirer en panique, c’est admettre le problème sans le comprendre. Et la question du prix reste entière.", r: ["x", "@sarah.l3", "La campagne a disparu. Pas un mot. Ils pensent que ça suffit ?"] },
          { t: "Analyser les réactions et évaluer l’ampleur de la polémique", q: "best", why: "Comprendre avant d’agir : qui parle, de quoi, avec quelle force. C’est ce qui guidera la réponse.", r: ["interne", "Cellule de crise", "Analyse en cours : 82 % des mentions portent sur le prix et le décalage avec la vie étudiante."] },
          { t: "Répondre à l’étudiant en commentaire pour le contredire", q: "worst", f: "agressif", why: "Une marque géante qui contredit un étudiant fauché : la scène parfaite pour devenir le méchant.", r: ["tiktok", "@thomas_budget", "McDonald’s vient de me répondre que mon calcul est faux 😂 Je vous montre le ticket. #McDoNousPrendPourDesCons"] },
          { t: "Lancer une nouvelle campagne publicitaire", q: "bad", f: "facade", why: "Couvrir une pub critiquée par une autre pub, sans rien changer, sera vu comme une fuite en avant.", r: ["insta", "@etudiant_fauche", "Nouvelle pub, même menu à 12,90 €. Ils n’ont rien écouté."] },
        ] },
        { time: "Jour 1 · 14 h 00", q: "Quel est le véritable problème de communication de McDonald’s ?", a: [
          { t: "Le prix du burger uniquement", q: "bad", why: "Le prix compte, mais la colère vient du discours « on vous connaît » qui sonne faux.", r: ["interne", "Cellule de crise", "On étudie une baisse de 50 centimes… sans toucher au message."] },
          { t: "Le manque de visibilité de la campagne", q: "bad", why: "La campagne n’a jamais été aussi visible ! Le problème est ce qu’elle dit.", r: ["interne", "Cellule de crise", "Proposition : augmenter la visibilité. (Elle fait déjà 20 M de vues… négatives.)"] },
          { t: "Le décalage entre le discours de proximité et la réalité du pouvoir d’achat étudiant", q: "best", why: "C’est le cœur de la crise : promettre la proximité sans connaître la réalité de son public.", r: ["interne", "Cellule de crise", "Diagnostic partagé : on a parlé « à » des étudiants sans parler « avec » eux."] },
          { t: "Le choix des couleurs de la publicité", q: "bad", why: "Le visuel n’a rien à voir avec la polémique.", r: ["interne", "Cellule de crise", "Réunion sur la charte graphique… Les étudiants, eux, parlent de leur budget."] },
        ] },
        { time: "Jour 1 · 18 h 00", q: "Un influenceur affirme que McDonald’s ne comprend rien à la vie étudiante. Quelle réponse privilégier ?", a: [
          { t: "Lui proposer un partenariat rémunéré pour supprimer sa vidéo", q: "worst", f: "censure", why: "Acheter le silence d’un critique : s’il le révèle (et il le fera), c’est la fin.", r: ["tiktok", "@lifestyle.max", "On m’a proposé de l’argent pour supprimer ma vidéo. Je refuse, et je vous le dis. #McDoNousPrendPourDesCons"] },
          { t: "Reconnaître le décalage et ouvrir un dialogue avec les étudiants", q: "best", why: "Reconnaître un décalage n’est pas une faiblesse : c’est le premier pas pour se rapprocher de son public.", r: ["x", "@sarah.l3", "McDonald’s reconnaît le décalage et invite des étudiants à en parler. Je suis curieuse."] },
          { t: "Lui demander publiquement ses justificatifs de revenus", q: "worst", f: "agressif", why: "Exiger qu’un critique prouve sa pauvreté : c’est exactement le « mépris social » qu’on vous reproche.", r: ["presse", "Le Fil Conso", "McDonald’s demande à un influenceur de prouver ses revenus : malaise"] },
          { t: "Ne répondre qu’aux commentaires positifs", q: "bad", f: "silence", why: "Ignorer les critiques et ne remercier que les fans donne l’image d’une marque qui choisit ce qu’elle entend.", r: ["insta", "@etudiant_fauche", "Ils répondent avec des cœurs aux fans et ignorent tout le reste."] },
        ] },
        { time: "Jour 2 · 9 h 00", q: "La fuite révèle que les étudiants boursiers n’ont pas été consultés. Quel est le risque principal ?", a: [
          { t: "Une simple erreur de ciblage publicitaire", q: "bad", why: "Minimiser une erreur d’étude en « simple ciblage », c’est ne pas voir la dimension sociale de la crise.", r: ["interne", "Cellule de crise", "« Juste un souci de ciblage. » Le hashtag, lui, parle de mépris."] },
          { t: "Une accusation de mépris social et de manque de représentativité", q: "best", why: "Tester une offre étudiante sans étudiants modestes, c’est le cœur de l’accusation : vous ne connaissez pas ceux à qui vous parlez.", r: ["interne", "Cellule de crise", "Le risque est identifié : mépris social. On prépare une réponse qui assume ce point."] },
          { t: "Une baisse de la qualité des produits", q: "bad", why: "Personne ne parle de la qualité : la crise porte sur l’écoute et le prix.", r: ["interne", "Cellule de crise", "On vérifie la qualité des burgers… elle n’est pas en cause."] },
          { t: "Une crise logistique dans les restaurants", q: "bad", why: "Les restaurants fonctionnent. La crise est une crise d’image.", r: ["interne", "Cellule de crise", "Les restaurants tournent normalement. Le problème est ailleurs."] },
        ] },
        { time: "Jour 2 · 15 h 00", q: "Quel choix serait le plus pertinent pour corriger l’offre ?", a: [
          { t: "Réduire les portions pour conserver le prix", q: "worst", f: "facade", why: "La « réduflation » est vite repérée : les étudiants vont peser les frites, et filmer.", r: ["tiktok", "@thomas_budget", "Même prix, moins de frites. J’ai pesé. Merci McDo. #McDoNousPrendPourDesCons"] },
          { t: "Créer une nouvelle offre après consultation d’étudiants aux profils variés", q: "best", why: "Co-construire avec ceux qui sont concernés : c’est la réponse directe au reproche initial.", r: ["insta", "@asso.bde", "Notre BDE a été invité à co-construire la nouvelle offre étudiante. On vous tient au courant !"] },
          { t: "Augmenter le budget publicitaire", q: "bad", why: "Plus de pub pour une offre rejetée, c’est plus de visibilité pour la polémique.", r: ["x", "@sarah.l3", "On voit la pub partout maintenant. Le menu coûte toujours 12,90 €."] },
          { t: "Offrir des menus gratuits uniquement aux influenceurs", q: "bad", why: "Gâter les influenceurs pendant que les étudiants comptent leurs euros : le contraste est terrible.", r: ["insta", "@etudiant_fauche", "Les influenceurs ont des menus gratuits. Nous, on a des pâtes."] },
        ] },
        { time: "Jour 3 · 10 h 00", q: "Comment communiquer face aux accusations de déconnexion ?", a: [
          { t: "Affirmer que 12,90 € est un prix raisonnable pour tout le monde", q: "worst", why: "« Raisonnable pour tout le monde » nie la réalité des étudiants en difficulté.", r: ["x", "@sarah.l3", "« Prix raisonnable pour tout le monde. » Pas pour moi, visiblement."] },
          { t: "Expliquer que les étudiants peuvent toujours cuisiner chez eux", q: "worst", f: "agressif", why: "Renvoyer les étudiants à leurs casseroles, c’est leur donner raison… avec arrogance en prime.", r: ["tiktok", "@memes.marques", "McDo : « Vous n’avez qu’à cuisiner. » Ok, on le fait 👋 #McDoNousPrendPourDesCons"] },
          { t: "Reconnaître que la campagne n’a pas assez pris en compte la diversité des budgets étudiants", q: "best", why: "Une reconnaissance claire et précise désamorce l’accusation et ouvre la voie aux solutions.", r: ["insta", "@asso.bde", "Message honnête de McDonald’s. On jugera sur la nouvelle offre."] },
          { t: "Rappeler que McDonald’s est une entreprise commerciale", q: "bad", why: "C’est vrai, mais ça ne répond pas à la question. Le slogan promettait autre chose.", r: ["x", "@sarah.l3", "« Nous sommes une entreprise commerciale. » Alors arrêtez de dire que vous nous connaissez."] },
        ] },
        { time: "Jour 4 · 11 h 00", q: "Quel partenaire serait le plus crédible pour accompagner la reconstruction de l’image ?", a: [
          { t: "Une célébrité internationale sans lien avec les étudiants", q: "bad", why: "Encore plus loin de la vie étudiante : le décalage serait renforcé.", r: ["x", "@sarah.l3", "Une star qui gagne des millions pour parler de notre budget. Logique."] },
          { t: "Une agence de luxe", q: "worst", why: "Le luxe est l’opposé exact du message attendu. Effet désastreux garanti.", r: ["tiktok", "@memes.marques", "McDo engage une agence de luxe pour parler aux étudiants fauchés 💸"] },
          { t: "Des associations étudiantes et des représentants de différents profils étudiants", q: "best", why: "Les associations sont crédibles et connaissent le terrain. Elles apportent légitimité et idées concrètes.", r: ["insta", "@asso.bde", "Partenariat signé avec 12 associations étudiantes. On veut du concret, et on y veillera."] },
          { t: "Un influenceur lifestyle très éloigné de la vie étudiante", q: "bad", why: "Même erreur que la campagne de départ : quelqu’un qui ne vit pas ce que vivent les étudiants.", r: ["insta", "@etudiant_fauche", "Un influenceur en jet privé pour parler de nous. Encore."] },
        ] },
        { time: "Semaine 2", q: "La campagne est devenue virale pour de mauvaises raisons. Quel indicateur faut-il suivre en priorité ?", a: [
          { t: "Le nombre de vues publicitaires uniquement", q: "bad", why: "Des vues négatives restent des vues : cet indicateur vous dira que tout va bien.", r: ["interne", "Social media", "Record de vues ! (Oui, mais pour de mauvaises raisons.)"] },
          { t: "Le nombre de commentaires positifs uniquement", q: "bad", why: "Ne regarder que le positif, c’est se mentir sur l’état de la crise.", r: ["interne", "Social media", "On a 300 commentaires positifs. Et 42 000 négatifs qu’on ne compte pas."] },
          { t: "L’évolution du sentiment de marque et des conversations négatives", q: "best", why: "Le sentiment de marque dit si l’opinion change vraiment, au-delà du volume.", r: ["interne", "Social media", "Sentiment de marque : −62 → −35 en une semaine. On remonte."] },
          { t: "Le nombre de menus vendus le premier jour uniquement", q: "bad", why: "Un chiffre de vente d’un jour ne dit rien de l’image à moyen terme.", r: ["interne", "Social media", "Ventes du jour 1 correctes… avant le bad buzz."] },
        ] },
        { time: "Semaine 3", q: "La direction refuse de modifier le prix du menu. Quelle stratégie de communication est la plus pertinente ?", a: [
          { t: "Faire semblant d’avoir modifié l’offre", q: "worst", f: "facade", why: "Le mensonge sera découvert en un ticket de caisse. Et la crise reprendra deux fois plus fort.", r: ["tiktok", "@thomas_budget", "« Nouvelle offre » : même prix, même menu. Ils pensent qu’on ne sait pas lire. #McDoNousPrendPourDesCons"] },
          { t: "Présenter clairement les limites de l’offre et proposer d’autres mesures concrètes adaptées aux étudiants", q: "best", why: "Être honnête sur ce qu’on ne peut pas changer, et proposer autre chose de réel : c’est respecter son public.", r: ["insta", "@asso.bde", "Le menu ne baisse pas, mais carte étudiante −30 % et offre à 4,90 € le soir. C’est honnête."] },
          { t: "Accuser les internautes de ne pas comprendre les coûts", q: "worst", f: "agressif", why: "Faire la leçon à son public n’a jamais apaisé une crise.", r: ["x", "@sarah.l3", "Maintenant c’est NOTRE faute si on ne comprend pas leurs coûts ?"] },
          { t: "Arrêter toute communication pendant plusieurs semaines", q: "bad", f: "silence", why: "Disparaître laisse le terrain aux critiques, et la marque reste associée au hashtag.", r: ["x", "@memes.marques", "Jour 15 sans nouvelles de McDo. Ils sont partis réviser ?"] },
        ] },
        { time: "Mois 2", q: "Quelle démarche permettrait d’éviter une nouvelle crise similaire ?", a: [
          { t: "Tester les campagnes auprès de panels représentatifs et écouter les retours avant le lancement", q: "best", why: "Un panel représentatif aurait détecté le problème avant le lancement. C’est la leçon principale.", r: ["presse", "Le Fil Conso", "Après la crise, McDonald’s fait tester ses campagnes par des panels d’étudiants boursiers"] },
          { t: "Consulter uniquement les équipes marketing", q: "bad", why: "C’est exactement ce qui a causé la crise : rester entre soi.", r: ["interne", "Marketing", "Validation interne OK. (Comme la dernière fois.)"] },
          { t: "Faire valider les campagnes uniquement par les dirigeants", q: "bad", why: "Les dirigeants sont encore plus loin de la réalité étudiante.", r: ["interne", "Direction", "Validé en comité de direction. Moyenne d’âge : 54 ans."] },
          { t: "Augmenter systématiquement le budget influence", q: "bad", why: "L’influence amplifie un message, elle ne le rend pas juste.", r: ["interne", "Marketing", "Budget influence ×2. Le message, lui, n’a pas changé."] },
        ] },
      ],
      twistAnswers: [
        { t: "Reconnaître le problème, revoir la charte influence et donner la parole à de vrais étudiants", q: "best", why: "Assumer, corriger les règles et remplacer les discours payés par des témoignages réels : c’est la bonne direction.", r: ["insta", "@asso.bde", "McDonald’s revoit ses règles d’influence et invite de vrais étudiants. Bonne nouvelle."] },
        { t: "Retirer discrètement toutes les vidéos sponsorisées", q: "bad", f: "censure", why: "Faire disparaître les preuves sans explication alimente le soupçon de manipulation.", r: ["x", "@screenshot_police", "Toutes les vidéos sponsorisées ont disparu. On les a gardées. 👀"] },
        { t: "Rompre le contrat publiquement et accuser l’influenceur de trahison", q: "worst", f: "agressif", why: "Faire de l’influenceur le coupable, c’est oublier que la marque l’a payé pour dire quelque chose de faux.", r: ["tiktok", "@lifestyle.max", "Ils m’accusent de trahison… pour avoir dit la vérité. #McDoNousPrendPourDesCons"] },
      ],
      endings: {
        legende: ["Le menu étudiant co-créé par 500 étudiants fait un carton", "Le nouveau menu à petit prix, imaginé avec des associations étudiantes et des boursiers, devient la référence du secteur."],
        remontada: ["McDonald’s reconnaît son erreur et tend la main aux étudiants", "Votre mea culpa et l’ouverture d’un vrai dialogue ont transformé les critiques en curiosité."],
        maitrise: ["#McDoNousPrendPourDesCons s’essouffle : la marque a su écouter", "Une nouvelle offre est testée avec des panels représentatifs et le sentiment de marque remonte."],
        fragile: ["Menu étudiant : la polémique se tasse, la méfiance demeure", "Les étudiants continuent de comparer les prix, et la marque reste associée à la déconnexion."],
        facade: ["Portions réduites, même discours : McDonald’s épinglé une deuxième fois", "Les étudiants ont pesé les frites et comparé les menus : la vidéo fait 4 M de vues."],
        oubli: ["Silence radio chez McDonald’s pendant que les étudiants s’organisent", "Les étudiants partagent leurs recettes à 3 € et la marque devient le symbole de ce qu’il ne faut pas faire."],
        streisand: ["Vidéos retirées, influenceur payé : l’affaire prend une autre dimension", "La tentative de faire taire les critiques est devenue le cœur du scandale."],
        tribunal: ["McDonald’s accusé de mépris social", "Des syndicats étudiants appellent au boycott et le sujet arrive sur les plateaux télé."],
        boycott: ["Les étudiants tournent le dos à McDonald’s", "La fréquentation des 18-25 ans chute et la campagne est citée comme un contre-exemple."],
      },
    },

    {
      id: "starbucks",
      brand: "Starbucks",
      tag: "#MatchaGate",
      color: "#3f9b55",
      soft: "#dff3e3",
      kicker: "Scénario 3 · Boissons",
      title: "Le matcha qui n’en est presque pas",
      crisis: "Crise de transparence et de confiance produit",
      pitch: "Une experte révèle que le matcha latte est surtout… du sucre. À 7 € la boisson.",
      viral: "Vous ne buvez pas du matcha, vous buvez un dessert vert à 7 €.",
      context: [
        "Une créatrice spécialisée dans le matcha analyse la composition du matcha latte glacé de Starbucks.",
        "Elle découvre que la poudre contient une proportion importante de sucre et très peu de thé vert, loin de l’image d’un matcha japonais traditionnel.",
        "Elle prépare un vrai matcha devant la caméra et compare : les clients paient près de 7 € pour une préparation sucrée présentée comme une expérience matcha.",
      ],
      mission: "Concevoir une réponse publique, une campagne de transparence sur les ingrédients et une stratégie pour reconquérir les consommateurs.",
      video: { handle: "@matcha.expert", views: 3100000, caption: "Je vais vous montrer la différence entre un vrai matcha japonais et votre boisson préférée." },
      timeline: [
        ["8 h 00", "Une créatrice publie son analyse de composition."],
        ["10 h 00", "Des spécialistes du matcha japonais réagissent."],
        ["12 h 00", "Les consommateurs découvrent la composition de la poudre."],
        ["14 h 00", "Les vidéos comparatives se multiplient."],
        ["16 h 00", "Des clients demandent des explications à la marque."],
        ["J+1", "Les médias spécialisés en consommation reprennent le sujet."],
      ],
      feed: [
        ["tiktok", "@matcha.expert", "Je vais vous montrer la différence entre un véritable matcha japonais et votre boisson Starbucks préférée. Regardez la composition. #MatchaGate", "3,1 M vues"],
        ["insta", "@healthy_lifestyle", "Je pensais acheter une boisson au thé vert, pas une boisson sucrée dont je ne connaissais même pas la composition.", "27 k"],
        ["x", "@clara.latte", "Le pire, c’est qu’on a tous posté nos matcha à 7 € en pensant être des personnes healthy.", "52 k"],
        ["insta", "@yuki.tea", "Le matcha est une tradition de plusieurs siècles. Merci de ne pas en faire un sirop vert.", "19 k"],
        ["presse", "Le Fil Conso", "#MatchaGate : que contient vraiment le matcha latte de Starbucks ?", ""],
      ],
      twist: {
        title: "Deuxième vague",
        text: "Un ancien document marketing révèle que la marque connaissait le taux de sucre de sa poudre et avait choisi de ne pas le mettre en avant.",
        post: ["x", "@screenshot_police", "Document interne : « ne pas mettre en avant la teneur en sucre ». Ils savaient. #MatchaGate", "880 k"],
      },
      questions: [
        { time: "Jour 1 · 10 h 00", q: "Quelle est la première réaction stratégique à adopter après la vidéo de la créatrice ?", a: [
          { t: "Accuser la créatrice de chercher des vues", q: "worst", f: "agressif", why: "Attaquer la messagère au lieu de vérifier le message : vous lui offrez une deuxième vidéo virale.", r: ["tiktok", "@matcha.expert", "Starbucks dit que je cherche des vues. Ok, voilà la composition, encore une fois. #MatchaGate"] },
          { t: "Vérifier la composition du produit et préparer une réponse factuelle", q: "best", why: "D’abord les faits : la composition exacte, les fiches techniques. On répondra avec des preuves.", r: ["interne", "Cellule de crise", "Fiches techniques demandées au fournisseur. Réponse factuelle en préparation pour 16 h."] },
          { t: "Supprimer les publications qui mentionnent le matcha", q: "worst", f: "censure", why: "Effacer ses propres publications donne l’impression d’avoir quelque chose à cacher.", r: ["x", "@screenshot_police", "Starbucks supprime ses posts matcha. On a tout archivé. #MatchaGate"] },
          { t: "Changer immédiatement le nom de la boisson", q: "bad", f: "facade", why: "Renommer dans la précipitation ressemble à un aveu, sans rien expliquer.", r: ["insta", "@clara.latte", "Hier « matcha latte », aujourd’hui « green latte ». Et la composition, elle a changé ?"] },
        ] },
        { time: "Jour 1 · 12 h 00", q: "Quel est le principal problème de réputation pour Starbucks ?", a: [
          { t: "La couleur de la boisson", q: "bad", why: "La couleur n’est pas en cause : c’est l’écart entre ce qu’on croit boire et ce qu’on boit.", r: ["interne", "Cellule de crise", "On parle de la couleur… Le public, lui, parle de tromperie."] },
          { t: "Le manque de disponibilité du matcha", q: "bad", why: "La boisson est disponible. Le problème est ce qu’elle contient.", r: ["interne", "Cellule de crise", "Ruptures de stock ? Aucune. Mauvaise piste."] },
          { t: "Le décalage entre la perception du produit et sa composition réelle", q: "best", why: "C’est une crise de transparence : l’image « healthy et authentique » ne correspond pas à la recette.", r: ["interne", "Cellule de crise", "Diagnostic : l’image du produit promet plus que la recette. C’est là qu’il faut agir."] },
          { t: "Le prix des boissons chaudes uniquement", q: "bad", why: "Le prix aggrave la frustration, mais c’est la transparence qui est en jeu.", r: ["interne", "Cellule de crise", "Étude des prix lancée. Le hashtag, lui, parle de composition."] },
        ] },
        { time: "Jour 1 · 15 h 00", q: "Un spécialiste japonais du thé critique la communication de Starbucks. Quelle attitude adopter ?", a: [
          { t: "Le contredire publiquement", q: "worst", f: "agressif", why: "Contredire un expert d’une tradition culturelle sur son propre terrain : risque d’appropriation et d’arrogance.", r: ["presse", "Le Fil Conso", "Starbucks contredit un maître de thé japonais : la polémique prend une tournure culturelle"] },
          { t: "Reconnaître son expertise et engager un dialogue respectueux", q: "best", why: "Respecter l’expertise et la culture d’origine apaise et peut créer un partenariat crédible.", r: ["insta", "@yuki.tea", "J’ai échangé avec Starbucks. Ils ont écouté. On verra la suite, mais c’est respectueux."] },
          { t: "Lui proposer une rémunération pour qu’il retire sa critique", q: "worst", f: "censure", why: "Acheter le silence d’un expert : s’il en parle, et il le fera, c’est un scandale.", r: ["insta", "@yuki.tea", "On m’a proposé de l’argent pour retirer ma vidéo. Le matcha n’est pas à vendre."] },
          { t: "L’ignorer, il ne travaille pas pour Starbucks", q: "bad", f: "silence", why: "Les experts sont écoutés par les clients. Les ignorer, c’est leur laisser le dernier mot.", r: ["x", "@clara.latte", "Le spécialiste a posé des questions précises. Starbucks : rien."] },
        ] },
        { time: "Jour 2 · 9 h 00", q: "Des clients affirment se sentir trompés sur la composition. Quelle information communiquer en priorité ?", a: [
          { t: "Le nombre de boissons vendues chaque année", q: "bad", why: "Le succès commercial ne répond pas à la question « qu’est-ce que je bois ? ».", r: ["insta", "@healthy_lifestyle", "« Des millions de clients satisfaits. » Mais qu’est-ce qu’il y a DEDANS ?"] },
          { t: "L’histoire de Starbucks", q: "bad", why: "Raconter son histoire au lieu de répondre à une question précise paraît évasif.", r: ["x", "@clara.latte", "On a demandé la composition, ils nous racontent 1971 à Seattle."] },
          { t: "La composition exacte et les caractéristiques nutritionnelles du produit", q: "best", why: "La question est simple, la réponse doit l’être : ingrédients, quantité de sucre, part de matcha.", r: ["insta", "@healthy_lifestyle", "Starbucks a publié la composition complète. Au moins, maintenant on sait."] },
          { t: "Le nombre d’abonnés TikTok de la marque", q: "bad", why: "Hors sujet total : la popularité ne prouve rien sur le produit.", r: ["tiktok", "@memes.marques", "« On a 10 M d’abonnés. » Et ?"] },
        ] },
        { time: "Jour 2 · 14 h 00", q: "Une ancienne campagne présente la boisson comme inspirée de la tradition japonaise. Quelle action est la plus adaptée ?", a: [
          { t: "Supprimer discrètement la campagne sans explication", q: "worst", f: "censure", why: "Tout est déjà archivé. Une suppression discrète passe pour un aveu.", r: ["x", "@screenshot_police", "L’ancienne pub « tradition japonaise » vient de disparaître. Heureusement qu’on l’a gardée."] },
          { t: "Examiner les formulations publicitaires et corriger toute présentation trompeuse", q: "best", why: "Revoir ses messages et corriger ce qui induit en erreur : c’est la base de la transparence.", r: ["presse", "Le Fil Conso", "Starbucks révise ses publicités matcha après le #MatchaGate"] },
          { t: "Accuser les consommateurs de mal comprendre le produit", q: "worst", f: "agressif", why: "Si les clients ont mal compris, c’est que la communication était ambiguë.", r: ["tiktok", "@clara.latte", "Donc c’est NOUS qui avons mal compris leur pub « tradition japonaise » ? 🙃 #MatchaGate"] },
          { t: "Lancer une promotion sur le matcha", q: "bad", f: "facade", why: "Pousser les ventes du produit contesté au pire moment paraît cynique.", r: ["insta", "@healthy_lifestyle", "Promo sur le matcha en plein #MatchaGate. Audacieux."] },
        ] },
        // la deuxième vague est insérée ici
        { time: "Jour 3 · 10 h 00", q: "Quel serait le meilleur choix pour regagner la confiance des consommateurs ?", a: [
          { t: "Renommer le produit sans modifier les informations disponibles", q: "bad", f: "facade", why: "Un nouveau nom ne répond à aucune question sur la composition.", r: ["tiktok", "@decrypte.ta.pub", "Nouveau nom, même poudre sucrée. Je vous montre. #MatchaGate"] },
          { t: "Rendre les ingrédients plus transparents et clarifier la nature de la boisson", q: "best", why: "Dire clairement ce qu’est la boisson et ce qu’elle contient : le client choisit en connaissance de cause.", r: ["insta", "@clara.latte", "Composition affichée en magasin et sur l’appli. Enfin clair."] },
          { t: "Créer un challenge TikTok humoristique", q: "bad", why: "L’humour arrive trop tôt : les clients se sentent trompés, pas d’humeur à jouer.", r: ["tiktok", "@memes.marques", "Starbucks lance un challenge matcha… les réponses ne sont pas celles attendues 😬"] },
          { t: "Offrir une boisson gratuite aux influenceurs", q: "bad", why: "Acheter de la sympathie auprès d’influenceurs ne règle pas la question de la transparence.", r: ["insta", "@healthy_lifestyle", "Matcha gratuits pour les influenceurs. Et la composition pour nous ?"] },
        ] },
        { time: "Jour 4 · 9 h 00", q: "Quel risque supplémentaire Starbucks doit-il anticiper ?", a: [
          { t: "Une polémique culturelle autour de l’appropriation et de la représentation de la tradition japonaise", q: "best", why: "Bien vu : utiliser une tradition culturelle comme argument marketing expose à des accusations d’appropriation.", r: ["interne", "Cellule de crise", "Risque culturel identifié. On associe des experts japonais à notre communication."] },
          { t: "Une crise liée à la taille des gobelets uniquement", q: "bad", why: "Personne ne parle des gobelets. Le vrai risque à venir est culturel.", r: ["interne", "Cellule de crise", "On surveille les gobelets. La tribune d’experts japonais, elle, arrive."] },
          { t: "Une baisse des ventes de café classique uniquement", q: "bad", why: "Ce n’est pas le prochain risque probable.", r: ["interne", "Cellule de crise", "Ventes de café stables. Le sujet monte ailleurs."] },
          { t: "Une polémique sur les uniformes des salariés", q: "bad", why: "Aucun lien avec la crise en cours.", r: ["interne", "Cellule de crise", "Réunion uniformes. Le sujet culturel nous prend de court."] },
        ] },
        { time: "Semaine 2", q: "Quel indicateur est le plus pertinent pour évaluer la gestion de cette crise ?", a: [
          { t: "Le nombre de boissons vendues avant le bad buzz", q: "bad", why: "Un chiffre d’avant la crise ne dit rien de son évolution.", r: ["interne", "Social media", "On compare avec avant la crise… sans regarder maintenant."] },
          { t: "Le nombre de publications sponsorisées", q: "bad", why: "C’est un indicateur d’effort, pas de résultat.", r: ["interne", "Social media", "48 posts sponsorisés cette semaine. Effet ? Inconnu."] },
          { t: "L’évolution de la confiance des consommateurs et des mentions négatives", q: "best", why: "Confiance et mentions négatives : ce sont les deux indicateurs qui disent si la crise se résorbe.", r: ["interne", "Social media", "Mentions négatives −45 %, confiance mesurée en hausse dans le baromètre clients."] },
          { t: "Le nombre de magasins ouverts", q: "bad", why: "Les magasins sont ouverts. Ce n’est pas un indicateur de crise.", r: ["interne", "Social media", "Tous les magasins sont ouverts. Merci, mais ce n’était pas la question."] },
        ] },
        { time: "Semaine 3", q: "Un influenceur affirme que Starbucks a volontairement caché la teneur en sucre. Quelle réponse adopter ?", a: [
          { t: "Nier immédiatement sans vérifier les faits", q: "worst", why: "Nier sans vérifier, alors qu’un document interne circule déjà : la marque perd toute crédibilité.", r: ["x", "@screenshot_police", "Ils nient… alors que le document est public. #MatchaGate"] },
          { t: "Publier des données vérifiées sur la composition et expliquer les choix de présentation", q: "best", why: "Des faits vérifiés et une explication honnête des choix passés : c’est ce qui clôt un débat.", r: ["insta", "@clara.latte", "Starbucks publie les chiffres et explique ses choix. Pas parfait, mais transparent."] },
          { t: "Attaquer l’influenceur en justice sans autre démarche", q: "worst", f: "agressif", why: "Le procès sans explication donne l’image d’une marque qui veut faire taire.", r: ["presse", "Le Fil Conso", "Starbucks attaque un influenceur : l’effet boomerang"] },
          { t: "Ne répondre qu’aux clients qui apprécient la boisson", q: "bad", f: "silence", why: "Ne parler qu’aux fans, c’est ignorer ceux qui doutent, et ce sont eux qu’il faut convaincre.", r: ["x", "@clara.latte", "Ils likent les fans et ignorent toutes les questions."] },
        ] },
        { time: "Mois 2", q: "Quelle stratégie de long terme serait la plus cohérente ?", a: [
          { t: "Positionner clairement le produit comme une boisson gourmande et garantir une information transparente", q: "best", why: "Assumer ce qu’est vraiment le produit (une boisson gourmande) et le dire clairement : promesse et réalité se rejoignent.", r: ["presse", "Le Fil Conso", "Starbucks assume : « une boisson gourmande au matcha », composition à l’appui"] },
          { t: "Abandonner toute référence au matcha dans les campagnes", q: "bad", why: "Fuir le sujet ne reconstruit pas la confiance : la boisson existe toujours.", r: ["x", "@clara.latte", "Le mot « matcha » a disparu des pubs. Mais pas de la boisson."] },
          { t: "Multiplier les collaborations avec des influenceurs lifestyle", q: "bad", why: "L’influence lifestyle a nourri l’image « healthy » trompeuse. On répète l’erreur.", r: ["insta", "@healthy_lifestyle", "Encore des influenceurs healthy pour une boisson sucrée…"] },
          { t: "Baisser le prix sans changer la communication", q: "bad", f: "facade", why: "Le problème n’était pas que le prix : moins cher mais toujours flou reste flou.", r: ["tiktok", "@decrypte.ta.pub", "Le matcha passe à 5,90 €. La composition, toujours floue. #MatchaGate"] },
        ] },
      ],
      twistAnswers: [
        { t: "Assumer : publier la composition complète, expliquer le choix passé et annoncer un changement", q: "best", why: "Face à une preuve écrite, seule la transparence totale peut limiter les dégâts.", r: ["presse", "Le Fil Conso", "#MatchaGate : Starbucks assume et publie toutes ses compositions"] },
        { t: "Dire que l’information était disponible sur demande", q: "bad", why: "« Sur demande », c’est-à-dire cachée. L’argument sera moqué.", r: ["tiktok", "@memes.marques", "« L’info était disponible sur demande. » Comme le code de la Wi-Fi ? 😂"] },
        { t: "Contester l’authenticité du document sans vérifier", q: "worst", f: "agressif", why: "Si le document est vrai, vous avez menti en plus d’avoir caché.", r: ["x", "@screenshot_police", "Ils disent que le document est faux. Il porte leur logo et leur signature."] },
      ],
      endings: {
        legende: ["Starbucks publie la composition de toutes ses boissons : la transparence paie", "La nouvelle recette au vrai matcha, présentée avec des maîtres de thé japonais, est saluée par les spécialistes."],
        remontada: ["#MatchaGate : Starbucks assume et corrige", "Reconnaître que la boisson était avant tout gourmande a désamorcé les accusations de tromperie."],
        maitrise: ["Le #MatchaGate retombe : Starbucks joue la carte de la clarté", "Composition affichée, boisson présentée comme gourmande : les clients savent enfin ce qu’ils boivent."],
        fragile: ["Matcha : Starbucks s’en sort, sans convaincre", "Les clients reviennent, mais le mot « matcha » sur le menu fait encore sourire sur les réseaux."],
        facade: ["Nouveau nom, même poudre : le matcha de Starbucks toujours épinglé", "Les créatrices spécialisées ont comparé les deux compositions : rien n’a changé."],
        oubli: ["#MatchaGate : Starbucks reste muet, les spécialistes parlent à sa place", "Les vidéos « vrai matcha contre dessert vert » se multiplient sans contradiction."],
        streisand: ["Starbucks efface ses anciennes pubs… que tout le monde avait archivées", "Les publicités supprimées circulent partout avec la mention « ce qu’ils veulent vous cacher »."],
        tribunal: ["Starbucks attaque ses critiques : le #MatchaGate devient une affaire culturelle", "Des spécialistes japonais dénoncent un manque de respect et les médias internationaux s’en emparent."],
        boycott: ["« Plus jamais » : les amateurs de matcha désertent Starbucks", "Les cafés indépendants récupèrent la clientèle et le #MatchaGate devient un cas d’école… négatif."],
      },
    },
  ];

  // ------------------------------------------------------------ Lexique (onglet « Comprendre »)
  const LEXIQUE = [
    ["Bad buzz", "Emballement négatif autour d’une marque, souvent parti d’une seule publication, qui se propage très vite sur les réseaux sociaux."],
    ["Cellule de crise", "Petite équipe réunie en urgence (communication, juridique, produit, direction) pour analyser les faits, décider et parler d’une seule voix."],
    ["Effet Streisand", "Tenter de cacher ou supprimer une information la rend encore plus visible. Le nom vient d’une chanteuse qui avait voulu faire retirer une photo de sa maison."],
    ["Social listening", "Écoute des réseaux sociaux : on mesure le volume de mentions, leur tonalité (positive, négative) et leur évolution dans le temps."],
    ["Sentiment de marque", "Ce que le public ressent envers une marque. C’est l’indicateur clé pour savoir si une crise se résorbe vraiment."],
    ["Prescripteur", "Personne dont l’avis influence les achats : dermatologue, expert, influenceur, association… En crise, ils comptent souvent plus que la marque elle-même."],
    ["Panel représentatif", "Groupe de personnes qui reflète la diversité du public visé (âges, revenus, profils). Le tester avant un lancement évite bien des crises."],
    ["Réduflation", "Réduire la quantité d’un produit sans baisser son prix. Facilement repérée… et très mal vécue par les clients."],
    ["Transparence", "Dire clairement ce qu’est un produit et ce qu’il contient. Une marque transparente perd parfois des clients, mais garde leur confiance."],
    ["Marketing de façade", "Changer l’apparence (nom, slogan, visuel) sans changer le fond. Le public le repère vite, et la crise repart."],
  ];

  const METIERS = [
    ["Chargé·e de communication", "Rédige les communiqués, prépare les prises de parole et choisit le bon ton."],
    ["Community manager", "Répond aux internautes, anime les réseaux et donne l’alerte quand un sujet monte."],
    ["Social media analyst", "Suit les indicateurs (mentions, sentiment, portée) et mesure l’effet de chaque décision."],
    ["Chef·fe de produit", "Connaît le produit par cœur : composition, prix, cible. Indispensable pour répondre avec des faits."],
    ["Chargé·e d’études marketing", "Organise les panels et les enquêtes qui permettent de comprendre vraiment son public."],
    ["Responsable des relations presse", "Fait le lien avec les journalistes et veille à ce que la version de la marque soit entendue."],
  ];

  return { SCENARIOS, EVENTS, ENDINGS, LEXIQUE, METIERS };
})();
