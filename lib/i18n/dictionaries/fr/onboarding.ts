import type { BlocageOption } from "@/lib/onboarding/qualification";

export const onboarding = {
  classe: {
    title: "Tu es en quelle classe ?",
    subtitle: "Pour adapter un peu l'expérience.",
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
  /** 5 screens added right after signup, before "moyenne actuelle" —
   * "plus de questions pour bien personnaliser", per the brief. See
   * lib/onboarding/qualification.ts for the option keys; answers are
   * echoed back honestly on the result screen (moyenne.result.
   * ceQueTuAsDit below), never fed into the minutes/day calculation. */
  frequenceRevision: {
    title: "Quand révises-tu le plus souvent ?",
    options: {
      veille_examen: "La veille d'un examen",
      quelques_jours_avant: "Quelques jours avant",
      regulierement_semaine: "Régulièrement dans la semaine",
      revise_presque_pas: "Je ne révise presque pas",
    },
  },
  difficulteRevision: {
    title: "Ta plus grande difficulté en révision ?",
    options: {
      ne_sait_pas_par_ou_commencer: "Je ne sais pas par où commencer",
      manque_de_motivation: "Je n'arrive pas à me motiver",
      oublie_vite: "Je comprends mais j'oublie vite",
      manque_de_temps: "Je manque de temps",
    },
  },
  methodeActuelle: {
    title: "Comment révises-tu aujourd'hui ?",
    options: {
      relit_cours: "Je relis mes cours",
      recopie_ou_fiches_main: "Je recopie ou je fais des fiches à la main",
      videos_ou_applis: "J'utilise des vidéos ou des applis",
      ne_sait_pas_trop: "Je ne sais pas trop",
    },
  },
  delaiExamen: {
    title: "Combien de temps avant ton prochain examen important ?",
    options: {
      moins_une_semaine: "Moins d'une semaine",
      une_a_trois_semaines: "1 à 3 semaines",
      plus_un_mois: "Plus d'un mois",
      ne_sait_pas_encore: "Je ne sais pas encore",
    },
  },
  lieuRevision: {
    title: "Où révises-tu le plus souvent ?",
    options: {
      telephone: "Sur mon téléphone",
      ordinateur_tablette: "Sur mon ordinateur ou ma tablette",
      papier: "Sur papier",
    },
  },
  /** 3 screens added after "objectif" and before "analyzing" (a tester
   * asked the onboarding to use what's actually hard for the student, not
   * just their grades) — see lib/onboarding/qualification.ts for the
   * option keys. blocages is multi-select, the other two are single-select,
   * all rendered with the same ChoiceCard component. */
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
  methodeRevision: {
    title: "Comment tu révises aujourd'hui ?",
    options: {
      relit: "Je relis mes cours",
      recopie: "Je recopie mes cours",
      fiches_maison: "Je fais mes fiches moi-même",
      revise_peu: "Je ne révise presque pas",
    },
  },
  prochainExamen: {
    title: "Pour quand est ton prochain examen important ?",
    options: {
      cette_semaine: "Cette semaine",
      ce_mois: "Ce mois-ci",
      dans_2_3_mois: "Dans 2 ou 3 mois",
      pas_de_date: "Pas encore de date",
    },
  },
  /** The "quelle est ta moyenne générale / que veux-tu atteindre ?"
   * screens, right after signup (see components/onboarding/wizard.tsx) —
   * no rhythm question anymore (ASSUMED_DAYS_PER_WEEK), just a general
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
      // Shown under the big number whenever at least one of the 5
      // personalization screens was answered. One honest sentence per
      // answer, naming an actual feature (fiches/planning/quiz/examen) —
      // never a promised result, and never the minutes calculation,
      // which does NOT use these answers (see lib/onboarding/
      // qualification.ts's doc comment).
      ceQueTuAsDit: {
        title: "Ce que tu as dit",
        frequenceRevision: {
          veille_examen: "Tu révises surtout la veille d'un examen : ton planning t'aide à commencer un peu plus tôt.",
          quelques_jours_avant: "Tu t'y mets quelques jours avant : le planning répartit tes révisions sur cette période.",
          regulierement_semaine: "Tu révises régulièrement dans la semaine : le planning garde ce rythme sans que tu aies à y penser.",
          revise_presque_pas: "Tu ne révises presque pas : des fiches courtes et un planning simple pour commencer petit à petit.",
        },
        difficulteRevision: {
          ne_sait_pas_par_ou_commencer: "Tu ne sais pas par où commencer : Reviix te dit quoi réviser chaque jour.",
          manque_de_motivation: "Tu as du mal à te motiver : des sessions courtes et un planning clair pour avancer sans se décourager.",
          oublie_vite: "Tu retiens sur le moment mais tu oublies vite : les quiz et les rappels espacés t'aident à mieux retenir.",
          manque_de_temps: "Tu manques de temps : tes fiches vont droit à l'essentiel.",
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
   * honest about that: never "generated", never the word "IA".
   */
  trial: {
    ficheExempleLabel: "Fiche exemple",
    title: "Voici comment Reviix fonctionne",
    next: "Suivant",
    course: {
      subtitle: "Choisis un cours pour voir Reviix à l'œuvre.",
    },
    analyzing: {
      spinnerLabel: "Voici ce que Reviix fait avec ton cours",
      step1: "Lecture du cours",
      step2: "Repérage des notions clés",
      step3: "Mise en forme de la fiche",
    },
    examen: {
      subtitle: "Remplis la date d'un examen.",
      estimate: (minutes: string) => `Avec ce rythme, Reviix proposerait environ ${minutes} par jour.`,
    },
    quiz: {
      score: (n: number) => `Score : ${n}/2`,
    },
    paiement: {
      title: "Choisis ton offre",
      subtitle: "Pour continuer avec tes propres cours.",
      continueWithoutSubscription: "Continuer sans abonnement",
    },
  },
  genericError: "Une erreur est survenue.",
};

export type OnboardingDict = typeof onboarding;
