import type { OnboardingDict } from "../fr/onboarding";

export const onboarding: OnboardingDict = {
  classe: {
    title: "What year are you in?",
    subtitle: "So we can tailor things a bit.",
    options: {
      college: { label: "Middle school", description: "Grades 6 to 9" },
      lycee: { label: "High school", description: "Grades 10, 11, 12" },
      superieur: { label: "Higher ed", description: "University, college, prep school…" },
    },
  },
  niveau: {
    title: "What grade?",
    superieurPlaceholder: "E.g.: 2nd-year Economics, community college, prep school…",
    continuer: "Continue",
    collegeNiveaux: ["Grade 6", "Grade 7", "Grade 8", "Grade 9"],
    lyceeNiveaux: ["Grade 10", "Grade 11", "Grade 12"],
  },
  prenom: {
    title: "What should we call you?",
    subtitle: "Your first name or a nickname, whatever you prefer.",
    placeholder: "E.g.: Lea, or a nickname…",
    continuer: "Continue",
  },
  frequenceRevision: {
    title: "When do you usually revise?",
    options: {
      veille_examen: "The night before an exam",
      quelques_jours_avant: "A few days before",
      regulierement_semaine: "Regularly through the week",
      revise_presque_pas: "I barely revise",
    },
  },
  difficulteRevision: {
    title: "What's your biggest struggle when revising?",
    options: {
      ne_sait_pas_par_ou_commencer: "I don't know where to start",
      manque_de_motivation: "I can't get motivated",
      oublie_vite: "I understand but forget fast",
      manque_de_temps: "I'm short on time",
    },
  },
  methodeActuelle: {
    title: "How do you revise today?",
    options: {
      relit_cours: "I reread my notes",
      recopie_ou_fiches_main: "I copy out my notes or make study cards by hand",
      videos_ou_applis: "I use videos or apps",
      ne_sait_pas_trop: "I'm not really sure",
    },
  },
  delaiExamen: {
    title: "How long until your next important exam?",
    options: {
      moins_une_semaine: "Less than a week",
      une_a_trois_semaines: "1 to 3 weeks",
      plus_un_mois: "More than a month",
      ne_sait_pas_encore: "I don't know yet",
    },
  },
  lieuRevision: {
    title: "Where do you usually revise?",
    options: {
      telephone: "On my phone",
      ordinateur_tablette: "On my computer or tablet",
      papier: "On paper",
    },
  },
  blocages: {
    title: "What's making it hardest to get better grades?",
    subtitle: "Pick as many as apply.",
    continuer: "Continue",
    options: {
      pas_de_depart: "I don't know where to start",
      procrastination: "I leave everything to the last minute",
      concentration: "I can't concentrate",
      comprehension: "I don't really understand my classes",
      methode: "I don't have a method to revise",
      stress: "I get stressed during exams",
      temps: "I don't have enough time",
    },
  },
  methodeRevision: {
    title: "How do you revise today?",
    options: {
      relit: "I reread my notes",
      recopie: "I copy out my notes",
      fiches_maison: "I make my own study notes",
      revise_peu: "I barely revise",
    },
  },
  prochainExamen: {
    title: "When's your next important exam?",
    options: {
      cette_semaine: "This week",
      ce_mois: "This month",
      dans_2_3_mois: "In 2 or 3 months",
      pas_de_date: "No date yet",
    },
  },
  moyenne: {
    actuelle: {
      title: "What's your overall average?",
      subtitle: "A rough estimate is fine, you can refine it later.",
      continuer: "Continue",
    },
    objectif: {
      title: "What average do you want to reach?",
      subtitle: "Set a realistic goal — you can change it anytime.",
      valider: "Confirm my goal",
    },
    analyzing: {
      title: "Analyzing…",
      step1: "Gap between your current average and your goal",
      step2: "Factoring in your school level",
      step3: "Building your study rhythm",
    },
    result: {
      headline: (from: string, to: string) => `To go from ${from} to ${to}:`,
      disclaimer: "A general estimate — we'll refine it with your actual exams.",
      finish: "Generate my study notes",
      finishing: "One moment…",
      discoverReviix: "Discover Reviix",
      ceQueTuAsDit: {
        title: "What you told us",
        frequenceRevision: {
          veille_examen: "You mostly revise the night before an exam: your schedule helps you start a bit earlier.",
          quelques_jours_avant: "You start a few days before: the schedule spreads your revision over that time.",
          regulierement_semaine: "You revise regularly through the week: the schedule keeps that rhythm going without you having to think about it.",
          revise_presque_pas: "You barely revise: short study notes and a simple schedule to start small.",
        },
        difficulteRevision: {
          ne_sait_pas_par_ou_commencer: "You don't know where to start: Reviix tells you what to revise each day.",
          manque_de_motivation: "You struggle to get motivated: short sessions and a clear schedule to keep moving without getting discouraged.",
          oublie_vite: "You take it in but forget fast: the quizzes and spaced reminders help you retain it better.",
          manque_de_temps: "You're short on time: your study notes get straight to the point.",
        },
        methodeActuelle: {
          relit_cours: "You reread your notes: Reviix turns them into study notes that are quicker to go back over.",
          recopie_ou_fiches_main: "You copy out your notes or make study cards by hand: Reviix saves you that time.",
          videos_ou_applis: "You use videos or apps: your study notes and quizzes come to complement that.",
          ne_sait_pas_trop: "You're not really sure how to revise: the schedule suggests what to do, and when.",
        },
        delaiExamen: {
          moins_une_semaine: "Your next important exam is less than a week away: the schedule prioritizes the essentials.",
          une_a_trois_semaines: "Your next important exam is 1 to 3 weeks away: enough time to spread your revision without rushing.",
          plus_un_mois: "Your next important exam is more than a month away: the schedule spreads your revision over time.",
          ne_sait_pas_encore: "You don't know the date yet: you'll be able to add it as soon as you do, in the Exam tab.",
        },
        lieuRevision: {
          telephone: "You mostly revise on your phone: Reviix is built for that.",
          ordinateur_tablette: "You mostly revise on a computer or tablet: your study notes look just as good there.",
          papier: "You mostly revise on paper: you can export your study notes as an image to print them.",
        },
      },
      commentReviixAide: {
        title: "What you told us, and how Reviix helps",
        parBlocage: {
          pas_de_depart: "You don't know where to start: Reviix tells you what to revise each day.",
          procrastination: "You leave everything to the last minute: your schedule spreads your revisions out day by day.",
          concentration: "You struggle to concentrate: your study notes are short and focused, for revising in small sessions.",
          comprehension: "You find your classes hard to follow: your study notes simplify each chapter and the quizzes train you on them.",
          methode: "You don't have a method to revise: your schedule tells you what to do, and when.",
          stress: "You get stressed during exams: the quizzes let you practice before the big day.",
          temps: "You're short on time: your study notes are ready in 2 minutes.",
        },
      },
    },
  },
  trial: {
    ficheExempleLabel: "Example study notes",
    title: "Here's how Reviix works",
    next: "Next",
    course: {
      subtitle: "Pick a course to see Reviix in action.",
    },
    analyzing: {
      spinnerLabel: "Here's what Reviix does with your course",
      step1: "Reading the course",
      step2: "Spotting the key ideas",
      step3: "Laying out the study notes",
    },
    examen: {
      subtitle: "Fill in an exam date.",
      estimate: (minutes: string) => `At that pace, Reviix would suggest around ${minutes} per day.`,
    },
    quiz: {
      score: (n: number) => `Score: ${n}/2`,
    },
    paiement: {
      title: "Choose your plan",
      subtitle: "To continue with your own courses.",
      continueWithoutSubscription: "Continue without subscribing",
    },
  },
  genericError: "Something went wrong.",
};
