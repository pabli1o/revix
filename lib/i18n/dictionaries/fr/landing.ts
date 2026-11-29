export const landing = {
  header: {
    connexion: "Connexion",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    navComment: "Comment ça marche",
    navFonctionnalites: "Fonctionnalités",
    navFaq: "FAQ",
    // One single CTA everywhere on the landing page (header menu, hero,
    // final block — see landing-page.tsx/landing-header.tsx) — a tester
    // found two buttons confusing (they led to the same place anyway) and
    // "plan" read as "pricing/subscription", not "study plan".
    cta: "Générer mes fiches",
  },
  hero: {
    badge: "Pour les étudiants",
    // `slogan` is the big <h1> (the product promise); titleBefore/
    // titleMiddle/titleAfter build the smaller subtitle right under it
    // (the goal) from 3 fixed pieces around 2 fixed numbers (see
    // components/marketing/landing-page.tsx) rather than one sentence
    // string, so the goal number can be highlighted — same word order
    // works across fr/en/es ("Passe de [6] à [14] de moyenne" / "Go from
    // [30%] to [70%] average"). The numbers themselves are static (no
    // counting animation — that caused a layout jump on load).
    slogan: "Tes fiches de révision en moins de 2 min",
    titleBefore: "Passe de",
    titleMiddle: "à",
    titleAfter: "de moyenne",
    // Tiny and discreet on purpose (see its text-[10px] class in
    // landing-page.tsx) — a tester read the old longer wording ("les
    // résultats dépendent de ton travail") as discouraging right under the
    // headline promise. Just names the "6 to 14" as an example, nothing
    // about the student's own effort.
    disclaimer: "Exemple d'objectif",
    subtitle: "Reviix calcule combien réviser pour atteindre ton objectif, et prépare tes fiches, ton planning et tes quiz.",
    cta: "Générer mes fiches",
    tagline: "Fiches • Planning avant examen • Quiz",
    // Discreet "scroll down" cue at the bottom of the first screen (see
    // landing-page.tsx's scroll-cue block) — the word, not just the
    // chevron, since a bare arrow can read as decorative rather than a cue.
    scrollCue: "Découvre",
  },
  // Decorative caption on the hero phone's slider preview (demo-screens.tsx's
  // DemoGradeSliderScreen) — shows the "6" starting point next to the real
  // slider's own "14" target, echoing the hero's "6 to 14" story.
  heroPhone: {
    fromCaption: (value: string) => `Départ : ${value}`,
  },
  // New section right after the hero, before "Comment ça marche" — insists
  // on the student's actual pain before pitching the product (see
  // landing-page.tsx). Every card is a plain observation, never phrased to
  // humiliate; no invented numbers, no fake urgency, no guaranteed-grade
  // promise anywhere in this block (see withReviixItems).
  painPoints: {
    title: "Tu te reconnais ?",
    cards: [
      "La veille de l'examen, tu rouvres ton cours et tu ne sais même pas par où commencer.",
      "Tu relis trois fois la même page et tu as l'impression de ne rien retenir.",
      "Tu as passé des heures à recopier ton cours, et le jour J, trou noir.",
      "Tu vois ta note sur la copie et tu te dis : pourtant, j'avais révisé.",
      "Il reste trois jours, dix chapitres, et aucun plan.",
      "Les autres ont l'air de tout comprendre. Toi, tu doutes.",
      "Le soir, tu culpabilises de ne pas avoir assez travaillé.",
      "Ta moyenne stagne, et tu ne sais plus quoi changer.",
      "Tu as peur de décevoir, de rater ton année, de fermer des portes pour la suite.",
      "Toi aussi, tu passes des heures à réviser sans avoir de bonnes notes.",
      "Tu révises beaucoup, mais ça ne se voit pas sur tes copies.",
      "Tu passes ta soirée à recopier ton cours au lieu de l'apprendre.",
      "Tu as peur d'oublier la moitié du programme le jour de l'examen.",
      "Tu regardes ton planning et tu ne sais même pas par quoi commencer.",
      "Tu as l'impression de travailler plus que les autres, pour de moins bons résultats.",
      "Tu te couches tard, fatigué, avec le sentiment de ne pas en avoir fait assez.",
      "Tu stresses à chaque contrôle et tu redoutes le moment de rendre ta copie.",
    ],
    transition: "Le problème n'est pas toi. C'est la méthode. Personne ne t'a appris à réviser.",
    withReviixTitle: "Avec Reviix",
    withReviixItems: [
      "Tes fiches de révision en moins de 2 minutes.",
      "Un planning jusqu'à ton examen.",
      "Un quiz pour t'entraîner.",
      "Un objectif de note, avec le temps à y consacrer.",
    ],
    cta: "Générer mes fiches",
  },
  // A second, more structured pass over the same argument (pain on the
  // left, the matching Reviix feature on the right) — placed right after
  // painPoints, before "Comment ça marche". Never a result/grade promise,
  // only what the product actually does (mirrors withReviixItems above).
  avantApres: {
    title: "Avant / Avec Reviix",
    avantLabel: "Avant",
    apresLabel: "Avec Reviix",
    rows: [
      { avant: "Des heures à recopier ton cours", apres: "Tes fiches de révision en moins de 2 minutes" },
      { avant: "Aucun plan avant l'examen", apres: "Un planning jusqu'au jour J" },
      { avant: "Tu ne sais pas si tu as compris", apres: "Un quiz pour t'entraîner" },
      { avant: "Tu ne sais pas quel objectif viser", apres: "Un objectif de note, avec le temps à y consacrer" },
    ],
  },
  // Large standalone one-liners dropped between sections (see
  // landing-page.tsx) — never a statistic, never a guarantee, just a
  // direct, short reframe of the same argument.
  punchlines: {
    arreteDePerdreDesHeures: "Arrête de perdre des heures à faire tes fiches à la main. Ta fiche en moins de 2 minutes.",
    moinsDeTempsARecopier: "Moins de temps à recopier, plus de temps à retenir.",
  },
  howItWorks: {
    title: "Comment ça marche",
    steps: [
      { titre: "Dépose ton cours", description: "Une photo, un PDF ou un fichier Word — pas besoin de le retaper." },
      { titre: "Reçois tes fiches", description: "Une fiche claire et structurée, prête en quelques secondes." },
      { titre: "Révise avec ton planning", description: "Réparti automatiquement jusqu'à la date de ton examen." },
    ],
  },
  featureTabs: {
    title: "Une app, quatre outils",
    tabsAriaLabel: "Fonctionnalités",
    tabs: {
      fiches: {
        label: "Fiches",
        description:
          "Dépose un cours (PDF, photos ou Word), Reviix le transforme en fiche structurée : un plan, des sous-points, et un encart « À retenir ».",
      },
      examen: {
        label: "Examen",
        description:
          "Ajoute la date de ton examen et les chapitres concernés : Reviix sait combien de temps il te reste pour tout réviser.",
      },
      planning: {
        label: "Planning",
        description:
          "Un planning quotidien généré automatiquement, qui répartit ce qu'il reste à réviser jusqu'à la date de l'examen.",
      },
      quiz: {
        label: "Quiz",
        description: "Teste-toi avec des questions générées à partir de tes propres fiches, pas d'un contenu générique.",
      },
    },
  },
  benefits: {
    title: "Pourquoi Reviix",
    items: [
      {
        titre: "Fiches prêtes en quelques secondes",
        description: "Dépose ton cours, récupère une fiche structurée sans tout retaper.",
      },
      {
        titre: "Un planning qui suit ton examen",
        description: "Donne la date de ton examen, le planning répartit automatiquement ce qu'il reste à réviser.",
      },
      {
        titre: "Quiz à partir de tes propres fiches",
        description: "Teste-toi sur ce que tu as vraiment étudié, pas sur un contenu générique.",
      },
      {
        titre: "Rien n'est perdu par erreur",
        description: "Une fiche supprimée part dans la corbeille, jamais effacée sur un simple clic.",
      },
      {
        titre: "Pensé pour le téléphone",
        description: "Dépose un cours et révise une fiche entre deux cours, sur mobile comme sur tablette.",
      },
      {
        titre: "Des crédits simples à comprendre",
        description: "Un seul compteur par mois, affiché en crédits, sans surprise à la fin.",
      },
    ],
  },
  faq: {
    title: "Questions fréquentes",
    items: [
      {
        q: "Comment ça marche ?",
        a: "Tu déposes ton cours, Reviix génère une fiche de révision structurée en quelques secondes. Tu peux ensuite suivre un planning et t'entraîner avec des quiz construits à partir de cette fiche.",
      },
      {
        q: "Quels fichiers puis-je déposer ?",
        a: "Des photos de cours, des PDF, et des fichiers Word (.doc, .docx).",
      },
      {
        q: "C'est quoi les crédits ?",
        a: "Chaque génération de fiche ou de quiz consomme des crédits. Chaque offre donne un nombre de crédits par mois, qui ne se cumulent pas d'un mois à l'autre.",
      },
      {
        q: "Je peux résilier à tout moment ?",
        a: "Oui, en un clic depuis ton compte. L'accès reste actif jusqu'à la fin de la période déjà payée.",
      },
      {
        q: "Mes cours sont-ils privés ?",
        a: "Oui. Tes cours et tes fiches sont liés à ton compte et ne sont visibles par personne d'autre.",
      },
    ],
  },
  finalCta: {
    title: "Dans un mois, tu peux être au même endroit qu'aujourd'hui. Ou avoir changé ta façon de réviser.",
    button: "Générer mes fiches",
  },
  footer: {
    copyright: (year: number) => `© ${year} Reviix. Tous droits réservés.`,
  },
  demo: {
    ficheLabel: "Fiche de révision",
    ficheTitre: "Le cœur et la circulation sanguine",
    sections: [
      {
        titre: "Anatomie du cœur",
        sousPoints: [
          "Le cœur est un muscle creux, le **myocarde**, divisé en 4 cavités : 2 oreillettes et 2 ventricules.",
          "Les **valves cardiaques** empêchent le sang de revenir en arrière entre deux battements.",
        ],
      },
      {
        titre: "La circulation sanguine",
        sousPoints: [
          "La **grande circulation** envoie le sang oxygéné du cœur vers tous les organes.",
          "La **petite circulation** envoie le sang vers les poumons pour s'oxygéner.",
        ],
      },
    ],
    aRetenirLabel: "À retenir",
    aRetenirPoint: "**Systole** = contraction du cœur, **diastole** = relâchement.",
    examenLabel: "Tes examens",
    examenSubject1: "SVT — Anatomie",
    examenIn1: "Dans 12 jours",
    examenSubject2: "Histoire",
    examenIn2: "Dans 25 jours",
    planningLabel: "Aujourd'hui",
    planningTasks: ["Le cœur et la circulation", "Révolution française — partie 2", "Vocabulaire espagnol"],
    quizLabel: "Quiz — Anatomie",
    quizQuestion: "Quel rôle a la petite circulation ?",
    quizOptionCorrect: "Oxygéner le sang dans les poumons",
    quizOptionWrong: "Transporter le sang vers les muscles",
    floatingPlanningLabel: "Planning",
    floatingPlanningTask: "Le cœur — fait",
    floatingQuizLabel: "Quiz",
    floatingQuizQuestion: "Quel rôle a la petite circulation ?",
  },
};

export type LandingDict = typeof landing;
