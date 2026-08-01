/**
 * オンボーディング。
 *
 * 4 画面だけ。世界観とコアループを伝え、学習する言語と呼びかけ時刻を決める。
 * 通知の許可はここでは求めない（何のための通知か分かる前に出すと拒否される）。
 */

import { useState } from 'react';
import { Lumi } from '@/components/character/Lumi';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/appStore';
import { CHARACTER_NAME } from '@/data/characterLines';
import { COURSES } from '@/data/courses';
import './OnboardingScreen.css';

type StepKind = 'intro' | 'language' | 'reminder';

interface Step {
  readonly stage: number;
  readonly expression: 'sleepy' | 'excited' | 'pleading' | 'happy';
  readonly title: string;
  readonly body: string;
  readonly kind: StepKind;
}

const STEPS: readonly Step[] = [
  {
    stage: 0,
    expression: 'sleepy' as const,
    title: 'ここに、ことばの種があります',
    body: 'まだ眠っている、ことだまの精霊。きみが覚えたことばを食べて育ちます。',
    kind: 'intro',
  },
  {
    stage: 1,
    expression: 'happy' as const,
    title: 'どのことばを育てる？',
    body: 'あとから変えられます。どちらを選んでも、おぼえたことばはそれぞれ別々に残ります。',
    kind: 'language',
  },
  {
    stage: 2,
    expression: 'excited' as const,
    title: `覚えたぶんだけ、${CHARACTER_NAME}は育つ`,
    body: 'レッスンで集めた育成ポイントをあげると、体が変わり、話せることが増えていきます。ことばの数と、いっしょに過ごした日数、その両方が必要です。',
    kind: 'intro',
  },
  {
    stage: 3,
    expression: 'pleading' as const,
    title: 'サボると、待っています',
    body: `ストリークが切れそうな夜、${CHARACTER_NAME}のほうから呼びかけます。「そろそろ復習の時間だよ」って。何時ごろがいい？`,
    kind: 'reminder',
  },
];

export function OnboardingScreen() {
  const settings = useAppStore((s) => s.settings);
  const courseId = useAppStore((s) => s.courseId);
  const setCourse = useAppStore((s) => s.setCourse);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const complete = useAppStore((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);

  const current = STEPS[step]!;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="onboarding">
      <div className="onboarding__art">
        <Lumi stageIndex={current.stage} expression={current.expression} size={210} />
      </div>

      <div className="onboarding__body">
        <h1 className="onboarding__title">{current.title}</h1>
        <p className="onboarding__text">{current.body}</p>

        {current.kind === 'language' && (
          <div className="onboarding__courses" role="radiogroup" aria-label="学習する言語">
            {COURSES.map((course) => (
              <button
                key={course.id}
                type="button"
                role="radio"
                aria-checked={course.id === courseId}
                className={`onboarding__course ${
                  course.id === courseId ? 'onboarding__course--on' : ''
                }`}
                onClick={() => setCourse(course.id)}
              >
                <span className="onboarding__course-emoji" aria-hidden="true">
                  {course.emoji}
                </span>
                <span className="onboarding__course-body">
                  <span className="onboarding__course-name">
                    {course.name}
                    <span className="onboarding__course-native">{course.nativeName}</span>
                  </span>
                  <span className="onboarding__course-tagline">{course.tagline}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {current.kind === 'reminder' && (
          <label className="onboarding__time-row">
            <span>呼びかけの時刻</span>
            <input
              className="onboarding__time"
              type="time"
              value={`${pad(settings.reminderHour)}:${pad(settings.reminderMinute)}`}
              onChange={(e) => {
                const [h, m] = e.target.value.split(':').map(Number);
                updateSettings({ reminderHour: h ?? 20, reminderMinute: m ?? 0 });
              }}
            />
          </label>
        )}
      </div>

      <div className="onboarding__foot">
        <div className="onboarding__dots" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={`onboarding__dot ${i === step ? 'onboarding__dot--on' : ''}`} />
          ))}
        </div>
        <Button size="lg" fullWidth onClick={() => (isLast ? complete() : setStep(step + 1))}>
          {isLast ? `${CHARACTER_NAME}に会う` : 'つぎへ'}
        </Button>
        {!isLast && (
          <Button variant="ghost" size="sm" onClick={complete}>
            スキップ
          </Button>
        )}
      </div>
    </div>
  );
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
