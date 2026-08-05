/**
 * 文法解説の表示。
 *
 * レッスンで間違えた直後（モーダル）と、ぶんぽう画面の一覧の両方で使う。
 * 同じ見た目にすることで、「あのとき読んだ説明」を後から探しやすくする。
 */

import type { GrammarPoint } from '@/domain/types';
import './GrammarCard.css';

export interface GrammarCardProps {
  readonly point: GrammarPoint;
  /** 折りたたみ表示にするか。一覧では畳み、モーダルでは開いておく。 */
  readonly collapsible?: boolean;
  readonly open?: boolean;
  readonly onToggle?: () => void;
  /** 学習の状況（一覧でのみ表示）。 */
  readonly status?: GrammarStatus;
}

export type GrammarStatus = 'new' | 'learning' | 'mastered';

const STATUS_LABEL: Record<GrammarStatus, string> = {
  new: 'これから',
  learning: '学習中',
  mastered: '定着',
};

export function GrammarCard({
  point,
  collapsible = false,
  open = true,
  onToggle,
  status,
}: GrammarCardProps) {
  const body = (
    <div className="grammar__body">
      {point.explanation.map((paragraph, i) => (
        <p key={i} className="grammar__text">
          {paragraph}
        </p>
      ))}

      <ul className="grammar__examples">
        {point.examples.map((ex) => (
          <li key={ex.text} className="grammar__example">
            <span className="grammar__example-text" lang="zh">
              {ex.text}
            </span>
            <span className="grammar__example-reading">{ex.reading}</span>
            <span className="grammar__example-ja">{ex.translation}</span>
          </li>
        ))}
      </ul>

      {point.pitfalls && point.pitfalls.length > 0 && (
        <div className="grammar__pitfalls">
          <p className="grammar__pitfalls-head">
            <span aria-hidden="true">⚠️</span> よくある間違い
          </p>
          <ul>
            {point.pitfalls.map((p) => (
              <li key={p} className="grammar__pitfall">
                {p}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const head = (
    <>
      <div className="grammar__head-main">
        <p className="grammar__title">{point.title}</p>
        <p className="grammar__pattern" lang="zh">
          {point.pattern}
        </p>
      </div>
      {status && (
        <span className={`grammar__status grammar__status--${status}`}>
          {STATUS_LABEL[status]}
        </span>
      )}
    </>
  );

  return (
    <article className={`grammar ${open ? 'grammar--open' : ''}`}>
      {collapsible ? (
        <button
          className="grammar__head grammar__head--button"
          onClick={onToggle}
          aria-expanded={open}
          type="button"
        >
          {head}
          <span className="grammar__chevron" aria-hidden="true">
            {open ? '▲' : '▼'}
          </span>
        </button>
      ) : (
        <div className="grammar__head">{head}</div>
      )}

      <p className="grammar__summary">{point.summary}</p>
      {(!collapsible || open) && body}
    </article>
  );
}
