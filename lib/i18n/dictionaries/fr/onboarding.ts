import type { BlocageOption } from "@/lib/onboarding/qualification";

export const onboarding = {
  classe: {
    title: "Tu es en quelle classe ?",
    subtitle: "Pour adapter un peu l'expérience.",
    continuer: "Continuer",
    options: {
      college: { label: "Collège", description: "De la 6e à la 3e" },
      lycee: { label: "Lycée", description: "Seconde, Première, Terminale" },
      superieur: { label: "Supérieur", description: "Licence, BTS, prépa…" },
    },
  },
  niveau: {
    title: "Quel niveau ?",
    superieurPlaceholder: "Ex : Licence 2 Économie, BTS, prépa…",
    continuer: "Continuer",
    collegeNiveaux: ["6e", "5e", "4e", "3e"],
    lyceeNiveaux: ["Seconde", "Première", "Terminale"],
  },
  prenom: {
    title: "Comment on t'appelle ?",
    subtitle: "Ton prénom ou un pseudo, comme tu préfères.",
    placeholder: "Ex : Léa, ou un pseudo…",
    continuer: "Continuer",
  },
  /**
   * Every personalization screen, all asked right after signup and
   * BEFORE "moyenne actuelle"/"moyenne visée" — see wizard.tsx's
   * STEP_ORDER. The 2 moyenne screens are always last, right before the
   * analyzing animation. See lib/onboarding/qualification.ts for the
   * option keys; answers are echoed back honestly on the result screen
   * (moyenne.result.ceQueTuAsDit/commentReviixAide below), never fed
   * into the minutes/day calculation.
   *
   * This used to be 8 questions with 3 near-duplicate pairs (asking the
   * same thing twice in different words); one side of each pair was
   * removed (see qualification.ts's doc comment for which, and why).
   */
  blocages: {
    title: "Qu'est-ce qui te bloque le plus pour avoir de meilleures notes ?",
    subtitle: "Plusieurs réponses possibles.",
    continuer: "Continuer",
    options: {
      pas_de_depart: "Je ne sais pas par où commencer",
      procrastination: "Je remets tout à la veille",
      concentration: "Je n'arrive pas à me concentrer",
      comprehension: "Je ne comprends pas bien mes cours",
      methode: "Je n'ai pas de méthode pour réviser",
      stress: "Je stresse pendant les examens",
      temps: "Je n'ai pas assez de temps",
    } satisfies Record<BlocageOption, string>,
  },
  frequenceRevision: {
    title: "Quand révises-tu le plus souvent ?",
    continuer: "Continuer",
    options: {
      veille_examen: "La veille d'un examen",
      quelques_jours_avant: "Quelques jours avant",
      regulierement_semaine: "Régulièrement dans la semaine",
      revise_presque_pas: "Je ne révise presque pas",
    },
  },
  methodeActuelle: {
    title: "Comment révises-tu aujourd'hui ?",
    continuer: "Continuer",
    options: {
      relit_cours: "Je relis mes cours",
      recopie_ou_fiches_main: "Je recopie ou je fais des fiches à la main",
      videos_ou_applis: "J'utilise des vidéos ou des applis",
      ne_sait_pas_trop: "Je ne sais pas trop",
    },
  },
  delaiExamen: {
    title: "Combien de temps avant ton prochain examen important ?",
    continuer: "Continuer",
    options: {
      moins_une_semaine: "Moins d'une semaine",
      une_a_trois_semaines: "1 à 3 semaines",
      plus_un_mois: "Plus d'un mois",
      ne_sait_pas_encore: "Je ne sais pas encore",
    },
  },
  lieuRevision: {
    title: "Où révises-tu le plus souvent ?",
    continuer: "Continuer",
    options: {
      telephone: "Sur mon téléphone",
      ordinateur_tablette: "Sur mon ordinateur ou ma tablette",
      papier: "Sur papier",
    },
  },
  /** The "quelle est ta moyenne générale / que veux-tu atteindre ?"
   * screens — the LAST personalization screens, right before the
   * analyzing animation (see components/onboarding/wizard.tsx). No
   * rhythm question anymore (ASSUMED_DAYS_PER_WEEK), just a general
   * starting point and goal fed to lib/examen/goal-calc.ts's
   * computeGeneralStudyPlan. */
  moyenne: {
    actuelle: {
      title: "Quelle est ta moyenne générale ?",
      subtitle: "Une estimation suffit, tu pourras l'affiner plus tard.",
      continuer: "Continuer",
    },
    objectif: {
      title: "Quelle moyenne veux-tu atteindre ?",
      subtitle: "Fixe-toi un objectif réaliste, tu pourras le changer à tout moment.",
      valider: "Valider mon objectif",
    },
    analyzing: {
      title: "Analyse en cours…",
      step1: "Écart entre ta moyenne actuelle et ton objectif",
      step2: "Prise en compte de ton niveau d'études",
      step3: "Construction de ton rythme de révision",
    },
    result: {
      // Short intro line above the big number — see fr/examen.ts's
      // wizard.result.normalHeadline, which this mirrors (the numbers
      // render separately: minutes/day big, hours/week small underneath).
      headline: (from: string, to: string) => `Pour passer de ${from} à ${to} :`,
      disclaimer: "Estimation générale, on l'affinera avec tes examens.",
      // "Terminer" read like the end of a form, not what actually happens
      // next (the CTA always goes on to generate the first fiche — see
      // the brief's single "Générer mes fiches" CTA used everywhere else).
      finish: "Générer mes fiches",
      finishing: "Un instant…",
      // A non-subscriber's generation is free no longer (see
      // lib/subscription/gate.ts) — this CTA leads into the "Découvrir
      // Reviix" trial instead (see wizard.tsx's handleFinish/isSubscribed).
      discoverReviix: "Découvrir Reviix",
      // Shown under the big number whenever at least one personalization
      // screen was answered. One honest sentence per answer, naming an
      // actual feature (fiches/planning/quiz/examen) — never a promised
      // result, and never the minutes calculation, which does NOT use
      // these answers (see lib/onboarding/qualification.ts's doc comment).
      ceQueTuAsDit: {
        title: "Ce que tu as dit",
        frequenceRevision: {
          veille_examen: "Tu révises surtout la veille d'un examen : ton planning t'aide à commencer un peu plus tôt.",
          quelques_jours_avant: "Tu t'y mets quelques jours avant : le planning répartit tes révisions sur cette période.",
          regulierement_semaine: "Tu révises régulièrement dans la semaine : le planning garde ce rythme sans que tu aies à y penser.",
          revise_presque_pas: "Tu ne révises presque pas : des fiches courtes et un planning simple pour commencer petit à petit.",
        },
        methodeActuelle: {
          relit_cours: "Tu relis tes cours : Reviix les transforme en fiches plus faciles à revoir rapidement.",
          recopie_ou_fiches_main: "Tu recopies ou fais des fiches à la main : Reviix te fait gagner ce temps-là.",
          videos_ou_applis: "Tu utilises des vidéos ou des applis : tes fiches et tes quiz viennent compléter ça.",
          ne_sait_pas_trop: "Tu ne sais pas trop comment réviser : le planning te propose quoi faire, et quand.",
        },
        delaiExamen: {
          moins_une_semaine: "Ton prochain examen important arrive dans moins d'une semaine : le planning priorise l'essentiel.",
          une_a_trois_semaines: "Ton prochain examen important est dans 1 à 3 semaines : de quoi répartir tes révisions sans te presser.",
          plus_un_mois: "Ton prochain examen important est dans plus d'un mois : le planning étale tes révisions sur la durée.",
          ne_sait_pas_encore: "Tu ne connais pas encore la date : tu pourras l'ajouter dès que tu la sauras, dans l'onglet Examen.",
        },
        lieuRevision: {
          telephone: "Tu révises surtout sur ton téléphone : Reviix est pensé pour ça.",
          ordinateur_tablette: "Tu révises surtout sur ordinateur ou tablette : tes fiches s'affichent aussi bien là-dessus.",
          papier: "Tu révises surtout sur papier : tu peux exporter tes fiches en image pour les imprimer.",
        },
      },
      // Shown under the big number only when at least one blocage was
      // selected. One honest sentence per difficulty, naming an actual
      // feature (fiches/planning/quiz) — never the minutes calculation,
      // which does NOT use these answers (see lib/onboarding/
      // qualification.ts's doc comment).
      commentReviixAide: {
        title: "Ce que tu as dit, et comment Reviix t'aide",
        parBlocage: {
          pas_de_depart: "Tu ne sais pas par où commencer : Reviix te dit quoi réviser chaque jour.",
          procrastination: "Tu remets tout à la veille : ton planning répartit tes révisions jour après jour.",
          concentration: "Tu as du mal à te concentrer : tes fiches sont courtes et ciblées, pour réviser par petites sessions.",
          comprehension: "Tu comprends mal tes cours : tes fiches simplifient chaque chapitre et les quiz t'entraînent.",
          methode: "Tu n'as pas de méthode pour réviser : le planning te dit quoi faire, et quand.",
          stress: "Tu stresses pendant les examens : les quiz te permettent de t'entraîner avant le jour J.",
          temps: "Tu manques de temps : tes fiches sont prêtes en 2 minutes.",
        } satisfies Record<BlocageOption, string>,
      },
    },
  },
  /**
   * The "Découvrir Reviix" trial a non-subscriber goes through right
   * after the result screen (see wizard.tsx's "trial*" steps) — a fiche
   * written in advance (lib/onboarding/demo-course.ts), never generated
   * live, never calling Claude or costing anything. Wording must stay
   * honest about that: never "generated", never the word "IA". The big
   * "Voici comment Reviix fonctionne" title only shows on the very first
   * trial screen (course choice) — every screen after it has its own
   * short title instead (fiche/examen/planning/quiz below).
   */
  trial: {
    ficheExempleLabel: "Fiche exemple",
    next: "Suivant",
    // Shown under the estimate on BOTH the Examen and Planning trial
    // screens (see components/onboarding/trial-estimate-line.tsx) —
    // honest about the fact that the trial has only one demo fiche, so
    // the number shown there isn't yet based on the student's real
    // courses.
    estimateDisclaimer: "Estimation générale pour une fiche d'exemple, on l'affinera avec tes vrais cours.",
    course: {
      title: "Voici comment Reviix fonctionne",
      subtitle: "Choisis un cours pour voir Reviix à l'œuvre.",
    },
    // The loading screen itself (reuses creation-flow's own loader — see
    // TrialLoadingScreen) carries no big title, just these cycling,
    // honest phase labels plus the "Fiche exemple" tag.
    loading: {
      phase1: "Lecture du cours",
      phase2: "Repérage des notions clés",
      phase3: "Mise en forme de la fiche",
    },
    fiche: {
      title: "Voici ta fiche exemple",
    },
    examen: {
      title: "Remplis la date d'un examen pour générer un planning",
      estimate: (minutes: string) => `Avec ce rythme, Reviix proposerait environ ${minutes} par jour.`,
      // Shown instead of `estimate` above when the goal/moyenne combo is
      // extreme enough that the raw minutes/day figure would stop reading
      // as a believable everyday habit (see goal-calc.ts's "excessive-load"
      // kind) — an honest sentence instead of an outsized number.
      estimateCapped:
        "Avec un tel écart, Reviix te recommanderait de commencer par un objectif plus progressif, pour garder un rythme quotidien raisonnable.",
    },
    planning: {
      title: "Voici un exemple de planning",
    },
    quiz: {
      title: "Voici un exemple de quiz",
      score: (n: number) => `Score : ${n}/2`,
    },
    // Right after the quiz, before the course the student adds themselves
    // (see wizard.tsx's trialAccroche/trialCreation steps) — never calls
    // the generation API, nothing claimed to have been created yet.
    accroche: {
      title: "Maintenant, teste avec ton propre cours",
      body: "Tu viens de voir comment Reviix fonctionne sur un exemple. À toi : ajoute ton cours et crée ta première fiche.",
    },
    creation: {
      label: "Ton cours",
      title: "Ajoute ton cours",
      createButton: "Créer une fiche",
    },
    paiement: {
      // The personalized headline (see wizard.tsx's trialPaiement step) —
      // uses the student's own saved moyennes on their own grade scale
      // (/20 fr, /10 es, % en). No moyenne saved yet → headlineNoMoyenne.
      headline: (from: string, to: string) => `Fais la même chose avec ton propre cours. Passe de ${from} à ${to} de moyenne.`,
      headlineNoMoyenne: "Fais la même chose avec ton propre cours.",
      disclaimer: "Objectif basé sur ce que tu nous as indiqué, pas une garantie de résultat.",
      title: "Choisis ton offre",
      subtitle: "Pour continuer avec tes propres cours.",
      continueWithoutSubscription: "Continuer sans abonnement",
    },
  },
  genericError: "Une erreur est survenue.",
};

export type OnboardingDict = typeof onboarding;
