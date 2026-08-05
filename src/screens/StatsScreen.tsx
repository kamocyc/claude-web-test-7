/**
 * 学習記録画面。
 *
 * 「がんばりが可視化される」ことが継続の支えになるので、
 * 直近 5 週間のヒートマップ、語彙の内訳、SRS の状態をまとめて見せる。
 */

import { useMemo } from 'react';
import { Panel, ProgressBar, StatChip } from '@/components/ui/Panel';
import { useAppStore } from '@/store/appStore';
import { cardsFor, packsFor, unitsFor } from '@/data/deck';
import { courseOf } from '@/data/courses';
import { countDue, overallRetention, retentionOf } from '@/domain/srs';
import { addDays, dayKeyOf, daysBetween, formatRelativeDay } from '@/domain/time';
import type { CardProgress, CardStage, Unit } from '@/domain/types';
import './StatsScreen.css';

const WEEKS = 5;
const STAGE_LABEL: Record<CardStage, string> = {
  new: 'みがくしゅう',
  learning: 'がくしゅう中',
  review: 'ふくしゅう中',
  mastered: 'おぼえた',
};

export function StatsScreen() {
  const progress = useAppStore((s) => s.progress);
  const courseId = useAppStore((s) => s.courseId);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const streak = useAppStore((s) => s.streak);
  const totalStudyDays = useAppStore((s) => s.totalStudyDays);
  const character = useAppStore((s) => s.character);

  const course = courseOf(courseId);
  const cards = cardsFor(courseId);
  const units = unitsFor(courseId);
  const packs = packsFor(courseId);
  const now = Date.now();
  const today = dayKeyOf(now);
  const progressMap = useMemo(() => new Map(Object.entries(progress)), [progress]);

  const byStage = useMemo(() => {
    const counts: Record<CardStage, number> = { new: 0, learning: 0, review: 0, mastered: 0 };
    for (const card of cards) {
      const p = progressMap.get(card.id);
      counts[p?.stage ?? 'new'] += 1;
    }
    return counts;
  }, [progressMap, cards]);

  const logByDay = useMemo(
    () => new Map(dailyLogs.map((l) => [l.day, l])),
    [dailyLogs],
  );

  /** 直近 WEEKS 週ぶんのマス目。今日が右下に来るように並べる。 */
  const heatmap = useMemo(() => {
    const cells: { day: string; intensity: number; isToday: boolean }[] = [];
    const span = WEEKS * 7;
    for (let i = span - 1; i >= 0; i -= 1) {
      const day = addDays(today, -i);
      const log = logByDay.get(day);
      const total = log?.total ?? 0;
      const intensity = total === 0 ? 0 : total >= 24 ? 4 : total >= 16 ? 3 : total >= 8 ? 2 : 1;
      cells.push({ day, intensity, isToday: day === today });
    }
    return cells;
  }, [today, logByDay]);

  const retention = overallRetention(cards, progressMap);
  const due = countDue(progressMap, now);
  const totalAnswers = dailyLogs.reduce((s, l) => s + l.total, 0);
  const totalCorrect = dailyLogs.reduce((s, l) => s + l.correct, 0);
  const accuracy = totalAnswers === 0 ? 0 : totalCorrect / totalAnswers;
  const totalGpEarned = dailyLogs.reduce((s, l) => s + l.gpEarned, 0);

  /** 次に復習が来るカード。「いつまた会えるか」を示す。 */
  const upcoming = useMemo(() => {
    const items: { front: string; dueAt: number }[] = [];
    for (const card of cards) {
      const p = progressMap.get(card.id);
      if (!p || p.stage === 'new' || p.dueAt <= now) continue;
      items.push({ front: card.front, dueAt: p.dueAt });
    }
    return items.sort((a, b) => a.dueAt - b.dueAt).slice(0, 5);
  }, [progressMap, now, cards]);

  return (
    <div className="stats">
      <div className="stats__chips">
        <StatChip icon="🔥" value={`${streak.current}日`} label="いま連続" tone="gold" />
        <StatChip icon="🏆" value={`${streak.longest}日`} label="さいこう記録" tone="plain" />
        <StatChip icon="❄️" value={streak.freezes} label="フリーズ" tone="primary" />
        <StatChip icon="📅" value={`${totalStudyDays}日`} label="通算学習日" tone="plain" />
      </div>

      <Panel title={`学習カレンダー（直近 ${WEEKS} 週間）`}>
        <div className="stats__heatmap" role="img" aria-label="直近5週間の学習量ヒートマップ">
          {heatmap.map((c) => (
            <span
              key={c.day}
              className={`stats__cell stats__cell--${c.intensity} ${
                c.isToday ? 'stats__cell--today' : ''
              }`}
              title={`${formatRelativeDay(c.day, today)}: ${logByDay.get(c.day)?.total ?? 0} 問`}
            />
          ))}
        </div>
        <div className="stats__legend">
          <span>すくない</span>
          <span className="stats__cell stats__cell--0" />
          <span className="stats__cell stats__cell--1" />
          <span className="stats__cell stats__cell--2" />
          <span className="stats__cell stats__cell--3" />
          <span className="stats__cell stats__cell--4" />
          <span>おおい</span>
        </div>
      </Panel>

      <Panel title="ことばの状態">
        <ul className="stats__stages">
          {(['mastered', 'review', 'learning', 'new'] as CardStage[]).map((stage) => (
            <li key={stage} className="stats__stage">
              <span className={`stats__stage-dot stats__stage-dot--${stage}`} />
              <span className="stats__stage-label">{STAGE_LABEL[stage]}</span>
              <span className="stats__stage-value">{byStage[stage]}</span>
            </li>
          ))}
        </ul>
        <ProgressBar
          value={retention}
          tone="success"
          label="ぜんたいの定着度"
          caption={`${Math.round(retention * 100)}%`}
        />
      </Panel>

      <Panel title="単元" subtitle={course.curriculum?.source}>
        <ul className="stats__units">
          {units.map((unit) => (
            <UnitRow key={unit.id} unit={unit} progressMap={progressMap} tone="primary" />
          ))}
        </ul>
      </Panel>

      {packs.length > 0 && (
        <Panel title="分野べつパック" subtitle="本編の進みぐあいとは別に数えています">
          <ul className="stats__units">
            {packs.map((pack) => (
              <UnitRow key={pack.id} unit={pack} progressMap={progressMap} tone="accent" />
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="つみあげ">
        <ul className="stats__totals">
          <li>
            <span>のべ回答数</span>
            <span>{totalAnswers} 問</span>
          </li>
          <li>
            <span>通算正解率</span>
            <span>{Math.round(accuracy * 100)}%</span>
          </li>
          <li>
            <span>獲得した育成ポイント</span>
            <span>{totalGpEarned} GP</span>
          </li>
          <li>
            <span>ルミに与えた合計</span>
            <span>{character.totalGp} GP</span>
          </li>
          <li>
            <span>いま復習まち</span>
            <span>{due} 語</span>
          </li>
        </ul>
      </Panel>

      {upcoming.length > 0 && (
        <Panel title="つぎの復習">
          <ul className="stats__upcoming">
            {upcoming.map((u) => (
              <li key={u.front}>
                <span className="stats__upcoming-word">{u.front}</span>
                <span className="stats__upcoming-when">
                  {relativeDue(u.dueAt, now)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function relativeDue(dueAt: number, now: number): string {
  const days = daysBetween(dayKeyOf(now), dayKeyOf(dueAt));
  if (days <= 0) return 'まもなく';
  if (days === 1) return 'あした';
  return `${days}日後`;
}

interface UnitRowProps {
  readonly unit: Unit;
  readonly progressMap: ReadonlyMap<string, CardProgress>;
  readonly tone: 'primary' | 'accent';
}

/** 単元 1 行。定着度はその単元のカードの平均で出す。 */
function UnitRow({ unit, progressMap, tone }: UnitRowProps) {
  const learned = unit.cardIds
    .map((id) => progressMap.get(id))
    .filter((p): p is CardProgress => p !== undefined);
  const value =
    unit.cardIds.length === 0
      ? 0
      : learned.reduce((s, p) => s + retentionOf(p), 0) / unit.cardIds.length;

  return (
    <li className="stats__unit">
      <span className="stats__unit-icon" aria-hidden="true">
        {unit.icon}
      </span>
      <div className="stats__unit-body">
        <div className="stats__unit-head">
          <span className="stats__unit-title">
            {unit.lessonNo !== undefined && (
              <span className="stats__unit-no">第{unit.lessonNo}课</span>
            )}
            {unit.title}
          </span>
          <span className="stats__unit-pct">{Math.round(value * 100)}%</span>
        </div>
        <ProgressBar value={value} size="sm" tone={tone} />
      </div>
    </li>
  );
}
