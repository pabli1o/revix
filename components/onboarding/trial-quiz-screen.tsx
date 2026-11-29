"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocale } from "@/components/i18n/locale-provider";
import type { DemoCourse } from "@/lib/onboarding/demo-course";
import { FloatingNextButton, FLOATING_CONTENT_BOTTOM_PADDING } from "./floating-next-button";

type Phase = "playing" | "finished";

/**
 * The trial's quiz screen (see wizard.tsx's "trialQuiz" step) — the exact
 * same interaction as the real quiz (components/quiz/quiz-flow.tsx's
 * "playing" phase: click a choice, press "Confirmer" to reveal the
 * correction, same card/colors/explanation markup), one question in view
 * at a time like the real component. The one difference: progressing
 * between questions and to the final score uses the trial's own fixed
 * floating "Suivant" button instead of the real quiz's inline "Suivant
 * question"/"Voir le score" button, to match every other trial screen —
 * it stays disabled until the current question has been confirmed.
 */
export function TrialQuizScreen({
  course,
  labelText,
  titleText,
  nextLabel,
  onFinished,
}: {
  course: DemoCourse;
  labelText: string;
  titleText: string;
  nextLabel: string;
  onFinished: () => void;
}) {
  const { t } = useLocale();
  const [phase, setPhase] = useState<Phase>("playing");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [answers, setAnswers] = useState<[number | null, number | null]>([null, null]);

  const question = course.quiz[index];
  const isCorrect = selected === question.reponseIndex;

  function confirmAnswer() {
    if (selected === null) return;
    setConfirmed(true);
    setAnswers((prev) => {
      const next = [...prev] as [number | null, number | null];
      next[index] = selected;
      return next;
    });
  }

  function handleNext() {
    if (phase === "finished") {
      onFinished();
      return;
    }
    if (index === 0) {
      setIndex(1);
      setSelected(null);
      setConfirmed(false);
    } else {
      setPhase("finished");
    }
  }

  const score = answers.filter((a, i) => a === course.quiz[i].reponseIndex).length;
  const nextDisabled = phase === "playing" && !confirmed;

  return (
    <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">{labelText}</p>
      <h1 className="mt-1 mb-6 font-heading text-2xl font-semibold">{titleText}</h1>

      {phase === "playing" && (
        <div>
          <p className="mb-4 text-sm text-text-muted">{t.quiz.questionProgress(index + 1, course.quiz.length)}</p>
          <Card>
            <h2 className="mb-5 font-heading text-xl font-semibold">{question.question}</h2>
            <div className="flex flex-col gap-2">
              {question.choix.map((choice, i) => {
                const isSelected = selected === i;
                const showState = confirmed && (i === question.reponseIndex || isSelected);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={confirmed}
                    onClick={() => setSelected(i)}
                    className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                      showState
                        ? i === question.reponseIndex
                          ? "border-success bg-success/15"
                          : "border-danger bg-danger/15"
                        : isSelected
                          ? "border-accent bg-accent/10"
                          : "border-border bg-bg-elevated hover:border-accent"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            {confirmed && (
              <div
                className={`mt-4 rounded-lg border p-4 text-sm ${
                  isCorrect ? "border-success/50 bg-success/10" : "border-danger/50 bg-danger/10"
                }`}
              >
                <p className="mb-1 font-semibold">{isCorrect ? t.quiz.correctAnswer : t.quiz.wrongAnswer}</p>
                <p>{question.explication}</p>
              </div>
            )}

            {!confirmed && (
              <div className="mt-5 flex justify-end">
                <Button disabled={selected === null} onClick={confirmAnswer}>
                  {t.quiz.confirmButton}
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {phase === "finished" && (
        <Card className="text-center">
          <p className="font-heading text-2xl font-semibold">{t.onboarding.trial.quiz.score(score)}</p>
        </Card>
      )}

      <FloatingNextButton onClick={handleNext} disabled={nextDisabled} label={nextLabel} />
    </div>
  );
}
