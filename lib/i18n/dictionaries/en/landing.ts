import type { LandingDict } from "../fr/landing";

export const landing: LandingDict = {
  header: {
    connexion: "Log in",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    navComment: "How it works",
    navFonctionnalites: "Features",
    navFaq: "FAQ",
    cta: "Generate my study notes",
  },
  hero: {
    badge: "For students",
    slogan: "Your study notes in under 2 min",
    titleBefore: "Go from",
    titleMiddle: "to",
    titleAfter: "average",
    disclaimer: "Example goal",
    subtitle: "Reviix works out how much to review to hit your goal, and puts together your notes, planning, and quizzes.",
    cta: "Generate my study notes",
    tagline: "Notes • Pre-exam planning • Quizzes",
    scrollCue: "Discover",
  },
  heroPhone: {
    fromCaption: (value: string) => `Start: ${value}`,
  },
  painPoints: {
    title: "Does this sound like you?",
    cards: [
      "The night before the exam, you open your notes again and don't even know where to start.",
      "You reread the same page three times and feel like nothing's sticking.",
      "You spent hours copying out your notes, and on the day, your mind goes blank.",
      "You see your grade on the paper and think: but I did revise.",
      "Three days left, ten chapters, and no plan.",
      "Everyone else seems to get it. You're the one who doubts.",
      "At night, you feel guilty for not working hard enough.",
      "Your average won't budge, and you don't know what to change anymore.",
      "You're afraid of disappointing people, of failing your year, of closing doors for later.",
      "You too spend hours revising without getting good grades.",
      "You revise a lot, but it doesn't show on your papers.",
      "You spend your evening copying out your notes instead of actually learning them.",
      "You're afraid of forgetting half the syllabus on exam day.",
      "You look at your schedule and don't even know where to start.",
      "You feel like you're working harder than everyone else, for worse results.",
      "You go to bed late, tired, feeling like you haven't done enough.",
      "You stress before every test and dread the moment you hand in your paper.",
    ],
    transition: "The problem isn't you. It's the method. No one ever taught you how to revise.",
    withReviixTitle: "With Reviix",
    withReviixItems: [
      "Your study notes in under 2 minutes.",
      "A schedule that runs up to your exam.",
      "A quiz to test yourself.",
      "A grade goal, with the time it actually takes.",
    ],
    cta: "Generate my study notes",
  },
  avantApres: {
    title: "Before / With Reviix",
    avantLabel: "Before",
    apresLabel: "With Reviix",
    rows: [
      { avant: "Hours spent copying out your notes", apres: "Your study notes in under 2 minutes" },
      { avant: "No plan before the exam", apres: "A schedule all the way to the day" },
      { avant: "You don't know if you've understood", apres: "A quiz to test yourself" },
      { avant: "You don't know what grade to aim for", apres: "A grade goal, with the time it actually takes" },
    ],
  },
  punchlines: {
    arreteDePerdreDesHeures: "Stop losing hours making your study notes by hand. Your note in under 2 minutes.",
    moinsDeTempsARecopier: "Less time copying, more time remembering.",
  },
  howItWorks: {
    title: "How it works",
    steps: [
      { titre: "Drop in your course", description: "A photo, a PDF, or a Word file — no need to retype anything." },
      { titre: "Get your study notes", description: "A clear, structured note, ready in seconds." },
      { titre: "Review with your planning", description: "Spread out automatically until your exam date." },
    ],
  },
  featureTabs: {
    title: "One app, four tools",
    tabsAriaLabel: "Features",
    tabs: {
      fiches: {
        label: "Notes",
        description:
          "Drop in a course (PDF, photos, or Word) and Reviix turns it into a structured note: an outline, sub-points, and a \"Key takeaways\" box.",
      },
      examen: {
        label: "Exams",
        description: "Add your exam date and the chapters it covers: Reviix knows exactly how much time you have left to review.",
      },
      planning: {
        label: "Planning",
        description: "A daily plan generated automatically, spreading out what's left to review until your exam date.",
      },
      quiz: {
        label: "Quizzes",
        description: "Test yourself with questions generated from your own notes, not generic content.",
      },
    },
  },
  benefits: {
    title: "Why Reviix",
    items: [
      {
        titre: "Study notes ready in seconds",
        description: "Drop in your course, get a structured note back without retyping a thing.",
      },
      {
        titre: "A plan that follows your exam",
        description: "Give it your exam date, the plan spreads out what's left to review automatically.",
      },
      {
        titre: "Quizzes from your own notes",
        description: "Test yourself on what you actually studied, not on generic content.",
      },
      {
        titre: "Nothing gets lost by accident",
        description: "A deleted note goes to the trash — it's never wiped out by a single tap.",
      },
      {
        titre: "Built for your phone",
        description: "Drop in a course and review a note between two classes, on mobile or tablet alike.",
      },
      {
        titre: "Credits that are easy to follow",
        description: "One simple counter per month, shown in credits, with no surprises at the end.",
      },
    ],
  },
  faq: {
    title: "Frequently asked questions",
    items: [
      {
        q: "How does it work?",
        a: "You drop in your course, Reviix generates a structured study note in seconds. You can then follow a plan and train with quizzes built from that note.",
      },
      {
        q: "What files can I drop in?",
        a: "Photos of your course, PDFs, and Word files (.doc, .docx).",
      },
      {
        q: "What are credits?",
        a: "Every note or quiz generation uses up credits. Each plan gives you a number of credits per month, which don't carry over to the next one.",
      },
      {
        q: "Can I cancel anytime?",
        a: "Yes, in one click from your account. Access stays active until the end of the period you've already paid for.",
      },
      {
        q: "Are my courses private?",
        a: "Yes. Your courses and notes are tied to your account and no one else can see them.",
      },
    ],
  },
  finalCta: {
    title: "In a month, you could be in the exact same place as today. Or have changed how you revise.",
    button: "Generate my study notes",
  },
  footer: {
    copyright: (year: number) => `© ${year} Reviix. All rights reserved.`,
  },
  demo: {
    ficheLabel: "Study note",
    ficheTitre: "The heart and blood circulation",
    sections: [
      {
        titre: "Heart anatomy",
        sousPoints: [
          "The heart is a hollow muscle, the **myocardium**, split into 4 chambers: 2 atria and 2 ventricles.",
          "The **heart valves** stop blood from flowing backward between two beats.",
        ],
      },
      {
        titre: "Blood circulation",
        sousPoints: [
          "The **systemic circulation** sends oxygen-rich blood from the heart to every organ.",
          "The **pulmonary circulation** sends blood to the lungs to pick up oxygen.",
        ],
      },
    ],
    aRetenirLabel: "Key takeaways",
    aRetenirPoint: "**Systole** = the heart contracting, **diastole** = it relaxing.",
    examenLabel: "Your exams",
    examenSubject1: "Biology — Anatomy",
    examenIn1: "In 12 days",
    examenSubject2: "History",
    examenIn2: "In 25 days",
    planningLabel: "Today",
    planningTasks: ["The heart and circulation", "French Revolution — part 2", "Spanish vocabulary"],
    quizLabel: "Quiz — Anatomy",
    quizQuestion: "What is the role of the pulmonary circulation?",
    quizOptionCorrect: "Oxygenate the blood in the lungs",
    quizOptionWrong: "Carry blood to the muscles",
    floatingPlanningLabel: "Planning",
    floatingPlanningTask: "The heart — done",
    floatingQuizLabel: "Quiz",
    floatingQuizQuestion: "What is the role of the pulmonary circulation?",
  },
};
