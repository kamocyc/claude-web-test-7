/**
 * ホーム画面 — ルミの居室。
 *
 * この画面の役割は「会いに来た」という体験そのもの。
 * 数字（Lv・GP・ストリーク）は主役ではなく、ルミの状態を説明する脇役として配置する。
 */

import { useMemo } from 'react';
import { Lumi } from '@/components/character/Lumi';
import { SpeechBubble } from '@/components/character/SpeechBubble';
import { Button } from '@/components/ui/Button';
import { Panel, ProgressBar, StatChip } from '@/components/ui/Panel';
import { useAppStore } from '@/store/appStore';
import { cardsFor, packsFor } from '@/data/deck';
import { courseOf } from '@/data/courses';
import { domainOf } from '@/data/packs';
import { unlocksFor } from '@/data/unlocks';
import { bondFromTotalXp, bondTitle } from '@/domain/bond';
import { levelFromTotalGp, stageProgress } from '@/domain/growth';
import { moodLabel, expressionFor } from '@/domain/mood';
import { countDue, countMastered } from '@/domain/srs';
import { speakAsLumi } from '@/services/speech';
import './HomeScreen.css';

export interface HomeScreenProps {
  /** `packId` を渡すと、その分野のカードだけでレッスンを始める。 */
  readonly onStartLesson: (packId?: string) => void;
  readonly onOpenChat: () => void;
}

export function HomeScreen({ onStartLesson, onOpenChat }: HomeScreenProps) {
  const character = useAppStore((s) => s.character);
  const streak = useAppStore((s) => s.streak);
  const progress = useAppStore((s) => s.progress);
  const courseId = useAppStore((s) => s.courseId);
  const totalStudyDays = useAppStore((s) => s.totalStudyDays);
  const speech = useAppStore((s) => s.speech);
  const settings = useAppStore((s) => s.settings);
  const feed = useAppStore((s) => s.feed);
  const pet = useAppStore((s) => s.pet);

  const progressMap = useMemo(() => new Map(Object.entries(progress)), [progress]);
  const course = courseOf(courseId);
  const courseCards = cardsFor(courseId);
  const packs = packsFor(courseId);
  // 成長段階は「おぼえたことばの総数」で決まる。コースをまたいで合算する。
  const mastered = countMastered(progressMap);
  const due = countDue(progressMap, Date.now());
  // 一方、デッキの消化状況は学習中のコースだけを見せる。
  const seenInCourse = useMemo(
    () => courseCards.filter((c) => (progressMap.get(c.id)?.stage ?? 'new') !== 'new').length,
    [courseCards, progressMap],
  );

  const level = levelFromTotalGp(character.totalGp);
  const bond = bondFromTotalXp(character.bondXp);
  // 表示中の段階を基準にする。条件を満たしていても、進化は GP を与えるまで起こらない。
  const stage = stageProgress(mastered, totalStudyDays, character.stageIndex);
  const accessories = unlocksFor(bond.level)
    .filter((u) => u.kind === 'accessory')
    .map((u) => u.id);

  const expression = speech?.expression ?? expressionFor(character.mood);
  const hasGp = character.pendingGp > 0;

  const handleFeed = () => {
    const outcome = feed();
    if (outcome.gpGiven > 0 && settings.voiceEnabled) {
      // 発話はストアが更新したセリフを読む。次フレームで確実に反映されるよう遅延させる。
      window.setTimeout(() => {
        const line = useAppStore.getState().speech;
        if (line) speakAsLumi(line.text);
      }, 60);
    }
  };

  const handlePet = () => {
    pet();
    if (settings.voiceEnabled) {
      window.setTimeout(() => {
        const line = useAppStore.getState().speech;
        if (line) speakAsLumi(line.text);
      }, 60);
    }
  };

  return (
    <div className="home">
      {/* --- ステージ（ルミの居室） --- */}
      <div className={`home__stage home__stage--${moodClass(character.mood)}`}>
        <div className="home__sky" aria-hidden="true">
          {STARS.map((s, i) => (
            <span
              key={i}
              className="home__star"
              style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}s` }}
            />
          ))}
        </div>

        <div className="home__stage-top">
          <div className="home__stage-badge">
            <span className="home__stage-name">{stage.current.name}</span>
            <span className="home__stage-level">Lv.{level.level}</span>
          </div>
          <div className="home__mood" title={`きげん ${character.mood}/100`}>
            <span className="home__mood-icon" aria-hidden="true">
              {moodIcon(character.mood)}
            </span>
            <span className="home__mood-label">{moodLabel(character.mood)}</span>
          </div>
        </div>

        <Lumi
          stageIndex={character.stageIndex}
          expression={expression}
          size={230}
          accessories={accessories}
          onPoke={handlePet}
          ariaLabel={`ルミ（${stage.current.name}・${moodLabel(character.mood)}）。押すとなでられます`}
        />

        {speech && (
          <div className="home__bubble">
            <SpeechBubble
              text={speech.text}
              speechKey={speech.at}
              animated={!settings.reducedMotion}
              onSpeak={settings.voiceEnabled ? () => speakAsLumi(speech.text) : undefined}
            />
          </div>
        )}
      </div>

      {/* --- 育成ポイントを与える --- */}
      <Panel tone={hasGp ? 'accent' : 'default'} className="home__feed">
        <div className="home__feed-row">
          <div className="home__feed-info">
            <p className="home__feed-label">育成ポイント</p>
            <p className={`home__feed-value ${hasGp ? 'home__feed-value--ready' : ''}`}>
              {character.pendingGp}
              <span className="home__feed-unit">GP</span>
            </p>
          </div>
          <Button variant={hasGp ? 'primary' : 'secondary'} disabled={!hasGp} onClick={handleFeed}>
            {hasGp ? 'ルミにあげる' : 'まだないよ'}
          </Button>
        </div>
        <ProgressBar
          value={level.progress}
          size="sm"
          tone="primary"
          label={`Lv.${level.level}`}
          caption={
            level.neededForNext === 0
              ? 'カンスト'
              : `${level.intoLevel} / ${level.neededForNext} GP`
          }
        />
      </Panel>

      {/* --- 今日のようす --- */}
      <div className="home__stats">
        <StatChip icon="🔥" value={`${streak.current}日`} label="ストリーク" tone="gold" />
        <StatChip icon="📖" value={mastered} label="おぼえた語" tone="primary" />
        <StatChip icon="🔁" value={due} label="復習まち" tone={due > 0 ? 'accent' : 'plain'} />
      </div>

      {/* --- 行動 --- */}
      <div className="home__actions">
        <Button size="lg" fullWidth onClick={() => onStartLesson()} icon="✏️">
          {due > 0 ? `復習する（${due}）` : 'レッスンをはじめる'}
        </Button>
        <Button size="lg" fullWidth variant="secondary" onClick={onOpenChat} icon="💬">
          ルミとはなす
        </Button>
      </div>

      {/* --- 分野べつレッスン --- */}
      <Panel title="分野べつレッスン" subtitle="興味のあるところから、つまみ食いで">
        <ul className="home__packs">
          {packs.map((pack) => {
            const domain = domainOf(pack.domain);
            const learned = pack.cardIds.filter(
              (id) => (progressMap.get(id)?.stage ?? 'new') !== 'new',
            ).length;
            return (
              <li key={pack.id}>
                <button
                  className="home__pack"
                  onClick={() => onStartLesson(pack.id)}
                  type="button"
                >
                  <span className="home__pack-icon" aria-hidden="true">
                    {pack.icon}
                  </span>
                  <span className="home__pack-body">
                    <span className="home__pack-name">{domain?.name ?? pack.title}</span>
                    <span className="home__pack-desc">{domain?.description ?? pack.subtitle}</span>
                  </span>
                  <span className="home__pack-count">
                    {learned}/{pack.cardIds.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* --- 成長のようす --- */}
      <Panel title="つぎの成長まで">
        <div className="home__growth">
          <ProgressBar
            value={stage.wordProgress}
            tone="success"
            size="sm"
            label="ことばの数"
            caption={
              stage.next ? `あと ${stage.wordsRemaining} 語` : '最終形態に到達しています'
            }
          />
          <ProgressBar
            value={stage.dayProgress}
            tone="gold"
            size="sm"
            label="いっしょに過ごした日"
            caption={stage.next ? `あと ${stage.daysRemaining} 日` : `通算 ${totalStudyDays} 日`}
          />
        </div>
        {stage.next && (
          <p className={`home__growth-note ${stage.readyToEvolve ? 'home__growth-note--ready' : ''}`}>
            {stage.readyToEvolve ? (
              <>
                じゅんび完了！<strong>育成ポイントをあげる</strong>と
                <strong>{stage.next.name}</strong> になれるよ。
              </>
            ) : (
              <>
                <strong>{stage.next.name}</strong> になるには、ことばと日数の
                <strong>どちらも</strong>必要だよ。
              </>
            )}
          </p>
        )}
      </Panel>

      {/* --- 親愛度 --- */}
      <Panel title="親愛度">
        <div className="home__bond">
          <div className="home__bond-head">
            <span className="home__bond-level">Lv.{bond.level}</span>
            <span className="home__bond-title">{bondTitle(bond.level)}</span>
          </div>
          <ProgressBar
            value={bond.progress}
            tone="accent"
            caption={bond.isMax ? 'MAX' : `${bond.intoLevel} / ${bond.neededForNext}`}
          />
          <p className="home__bond-hint">
            レッスン・チャット・なでなでで深まる。次のレベルで新しい反応が解放されるよ。
          </p>
        </div>
      </Panel>

      <p className="home__footnote">
        {course.emoji} {course.name}
        {course.curriculum && (
          <span className="home__syllabus">{course.curriculum.label} 準拠</span>
        )}
        ／ デッキ全 {courseCards.length} 語 ／ 学習に着手 {seenInCourse} 語 ／ 通算{' '}
        {totalStudyDays} 日
      </p>
    </div>
  );
}

function moodClass(mood: number): string {
  if (mood >= 85) return 'radiant';
  if (mood >= 65) return 'happy';
  if (mood >= 45) return 'neutral';
  if (mood >= 25) return 'lonely';
  return 'sad';
}

function moodIcon(mood: number): string {
  if (mood >= 85) return '✨';
  if (mood >= 65) return '😊';
  if (mood >= 45) return '🙂';
  if (mood >= 25) return '🥺';
  return '😢';
}

/** 背景の星。座標を固定して再レンダリングでちらつかないようにする。 */
const STARS = [
  { x: 12, y: 18, d: 0 },
  { x: 28, y: 9, d: 0.8 },
  { x: 46, y: 22, d: 1.6 },
  { x: 68, y: 12, d: 0.4 },
  { x: 84, y: 26, d: 2.1 },
  { x: 92, y: 8, d: 1.2 },
  { x: 6, y: 40, d: 2.6 },
  { x: 76, y: 44, d: 1.9 },
];
