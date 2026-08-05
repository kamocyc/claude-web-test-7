/**
 * レッスン画面。
 *
 * 進行の状態機械:
 *   answering → feedback → (次の問題 | 完了)
 * 誤答した問題は末尾に再挿入され、正解するまで終わらない。
 * これは「間違えたまま先へ進ませない」ためであり、SRS の降格と合わせて二重に効く。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lumi } from '@/components/character/Lumi';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Panel';
import { useAppStore } from '@/store/appStore';
import { cardById, cardsFor, cardsOfUnit } from '@/data/deck';
import { courseOf, packOf } from '@/data/courses';
import { grammarById, grammarFor } from '@/data/grammar';
import { BLANK, startedUnits } from '@/domain/grammar';
import { GrammarCard } from '@/components/GrammarCard';
import { unlocksFor } from '@/data/unlocks';
import { buildQuestions, isCorrect, joinTokens, normalizeAnswer } from '@/domain/lesson';
import { bondFromTotalXp } from '@/domain/bond';
import type { GpBreakdown } from '@/domain/growth';
import type { AnswerRecord, Question } from '@/domain/types';
import type { Settings } from '@/store/types';
import { isSpeechAvailable, speakAsLumi, speakLearning } from '@/services/speech';
import { formatDuration } from '@/domain/time';
import './LessonScreen.css';

export interface LessonScreenProps {
  readonly onExit: () => void;
  readonly onComplete: () => void;
  /** 分野別パックの単元 ID。指定するとそのパックの語だけを出題する。 */
  readonly packId?: string | null;
}

/** 文法問題の比重（設定）と、1 レッスン 8 問中の文法問題数の対応。 */
const GRAMMAR_COUNT: Record<Settings['grammarFocus'], number> = {
  light: 1,
  standard: 3,
  heavy: 5,
};

/**
 * 分野別レッスンで 1 回に導入する新規語の上限。
 *
 * 本編のデイリー上限とは別枠にしている。興味から入るのがパックの目的なので、
 * 「本編を済ませないと触れない」状態にはしたくない。
 * ただし無制限にすると復習が破綻するので、1 レッスン単位で絞る。
 */
const PACK_NEW_CARDS_PER_LESSON = 5;

type Phase = 'answering' | 'feedback' | 'result';

interface Summary {
  /** 一発で正解した問題数。 */
  readonly firstTryCorrect: number;
  readonly total: number;
  readonly durationMs: number;
  readonly newlyMastered: number;
  /** ストアが実際に計算した GP の内訳。ここで再計算はしない。 */
  readonly breakdown: GpBreakdown;
  readonly streak: number;
}

export function LessonScreen({ onExit, onComplete, packId = null }: LessonScreenProps) {
  const progress = useAppStore((s) => s.progress);
  const courseId = useAppStore((s) => s.courseId);
  const settings = useAppStore((s) => s.settings);
  const daily = useAppStore((s) => s.daily);
  const character = useAppStore((s) => s.character);
  const completeLesson = useAppStore((s) => s.completeLesson);

  const course = courseOf(courseId);
  const speechAvailable = useMemo(() => isSpeechAvailable(), []);
  const accessories = useMemo(
    () =>
      unlocksFor(bondFromTotalXp(character.bondXp).level)
        .filter((u) => u.kind === 'accessory')
        .map((u) => u.id),
    [character.bondXp],
  );

  const pack = packId ? packOf(courseId, packId) : undefined;

  // 出題は初回マウント時に 1 度だけ組み立てる。
  const [queue, setQueue] = useState<Question[]>(() => {
    const progressById = new Map(Object.entries(progress));
    return buildQuestions({
      cards: pack ? cardsOfUnit(pack) : cardsFor(courseId),
      course,
      progressById,
      now: Date.now(),
      newCardsIntroducedToday: pack ? 0 : daily.newCardsIntroduced,
      dailyNewCardLimit: pack ? PACK_NEW_CARDS_PER_LESSON : settings.dailyNewCardLimit,
      speechAvailable,
      // 分野別パックでは文法を出さない。本編の課と結びついていないため、
      // 「まだ習っていない文法」を突きつけることになる。
      grammarPoints: pack ? [] : grammarFor(courseId),
      grammarCount: pack ? 0 : GRAMMAR_COUNT[settings.grammarFocus],
      startedUnitIds: startedUnits(course.units, progressById),
    });
  });

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('answering');
  const [selected, setSelected] = useState<string | null>(null);
  const [arranged, setArranged] = useState<string[]>([]);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [showGrammar, setShowGrammar] = useState(false);
  const [combo, setCombo] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);

  const answersRef = useRef<AnswerRecord[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const lessonStartRef = useRef<number>(Date.now());
  /** 出題対象のユニークなカード（結果集計に使う）。 */
  const cardIdsRef = useRef<string[]>([]);

  const question = queue[index];

  useEffect(() => {
    cardIdsRef.current = [...new Set(queue.map((q) => q.cardId))];
    // 初期キューからユニークカードを決める。再挿入では増えない。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // リスニング問題は表示と同時に読み上げる。
  useEffect(() => {
    if (phase === 'answering' && question?.kind === 'listening' && question.speak) {
      speakLearning(question.speak, course.speechLang);
    }
    questionStartRef.current = Date.now();
  }, [question, phase, course.speechLang]);

  const finish = useCallback(() => {
    const durationMs = Date.now() - lessonStartRef.current;
    const { result, breakdown, streakAfter } = completeLesson({
      answers: answersRef.current,
      cardIds: cardIdsRef.current,
      durationMs,
    });
    setSummary({
      firstTryCorrect: result.firstTryCorrect,
      total: result.total,
      durationMs,
      newlyMastered: result.newlyMastered.length,
      breakdown,
      streak: streakAfter,
    });
    setPhase('result');
    if (settings.voiceEnabled) {
      window.setTimeout(() => {
        const line = useAppStore.getState().speech;
        if (line) speakAsLumi(line.text);
      }, 200);
    }
  }, [completeLesson, settings.voiceEnabled]);

  const submit = useCallback(
    (given: string) => {
      if (!question || phase !== 'answering') return;
      const ok = isCorrect(question, given);
      answersRef.current.push({
        cardId: question.cardId,
        correct: ok,
        elapsedMs: Date.now() - questionStartRef.current,
      });
      setWasCorrect(ok);
      setSelected(given);
      setCombo((c) => (ok ? c + 1 : 0));
      setPhase('feedback');

      // 正解した表現は必ず音で聞かせる。読めるだけでは使えないため。
      const card = cardById(question.cardId);
      if (ok && card && settings.voiceEnabled) speakLearning(card.front, course.speechLang);

      if (!ok) {
        // 末尾に再挿入。同じ問題形式で出し直す。
        setQueue((q) => [...q, { ...question, id: `${question.id}-retry${q.length}` }]);
      }
    },
    [question, phase, settings.voiceEnabled, course.speechLang],
  );

  const next = useCallback(() => {
    if (index + 1 >= queue.length) {
      finish();
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setArranged([]);
    setShowGrammar(false);
    setPhase('answering');
  }, [index, queue.length, finish]);

  // Enter で次へ進めるようにする（キーボードだけで完結させる）。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && phase === 'feedback') {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, next]);

  if (queue.length === 0) {
    return (
      <div className="lesson lesson--empty">
        <Lumi stageIndex={character.stageIndex} expression="sleepy" size={180} accessories={accessories} />
        <h2>きょうのぶんは、もうおしまい！</h2>
        <p>
          新しいことばは1日 {settings.dailyNewCardLimit} 個まで。
          復習の時間が来たら、またルミが呼ぶね。
        </p>
        <Button onClick={onExit} fullWidth size="lg">
          もどる
        </Button>
      </div>
    );
  }

  if (phase === 'result' && summary) {
    return <LessonResultView summary={summary} onDone={onComplete} accessories={accessories} />;
  }

  if (!question) return null;

  const grammar = grammarById(question.grammarId);

  return (
    <div className="lesson">
      {grammar && showGrammar && (
        <div className="lesson__modal" role="dialog" aria-modal="true" aria-label="文法の解説">
          <div className="lesson__modal-inner">
            <GrammarCard point={grammar} />
            <Button fullWidth onClick={() => setShowGrammar(false)}>
              わかった！
            </Button>
          </div>
        </div>
      )}
      <header className="lesson__head">
        <button className="lesson__quit" onClick={onExit} aria-label="レッスンを中断する" type="button">
          ✕
        </button>
        <ProgressBar value={index / queue.length} tone="success" size="md" />
        {combo >= 3 && (
          <span className="lesson__combo" aria-label={`${combo}連続正解`}>
            🔥{combo}
          </span>
        )}
      </header>

      {/* 問題文と選択肢はひとまとまりとして縦中央に置く */}
      <div className="lesson__body">
        <div className="lesson__prompt">
          <p className="lesson__kind">{KIND_LABEL[question.kind]}</p>
          {question.kind === 'listening' ? (
            <button
              className="lesson__listen"
              onClick={() => question.speak && speakLearning(question.speak, course.speechLang)}
              type="button"
            >
              <span className="lesson__listen-icon" aria-hidden="true">
                🔊
              </span>
              もういちど聞く
            </button>
          ) : question.kind === 'grammarFill' ? (
            <h2 className="lesson__question lesson__question--fill">
              <FillSentence
                sentence={question.prompt}
                script={question.script}
                filled={phase === 'feedback' ? question.answer : null}
              />
            </h2>
          ) : (
            <h2 className="lesson__question">{question.prompt}</h2>
          )}
          {question.promptSub && <p className="lesson__sub">{question.promptSub}</p>}
        </div>

        {isArrangeKind(question.kind) ? (
          <ArrangeInput
            tokens={question.tokens ?? []}
            arranged={arranged}
            onChange={setArranged}
            disabled={phase !== 'answering'}
          />
        ) : (
          <ul className="lesson__choices">
            {question.choices.map((choice) => {
              const isPicked = selected === choice;
              const isAnswer =
                normalizeAnswer(choice, question.script) ===
                normalizeAnswer(question.answer, question.script);
              const stateClass =
                phase === 'feedback'
                  ? isAnswer
                    ? 'lesson__choice--correct'
                    : isPicked
                      ? 'lesson__choice--wrong'
                      : 'lesson__choice--dim'
                  : '';
              return (
                <li key={choice}>
                  <button
                    className={`lesson__choice ${stateClass}`}
                    onClick={() => submit(choice)}
                    disabled={phase !== 'answering'}
                    type="button"
                  >
                    {choice}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className={`lesson__foot ${phase === 'feedback' ? (wasCorrect ? 'lesson__foot--ok' : 'lesson__foot--ng') : ''}`}>
        {phase === 'feedback' ? (
          <div className="lesson__feedback" role="status" aria-live="polite">
            <div className="lesson__feedback-lumi">
              <Lumi
                stageIndex={character.stageIndex}
                expression={wasCorrect ? 'excited' : 'lonely'}
                size={72}
                accessories={accessories}
                still
              />
            </div>
            <div className="lesson__feedback-text">
              <p className="lesson__feedback-title">
                {wasCorrect ? 'せいかい！' : 'おしい…！'}
              </p>
              <p className="lesson__feedback-answer">
                {question.completed ?? question.answer}
                {(() => {
                  if (question.completed) return '';
                  const card = cardById(question.cardId);
                  return card?.reading ? `（${card.reading}）` : '';
                })()}
              </p>
              {grammar && (
                <button
                  className="lesson__grammar-link"
                  onClick={() => setShowGrammar(true)}
                  type="button"
                >
                  📘 {grammar.title} のかいせつを読む
                </button>
              )}
            </div>
            <Button variant={wasCorrect ? 'success' : 'danger'} onClick={next}>
              つぎへ
            </Button>
          </div>
        ) : isArrangeKind(question.kind) ? (
          <Button
            size="lg"
            fullWidth
            disabled={arranged.length === 0}
            onClick={() => submit(joinTokens(arranged, question.script))}
          >
            こたえる
          </Button>
        ) : (
          <p className="lesson__hint">こたえをえらんでね</p>
        )}
      </div>
    </div>
  );
}

/** チップを並べて答える形式か。語彙の並べ替えと文法の語順は同じ操作にする。 */
function isArrangeKind(kind: Question['kind']): boolean {
  return kind === 'arrange' || kind === 'grammarOrder';
}

/**
 * 空所補充の文。`___` の位置を空欄として描く。
 *
 * データ側は読みやすさのために空所の前後へ空白を入れているが、
 * 分かち書きしない言語ではそれをそのまま出すと空欄だけが浮いて見える。
 */
function FillSentence({
  sentence,
  script,
  filled,
}: {
  sentence: string;
  script: Question['script'];
  filled: string | null;
}) {
  const [rawBefore = '', rawAfter = ''] = sentence.split(BLANK);
  const trim = script === 'han';
  return (
    <>
      <span>{trim ? rawBefore.trimEnd() : rawBefore}</span>
      <span className={`lesson__blank ${filled ? 'lesson__blank--filled' : ''}`}>
        {filled ?? '　'}
      </span>
      <span>{trim ? rawAfter.trimStart() : rawAfter}</span>
    </>
  );
}

const KIND_LABEL: Record<Question['kind'], string> = {
  meaning: 'いみは？',
  recall: 'なんて言う？',
  arrange: 'ならべかえ',
  listening: 'リスニング',
  grammarFill: 'ぶんぽう・穴うめ',
  grammarOrder: 'ぶんぽう・語順',
};

interface ArrangeInputProps {
  readonly tokens: readonly string[];
  readonly arranged: readonly string[];
  readonly onChange: (next: string[]) => void;
  readonly disabled: boolean;
}

function ArrangeInput({ tokens, arranged, onChange, disabled }: ArrangeInputProps) {
  // 同じ語が複数回出るため、値ではなく位置で消費を管理する。
  const used = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of arranged) counts.set(t, (counts.get(t) ?? 0) + 1);
    return counts;
  }, [arranged]);

  const remaining = useMemo(() => {
    const counts = new Map(used);
    return tokens.filter((t) => {
      const c = counts.get(t) ?? 0;
      if (c > 0) {
        counts.set(t, c - 1);
        return false;
      }
      return true;
    });
  }, [tokens, used]);

  return (
    <div className="arrange">
      <div className="arrange__slot" aria-label="組み立てた文">
        {arranged.length === 0 ? (
          <span className="arrange__placeholder">下のことばをタップして並べよう</span>
        ) : (
          arranged.map((t, i) => (
            <button
              key={`${t}-${i}`}
              className="arrange__chip arrange__chip--placed"
              onClick={() => onChange(arranged.filter((_, j) => j !== i))}
              disabled={disabled}
              type="button"
              aria-label={`${t} を戻す`}
            >
              {t}
            </button>
          ))
        )}
      </div>
      <div className="arrange__pool">
        {remaining.map((t, i) => (
          <button
            key={`${t}-pool-${i}`}
            className="arrange__chip"
            onClick={() => onChange([...arranged, t])}
            disabled={disabled}
            type="button"
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ResultViewProps {
  readonly summary: Summary;
  readonly accessories: readonly string[];
  readonly onDone: () => void;
}

function LessonResultView({ summary, accessories, onDone }: ResultViewProps) {
  const character = useAppStore((s) => s.character);
  const speech = useAppStore((s) => s.speech);
  const accuracy = summary.total === 0 ? 0 : summary.firstTryCorrect / summary.total;
  const { breakdown } = summary;

  return (
    <div className="result">
      <div className="result__hero">
        <Lumi
          stageIndex={character.stageIndex}
          expression={accuracy >= 0.8 ? 'excited' : 'happy'}
          size={190}
          accessories={accessories}
        />
      </div>

      <h2 className="result__title">レッスン完了！</h2>
      {speech && <p className="result__line">「{speech.text}」</p>}

      <div className="result__grid">
        <div className="result__cell">
          <span className="result__value">
            {summary.firstTryCorrect}
            <small>/{summary.total}</small>
          </span>
          <span className="result__label">一発せいかい</span>
        </div>
        <div className="result__cell">
          <span className="result__value">{Math.round(accuracy * 100)}%</span>
          <span className="result__label">せいかいりつ</span>
        </div>
        <div className="result__cell">
          <span className="result__value">{formatDuration(summary.durationMs)}</span>
          <span className="result__label">かかった時間</span>
        </div>
      </div>

      <div className="result__gp">
        <p className="result__gp-label">獲得した育成ポイント</p>
        <p className="result__gp-value">
          +{breakdown.total}
          <span>GP</span>
        </p>
        <ul className="result__breakdown">
          <li>
            <span>正解</span>
            <span>+{breakdown.correctPoints}</span>
          </li>
          {breakdown.accuracyBonus > 0 && (
            <li>
              <span>精度ボーナス</span>
              <span>+{breakdown.accuracyBonus}</span>
            </li>
          )}
          {breakdown.masteryBonus > 0 && (
            <li>
              <span>あたらしく覚えた語 × {summary.newlyMastered}</span>
              <span>+{breakdown.masteryBonus}</span>
            </li>
          )}
          {breakdown.streakBonus > 0 && (
            <li>
              <span>ストリーク {summary.streak}日</span>
              <span>+{breakdown.streakBonus}</span>
            </li>
          )}
          {breakdown.comboBonus > 0 && (
            <li>
              <span>コンボ</span>
              <span>+{breakdown.comboBonus}</span>
            </li>
          )}
          {breakdown.dailyMultiplier !== 1 && (
            <li className="result__breakdown-mult">
              <span>きょう最初のレッスン</span>
              <span>×{breakdown.dailyMultiplier}</span>
            </li>
          )}
        </ul>
      </div>

      <p className="result__note">
        ホームで <strong>「ルミにあげる」</strong> を押すと、ルミが育つよ。
      </p>

      <Button size="lg" fullWidth onClick={onDone}>
        ルミに会いに行く
      </Button>
    </div>
  );
}
