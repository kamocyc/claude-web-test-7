/**
 * ぶんぽう画面。
 *
 * 「読める解説」をここに集約する。レッスンで出てくる文法は必ずここに載っており、
 * 間違えた直後に開いた説明を、あとからここで読み返せる。
 *
 * 並び順はカリキュラムの課の順。教材と同じ順序で並んでいないと、
 * 復習したい項目を探せなくなる。
 */

import { useMemo, useState } from 'react';
import { Panel } from '@/components/ui/Panel';
import { GrammarCard, type GrammarStatus } from '@/components/GrammarCard';
import { useAppStore } from '@/store/appStore';
import { courseOf } from '@/data/courses';
import { grammarFor } from '@/data/grammar';
import type { GrammarPoint, Unit } from '@/domain/types';
import './GrammarScreen.css';

/** その文法にどれだけ触れたかを、要となる語の定着で表す。 */
function statusOf(point: GrammarPoint, progress: ReturnType<typeof useProgressMap>): GrammarStatus {
  const p = progress.get(point.anchorCardId);
  if (!p || p.stage === 'new') return 'new';
  if (p.stage === 'mastered') return 'mastered';
  return 'learning';
}

function useProgressMap() {
  const progress = useAppStore((s) => s.progress);
  return useMemo(() => new Map(Object.entries(progress)), [progress]);
}

export function GrammarScreen() {
  const courseId = useAppStore((s) => s.courseId);
  const course = courseOf(courseId);
  const progressMap = useProgressMap();
  const [openId, setOpenId] = useState<string | null>(null);

  const points = grammarFor(courseId);

  /** 単元ごとにまとめる。単元に紐づかない項目は末尾に置く。 */
  const groups = useMemo(() => {
    const byUnit = new Map<string, GrammarPoint[]>();
    for (const point of points) {
      const list = byUnit.get(point.unitId) ?? [];
      list.push(point);
      byUnit.set(point.unitId, list);
    }
    const ordered: { unit: Unit | undefined; points: GrammarPoint[] }[] = [];
    for (const unit of course.units) {
      const list = byUnit.get(unit.id);
      if (list && list.length > 0) {
        ordered.push({ unit, points: list });
        byUnit.delete(unit.id);
      }
    }
    for (const [, list] of byUnit) ordered.push({ unit: undefined, points: list });
    return ordered;
  }, [points, course.units]);

  const counts = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    for (const point of points) {
      const s = statusOf(point, progressMap);
      if (s === 'mastered') mastered += 1;
      else if (s === 'learning') learning += 1;
    }
    return { mastered, learning, total: points.length };
  }, [points, progressMap]);

  return (
    <div className="grammar-screen">
      <Panel title={`${course.name}の文法`}>
        <p className="grammar-screen__lead">
          レッスンに出てくる文法は、ぜんぶここに載っています。
          まちがえたときは、その場でこの解説が開きます。
        </p>
        <div className="grammar-screen__counts">
          <span className="grammar-screen__count">
            <b>{counts.total}</b> 項目
          </span>
          <span className="grammar-screen__count grammar-screen__count--learning">
            学習中 <b>{counts.learning}</b>
          </span>
          <span className="grammar-screen__count grammar-screen__count--mastered">
            定着 <b>{counts.mastered}</b>
          </span>
        </div>
        {course.curriculum && (
          <p className="grammar-screen__source">{course.curriculum.source}</p>
        )}
      </Panel>

      {groups.map(({ unit, points: list }) => (
        <section key={unit?.id ?? 'other'} className="grammar-screen__group">
          <h2 className="grammar-screen__group-head">
            <span className="grammar-screen__group-icon" aria-hidden="true">
              {unit?.icon ?? '📘'}
            </span>
            <span className="grammar-screen__group-title">
              {unit?.lessonNo !== undefined && (
                <span className="grammar-screen__lesson-no">第{unit.lessonNo}课</span>
              )}
              {unit?.title ?? 'そのほか'}
            </span>
          </h2>
          <div className="grammar-screen__list">
            {list.map((point) => (
              <GrammarCard
                key={point.id}
                point={point}
                collapsible
                open={openId === point.id}
                onToggle={() => setOpenId(openId === point.id ? null : point.id)}
                status={statusOf(point, progressMap)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
