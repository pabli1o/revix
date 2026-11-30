import { generatePlanning, type SchedulerExam, type SchedulerChapter } from "@/lib/planning/scheduler";
import type { DemoCourse } from "@/lib/onboarding/demo-course";
import { useLocale } from "@/components/i18n/locale-provider";
import { formatDate } from "@/lib/i18n/format";
import { FloatingNextButton, FLOATING_CONTENT_BOTTOM_PADDING } from "./floating-next-button";
import { TrialEstimateLine } from "./trial-estimate-line";
import { computeTrialExamenEstimate } from "@/lib/onboarding/trial-estimate";

const TRIAL_CHAPTER_ID = "trial";
const TRIAL_EXAM_ID = "trial";

/** No real revision-rhythm settings apply to a one-off demo course — a
 * plausible fixed rhythm, same spirit as wizard.tsx's own
 * ASSUMED_DAYS_PER_WEEK fallback for the general estimate. */
const TRIAL_REVISION_JOURS_SEMAINE = 5;
const TRIAL_REVISION_MINUTES_JOUR = 30;

/**
 * The trial's "planning" screen (see wizard.tsx's "trialPlanning" step) —
 * the real spaced-repetition scheduler (lib/planning/scheduler.ts),
 * computed locally from the fictive exam date on the previous screen,
 * grouped and labeled exactly like the real Planning tab
 * (app/(app)/planning/page.tsx). Tasks aren't clickable or checkable
 * here (there's no real fiche behind them to open, and nothing to
 * persist) — a plain presentational list rather than reusing TaskRow,
 * which talks to /api/planning/tasks and real fiche routes.
 */
export function TrialPlanningScreen({
  course,
  examenDate,
  moyenneActuelle,
  moyenneObjectif,
  revisionJoursSemaine,
  labelText,
  titleText,
  nextLabel,
  onNext,
}: {
  course: DemoCourse;
  examenDate: string;
  /** Same values wizard.tsx's trialExamen step feeds into
   * computeTrialExamenEstimate — passed through rather than re-read from
   * anywhere else, so this screen's estimate is guaranteed to use the
   * exact same inputs as the Examen screen's (see TrialEstimateLine's doc
   * comment on why that's what actually keeps the two numbers in sync). */
  moyenneActuelle: number;
  moyenneObjectif: number;
  revisionJoursSemaine: number;
  labelText: string;
  titleText: string;
  nextLabel: string;
  onNext: () => void;
}) {
  const { t, locale } = useLocale();

  const exam: SchedulerExam = {
    id: TRIAL_EXAM_ID,
    date: examenDate,
    importance: "importante",
    chapterIds: [TRIAL_CHAPTER_ID],
  };
  const chapters = new Map<string, SchedulerChapter>([
    [
      TRIAL_CHAPTER_ID,
      { id: TRIAL_CHAPTER_ID, parties: course.contenu.plan.map((s) => ({ numero: s.numero, titre: s.titre })) },
    ],
  ]);
  const tasks = generatePlanning([exam], chapters, {
    revisionJoursSemaine: TRIAL_REVISION_JOURS_SEMAINE,
    revisionMinutesJour: TRIAL_REVISION_MINUTES_JOUR,
  });

  const byDate = new Map<string, typeof tasks>();
  for (const task of tasks) {
    const list = byDate.get(task.date);
    if (list) list.push(task);
    else byDate.set(task.date, [task]);
  }
  const days = [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1));

  return (
    <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">{labelText}</p>
      <h1 className="mt-1 font-heading text-2xl font-semibold">{titleText}</h1>
      <TrialEstimateLine
        estimate={computeTrialExamenEstimate(moyenneActuelle, moyenneObjectif, examenDate, revisionJoursSemaine)}
      />

      {days.length === 0 ? (
        <p className="mt-6 text-sm text-text-muted">{t.planning.emptyState}</p>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {days.map(([date, dayTasks]) => (
            <div key={date}>
              <h3 className="mb-2 font-mono text-sm uppercase tracking-wide text-text-muted">
                {formatDate(date, locale, { weekday: "long", day: "numeric", month: "long" })}
              </h3>
              <div className="flex flex-col gap-2">
                {dayTasks.map((task, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-bg-card p-4"
                    style={{ borderLeftColor: "var(--color-accent)", borderLeftWidth: 4 }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold uppercase ${
                          task.type === "decouverte" ? "bg-accent text-white" : "bg-accent/15 text-accent"
                        }`}
                      >
                        {t.planning.taskType[task.type]}
                      </span>
                      <span className="flex-1">{course.nom}</span>
                      <span className="font-mono text-xs text-text-muted">{task.dureeMinutes} min</span>
                    </div>
                    <p className="text-sm text-text-muted">
                      {t.planning.formatRange([...new Set(task.parties.map((p) => p.numero))].sort((a, b) => a - b))}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <FloatingNextButton onClick={onNext} disabled={false} label={nextLabel} />
    </div>
  );
}
