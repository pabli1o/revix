import type { OnboardingDict } from "../fr/onboarding";

export const onboarding: OnboardingDict = {
  classe: {
    title: "¿En qué curso estás?",
    subtitle: "Para adaptar un poco la experiencia.",
    options: {
      college: { label: "Secundaria (ESO)", description: "De 1º a 4º de ESO" },
      lycee: { label: "Bachillerato", description: "1º y 2º de Bachillerato" },
      superieur: { label: "Educación superior", description: "Universidad, FP, oposiciones…" },
    },
  },
  niveau: {
    title: "¿Qué curso exactamente?",
    superieurPlaceholder: "Ej.: 2º de Economía, FP, oposiciones…",
    continuer: "Continuar",
    collegeNiveaux: ["1º ESO", "2º ESO", "3º ESO", "4º ESO"],
    lyceeNiveaux: ["1º Bachillerato", "2º Bachillerato"],
  },
  prenom: {
    title: "¿Cómo te llamamos?",
    subtitle: "Tu nombre o un apodo, como prefieras.",
    placeholder: "Ej.: Lucía, o un apodo…",
    continuer: "Continuar",
  },
  frequenceRevision: {
    title: "¿Cuándo repasas más a menudo?",
    options: {
      veille_examen: "La noche antes de un examen",
      quelques_jours_avant: "Unos días antes",
      regulierement_semaine: "Con regularidad durante la semana",
      revise_presque_pas: "Casi no repaso",
    },
  },
  difficulteRevision: {
    title: "¿Cuál es tu mayor dificultad al repasar?",
    options: {
      ne_sait_pas_par_ou_commencer: "No sé por dónde empezar",
      manque_de_motivation: "No consigo motivarme",
      oublie_vite: "Entiendo pero se me olvida rápido",
      manque_de_temps: "Me falta tiempo",
    },
  },
  methodeActuelle: {
    title: "¿Cómo repasas hoy en día?",
    options: {
      relit_cours: "Releo mis apuntes",
      recopie_ou_fiches_main: "Copio mis apuntes o hago fichas a mano",
      videos_ou_applis: "Uso vídeos o aplicaciones",
      ne_sait_pas_trop: "No lo tengo muy claro",
    },
  },
  delaiExamen: {
    title: "¿Cuánto falta para tu próximo examen importante?",
    options: {
      moins_une_semaine: "Menos de una semana",
      une_a_trois_semaines: "1 a 3 semanas",
      plus_un_mois: "Más de un mes",
      ne_sait_pas_encore: "Todavía no lo sé",
    },
  },
  lieuRevision: {
    title: "¿Dónde repasas más a menudo?",
    options: {
      telephone: "En mi teléfono",
      ordinateur_tablette: "En mi ordenador o tablet",
      papier: "En papel",
    },
  },
  blocages: {
    title: "¿Qué es lo que más te cuesta para mejorar tus notas?",
    subtitle: "Puedes elegir varias respuestas.",
    continuer: "Continuar",
    options: {
      pas_de_depart: "No sé por dónde empezar",
      procrastination: "Lo dejo todo para el último día",
      concentration: "No consigo concentrarme",
      comprehension: "No entiendo bien mis clases",
      methode: "No tengo un método para estudiar",
      stress: "Me estreso en los exámenes",
      temps: "No tengo suficiente tiempo",
    },
  },
  methodeRevision: {
    title: "¿Cómo estudias hoy en día?",
    options: {
      relit: "Releo mis apuntes",
      recopie: "Copio mis apuntes",
      fiches_maison: "Hago mis propias fichas",
      revise_peu: "Casi no estudio",
    },
  },
  prochainExamen: {
    title: "¿Para cuándo es tu próximo examen importante?",
    options: {
      cette_semaine: "Esta semana",
      ce_mois: "Este mes",
      dans_2_3_mois: "En 2 o 3 meses",
      pas_de_date: "Todavía no hay fecha",
    },
  },
  moyenne: {
    actuelle: {
      title: "¿Cuál es tu media general?",
      subtitle: "Basta con una estimación, podrás ajustarla más adelante.",
      continuer: "Continuar",
    },
    objectif: {
      title: "¿Qué media quieres alcanzar?",
      subtitle: "Ponte un objetivo realista, podrás cambiarlo cuando quieras.",
      valider: "Confirmar mi objetivo",
    },
    analyzing: {
      title: "Analizando…",
      step1: "Diferencia entre tu media actual y tu objetivo",
      step2: "Teniendo en cuenta tu nivel de estudios",
      step3: "Construyendo tu ritmo de estudio",
    },
    result: {
      headline: (from: string, to: string) => `Para pasar de ${from} a ${to}:`,
      disclaimer: "Estimación general, la afinaremos con tus exámenes.",
      finish: "Generar mis fichas",
      finishing: "Un momento…",
      discoverReviix: "Descubrir Reviix",
      ceQueTuAsDit: {
        title: "Lo que nos has dicho",
        frequenceRevision: {
          veille_examen: "Repasas sobre todo la noche antes de un examen: tu planning te ayuda a empezar un poco antes.",
          quelques_jours_avant: "Te pones unos días antes: el planning reparte tus repasos durante ese tiempo.",
          regulierement_semaine: "Repasas con regularidad durante la semana: el planning mantiene ese ritmo sin que tengas que pensarlo.",
          revise_presque_pas: "Casi no repasas: fichas cortas y un planning sencillo para empezar poco a poco.",
        },
        difficulteRevision: {
          ne_sait_pas_par_ou_commencer: "No sabes por dónde empezar: Reviix te dice qué repasar cada día.",
          manque_de_motivation: "Te cuesta motivarte: sesiones cortas y un planning claro para avanzar sin desanimarte.",
          oublie_vite: "Lo entiendes en el momento pero se te olvida rápido: los cuestionarios y los recordatorios espaciados te ayudan a retenerlo mejor.",
          manque_de_temps: "Te falta tiempo: tus fichas van directas a lo esencial.",
        },
        methodeActuelle: {
          relit_cours: "Relees tus apuntes: Reviix los convierte en fichas más fáciles de repasar rápido.",
          recopie_ou_fiches_main: "Copias tus apuntes o haces fichas a mano: Reviix te ahorra ese tiempo.",
          videos_ou_applis: "Usas vídeos o aplicaciones: tus fichas y cuestionarios vienen a complementar eso.",
          ne_sait_pas_trop: "No tienes muy claro cómo repasar: el planning te propone qué hacer, y cuándo.",
        },
        delaiExamen: {
          moins_une_semaine: "Tu próximo examen importante es en menos de una semana: el planning prioriza lo esencial.",
          une_a_trois_semaines: "Tu próximo examen importante es en 1 a 3 semanas: tiempo suficiente para repartir tus repasos sin prisas.",
          plus_un_mois: "Tu próximo examen importante es en más de un mes: el planning reparte tus repasos a lo largo del tiempo.",
          ne_sait_pas_encore: "Todavía no sabes la fecha: podrás añadirla en cuanto la tengas, en la pestaña Examen.",
        },
        lieuRevision: {
          telephone: "Repasas sobre todo en tu teléfono: Reviix está pensado para eso.",
          ordinateur_tablette: "Repasas sobre todo en ordenador o tablet: tus fichas se ven igual de bien ahí.",
          papier: "Repasas sobre todo en papel: puedes exportar tus fichas como imagen para imprimirlas.",
        },
      },
      commentReviixAide: {
        title: "Lo que nos has dicho, y cómo te ayuda Reviix",
        parBlocage: {
          pas_de_depart: "No sabes por dónde empezar: Reviix te dice qué repasar cada día.",
          procrastination: "Lo dejas todo para el último día: tu planning reparte tus repasos día a día.",
          concentration: "Te cuesta concentrarte: tus fichas son cortas y concretas, para repasar en sesiones breves.",
          comprehension: "Te cuesta entender tus clases: tus fichas simplifican cada tema y los cuestionarios te entrenan.",
          methode: "No tienes un método para estudiar: el planning te dice qué hacer, y cuándo.",
          stress: "Te estresas en los exámenes: los cuestionarios te permiten entrenarte antes del gran día.",
          temps: "Te falta tiempo: tus fichas están listas en 2 minutos.",
        },
      },
    },
  },
  trial: {
    ficheExempleLabel: "Ficha de ejemplo",
    title: "Así funciona Reviix",
    next: "Siguiente",
    course: {
      subtitle: "Elige un curso para ver Reviix en acción.",
    },
    analyzing: {
      spinnerLabel: "Esto es lo que Reviix hace con tu curso",
      step1: "Lectura del curso",
      step2: "Identificación de las ideas clave",
      step3: "Maquetación de la ficha",
    },
    examen: {
      subtitle: "Rellena la fecha de un examen.",
      estimate: (minutes: string) => `Con ese ritmo, Reviix propondría unos ${minutes} al día.`,
    },
    quiz: {
      score: (n: number) => `Puntuación: ${n}/2`,
    },
    paiement: {
      title: "Elige tu oferta",
      subtitle: "Para seguir con tus propios cursos.",
      continueWithoutSubscription: "Continuar sin suscribirme",
    },
  },
  genericError: "Ha ocurrido un error.",
};
