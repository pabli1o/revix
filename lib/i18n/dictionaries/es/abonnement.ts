import type { AbonnementDict } from "../fr/abonnement";

const nf = new Intl.NumberFormat("es-ES");

export const abonnement: AbonnementDict = {
  pageTitle: "Ajustes",
  profileTitle: "Perfil",
  subscriptionTitle: "Suscripción",
  activeSubscription: (tierLabel: string) => `Plan ${tierLabel} activo`,
  activeUntil: (date: string) => `Tu suscripción está activa hasta el ${date}. Después, terminará.`,
  creditsUsedThisMonth: "Créditos usados este mes",
  creditsCount: (used: number, total: number) => `${nf.format(used)} / ${nf.format(total)} créditos`,
  extraCreditsNote: (count: number) => `Incluye ${nf.format(count)} créditos añadidos este mes.`,
  capReached: (total: number) =>
    `Has alcanzado el límite de ${nf.format(total)} créditos este mes (fichas y cuestionarios juntos). Se reinicia en tu próxima renovación, o puedes añadir créditos ahora mismo abajo.`,
  needMoreCredits: "¿Necesitas más créditos?",
  addCreditsDescription: (credits: number, price: string) =>
    `Añade ${credits} créditos al límite de este mes, con un pago único de ${price} — sea cual sea tu plan actual. No se renueva automáticamente.`,

  prenomLabel: "Nombre",
  nomLabel: "Apellido",
  emailLabel: "Correo electrónico",
  profileSaveError: "No se ha podido guardar.",
  profileUpdated: "Perfil actualizado.",
  networkError: "Error de red.",
  emailChangeButton: "Cambiar el correo",
  emailChangeSending: "Enviando…",
  emailChangeConfirmMessage: "Revisa tu correo (la dirección antigua y/o la nueva) para confirmar este cambio.",

  gradeScaleTitle: "Escala de notas",
  gradeScaleDescription: "Elige cómo se muestran tus notas, independientemente del idioma de la interfaz.",
  gradeScaleAuto: "Automática (según el idioma)",
  gradeScaleVingt: "Sobre 20",
  gradeScaleDix: "Sobre 10",
  gradeScalePourcentage: "En porcentaje",
  gradeScaleSaveError: "Ha ocurrido un error al guardar la escala.",

  addCreditsButton: "Añadir créditos",
  redirecting: "Redirigiendo…",
  buyCreditError: "No se ha podido iniciar el pago.",
  cancelButton: "Cancelar mi suscripción",
  cancelling: "Cancelando…",
  cancelError: "No se ha podido cancelar la suscripción.",
  cancelModal: {
    title: "¿Seguro que quieres dejar Reviix?",
    body: (date: string) =>
      `Tu suscripción seguirá activa hasta el ${date}. Después de esa fecha, perderás el acceso a la creación de fichas, al planning y al cuestionario.`,
    confirm: "Sí, cancelar",
    back: "No, quedarme",
  },
  resumeButton: "Reanudar mi suscripción",
  resuming: "Reanudando…",
  resumeError: "No se ha podido reanudar la suscripción.",

  tierLabels: {
    tier0: "Fichas",
    tier1: "Completo",
    tier2: "Completo+",
    tier3: "Completo+",
  },
  badgePopular: "Popular",
  badgeBestValue: "Mejor relación calidad-precio",
  perMonth: "/mes",
  creditsPerMonth: "créditos / mes",
  estimatedFiches: (min: number, max: number) => `≈ ${min}-${max} fichas generadas*`,
  featureFiches: "Generación de fichas",
  featureQuizOn: "Acceso a los cuestionarios",
  featureQuizOff: "Sin cuestionarios",
  featurePlanningOn: "Acceso al planning",
  featurePlanningOff: "Sin planning",
  featureExamenOn: "Acceso a los exámenes",
  featureExamenOff: "Sin exámenes",
  currentPlanButton: "Plan actual",
  subscribeButton: "Suscribirme",
  estimateDisclaimer:
    "* Estimación orientativa, no una garantía: el número real de fichas depende del tipo de contenido (fotos, PDF cortos o largos) y del uso de los cuestionarios.",
  checkoutError: "No se ha podido iniciar el pago.",

  modalTitle: "Elige tu plan",

  lockedTitle: "Función bloqueada",
  lockedCopy: {
    examen: "Se necesita una suscripción activa para crear y consultar exámenes.",
    quiz: "Se necesita una suscripción activa para acceder a los cuestionarios.",
    planning: "Se necesita una suscripción activa para acceder al planning.",
  },
  viewPlans: "Ver los planes",
  createAccount: "Crear una cuenta",
};
