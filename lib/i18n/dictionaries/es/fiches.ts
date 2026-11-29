import type { FichesDict } from "../fr/fiches";

export const fiches: FichesDict = {
  clickSubjectHint: "Toca una asignatura para ver sus temas.",
  emptySubjects: "Todavía no hay fichas. Pulsa « + Crear una ficha » para empezar.",
  deleteSubjectWarning:
    "¿Eliminar la asignatura «{nom}»? Todos sus temas y fichas se eliminarán de forma definitiva (sin pasar por la papelera).",
  welcomeFirstFiche: (prenom: string) => `¡Bienvenido/a, ${prenom}! Crea tu primera ficha para empezar.`,
  createFiche: "+ Crear una ficha",
  emptyStateTitle: "Empieza aquí",
  emptyStateBody: (prenom: string | null) =>
    prenom ? `¡Bienvenido/a, ${prenom}! Sube tu primer curso para crear tu ficha.` : "Sube tu primer curso para crear tu ficha.",
  createFicheCta: "Crear una ficha",

  mySubjects: "Mis asignaturas",
  chapterCount: (n: number) => `${n} tema${n !== 1 ? "s" : ""}`,
  clickChapterHint: "Toca un tema para ver sus fichas.",
  emptyChapters: "Todavía no hay temas en esta asignatura.",
  deleteChapterWarning:
    "¿Eliminar el tema «{nom}»? Todas sus fichas se eliminarán de forma definitiva (sin pasar por la papelera).",

  ficheCount: (n: number) => `${n} ficha${n !== 1 ? "s" : ""}`,
  newFiche: "+ Nueva ficha",
  emptyFichesInChapter: "Todavía no hay fichas en este tema.",

  ficheLabel: "Ficha de estudio",
  preparing: "Preparando…",
  downloadAsImage: "Descargar como imagen",
  corbeille: "Papelera",
  exportFailed: "No se ha podido generar la imagen de esta ficha.",
  downloadFailed: "La descarga ha fallado. Haz una captura de pantalla mientras tanto, o inténtalo de nuevo.",
  previewLimited: (pct: number) => `Solo tienes acceso al ${pct}% de la ficha.`,
  unlockFull: "Desbloquear la ficha completa",
  aRetenir: "Para recordar",

  highlightLegend: {
    retenir: "Para recordar",
    attention: "Atención",
    definition: "Definición",
    exemple: "Ejemplo",
  },

  rename: "Renombrar",
  deleteAction: "Eliminar",
  confirmDeleteGeneric: (nom: string) => `¿Eliminar «${nom}»? Esta acción es definitiva.`,
  renameFailed: "No se ha podido renombrar.",
  renameNetworkError: "Error de red — no se ha podido renombrar.",
  deleteFailed: "No se ha podido eliminar.",
  deleteNetworkError: "Error de red — no se ha podido eliminar.",
  ok: "OK",

  savedToast: "Tus fichas se han guardado correctamente",

  newFicheLabel: "Nueva ficha",
  proposedCount: (n: number) => `${n} ficha${n > 1 ? "s" : ""} propuesta${n > 1 ? "s" : ""}`,
  subscriptionRequiredTitle: "Crear fichas está reservado a los suscriptores.",
  subscriptionRequiredBody: "Suscríbete para crear fichas reales a partir de tus cursos.",
  seeSubscriptions: "Ver los planes",
  generateFiche: "Generar la ficha",
  generatingTitle: "Tus fichas están tomando forma…",
  generatingProgress: (done: number, total: number) => `${done} / ${total} listas`,
  keep: "conservar",
  oneInstant: "Un momento…",
  saveFiches: "Guardar las fichas",
  droppedSources: (names: string[]) => {
    const list = names.map((n) => `«${n}»`).join(", ");
    return names.length > 1
      ? `${list} no se han podido conservar (vacíos o ilegibles en este navegador) — quítalos y vuelve a añadirlos.`
      : `${list} no se ha podido conservar (vacío o ilegible en este navegador) — quítalo y vuelve a añadirlo.`;
  },
  sourceFailure: (name: string, message: string) => `«${name}»: ${message}`,
  draftNotFoundOnDevice: "No se ha encontrado tu borrador en este dispositivo — añade tu curso de nuevo.",
  draftSaveFailedBeforeSignup:
    "No se ha podido guardar tu borrador en este navegador (almacenamiento lleno o bloqueado). Inténtalo con menos archivos, o inicia sesión primero.",
  draftSaveFailedMidFlow:
    "Tu borrador no se puede conservar en este navegador (almacenamiento lleno o bloqueado) — inicia sesión antes de añadir más archivos, o podrías perderlos al cambiar de página.",
  payloadTooLarge:
    "El contenido total supera lo que el servidor puede recibir de una vez. Quita una o varias fuentes (sobre todo fotos), o repártelas en varias fichas.",
  generationFailed: "La generación ha fallado.",
  unexpectedGenerationError: "Ha ocurrido un error inesperado durante la generación.",
  selectAtLeastOne: "Selecciona al menos una ficha para guardar.",
  cannotPrepareSave: "No se ha podido preparar el guardado.",
  networkError: "Error de red.",

  draftNotFoundOrExpired: "Borrador no encontrado o caducado.",
  draftLoadFailed: "No se ha podido cargar el borrador.",
  restartFiche: "Empezar una nueva ficha",
  checkoutCancelled: "Pago cancelado — tu ficha sigue lista para guardarse.",
  enjoyTitle: "Disfruta tus fichas al máximo",
  enjoyBody: "Se necesita una suscripción activa para guardar y leer tus fichas completas.",
  subscriptionDelayed: "Tu pago se ha recibido, pero la activación está tardando más de lo previsto.",
  subscriptionActivated: "Suscripción activada — ahora tienes acceso a tus fichas.",
  editFiches: "Modificar las fichas",
  whereToFile: (n: number) => `¿Dónde quieres guardar esta${n > 1 ? "s" : ""} ${n} ficha${n > 1 ? "s" : ""}?`,
  subjectLabel: "Asignatura",
  change: "cambiar",
  newSubjectPlaceholder: "Nombre de la asignatura",
  valider: "Confirmar",
  newSubjectAction: "+ Nueva",
  chapterLabel: "Tema",
  newChapterPlaceholder: "Nombre del tema",
  newChapterNamed: (nom: string) => `Nuevo: ${nom}`,
  newChapterAction: "+ Nuevo",
  confirmAndFile: "Confirmar y guardar",
  saveFailed: "Error al guardar.",

  pasteNotesLabel: "Pega o escribe tus apuntes",
  pasteNotesPlaceholder: "Pega aquí el contenido de tu curso…",
  addThisText: "+ Añadir este texto",
  addThisTextHint: "Útil si quieres añadir varios textos separados.",
  typedNotesName: "Apuntes escritos",
  generateDisabledReason: "Añade un texto, una foto o un archivo para continuar.",
  addPhotos: "Añadir fotos",
  addPdf: "Añadir un PDF",
  addWord: "Añadir un Word",
  processingFiles: "Procesando archivos…",
  tooHeavyCompressed: (nom: string) => `${nom} (demasiado pesado incluso comprimido)`,
  totalLimitReached: (nom: string) => `${nom} (límite total alcanzado)`,
  rejectedSummary: (list: string) =>
    `No añadido(s) por ser demasiado pesados para enviarse de una vez: ${list}. Reduce su número o su tamaño, o crea una ficha aparte para el resto.`,
  tooHeavyMax: (nom: string, max: string) => `${nom} (demasiado pesado: máx. ${max})`,
  tooManyPages: (nom: string, pages: number, max: number) => `${nom} (demasiadas páginas: ${pages}, máx. ${max})`,
  uploadFailed: (nom: string) => `${nom} (error al subir)`,
  removeAction: "Quitar",
  megabyteUnit: "MB",

  fileNotSurvivedDraft: "El archivo no ha sobrevivido al borrador guardado en este navegador — añádelo de nuevo.",
  fileEmptyAfterStorage: (nom: string) =>
    `«${nom}» está vacío (0 bytes) — no ha sobrevivido al almacenamiento local de este navegador. Quítalo y vuelve a añadirlo.`,
  sessionNotFound: (nom: string, message: string) => `No se ha encontrado sesión para enviar «${nom}»: ${message}`,
  notSignedInYet: (nom: string) =>
    `Todavía no has iniciado sesión — no se puede enviar «${nom}». Inténtalo de nuevo en un momento o vuelve a iniciar sesión.`,
  uploadRejectedByStorage: (nom: string, message: string) =>
    `El envío de «${nom}» ha sido rechazado por el almacenamiento: ${message}`,

  pauseTimer: "Pausar",
  startTimer: "Iniciar el cronómetro",
  timerElapsed: "Transcurrido",
  timerOvertime: "Superado",
  timerRemaining: "Restante",
};
