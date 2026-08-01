/**
 * ルミの本体。成長段階（0〜6）で体つきが変わり、表情で顔が変わる。
 *
 * アセットを持たず全て SVG で描く方針。理由:
 *  - 段階 × 表情 × アクセサリの組み合わせ爆発を画像で持つと管理が破綻する
 *  - 任意サイズで破綻せず、テーマ変数で配色を追従できる
 *  - バンドルサイズに効く
 */

import { useEffect, useId, useMemo, useState } from 'react';
import type { Expression } from '@/domain/types';
import { LumiFace } from './LumiFace';
import './Lumi.css';

export interface LumiProps {
  readonly stageIndex: number;
  readonly expression: Expression;
  /** 表示サイズ（px）。 */
  readonly size?: number;
  /** 解放済みアクセサリ ID。 */
  readonly accessories?: readonly string[];
  /** 呼吸アニメーションを止める。 */
  readonly still?: boolean;
  /** クリック（なでる）ハンドラ。 */
  readonly onPoke?: () => void;
  readonly ariaLabel?: string;
}

interface StageShape {
  /** 体の半径（viewBox 100 中心基準）。 */
  readonly bodyRx: number;
  readonly bodyRy: number;
  readonly faceScale: number;
  readonly hasLeaves: boolean;
  readonly hasLimbs: boolean;
  readonly hasEars: boolean;
  readonly hasGlasses: boolean;
  readonly hasRunes: boolean;
  readonly hasWings: boolean;
}

const SHAPES: readonly StageShape[] = [
  { bodyRx: 30, bodyRy: 34, faceScale: 0.62, hasLeaves: true, hasLimbs: false, hasEars: false, hasGlasses: false, hasRunes: false, hasWings: false },
  { bodyRx: 36, bodyRy: 38, faceScale: 0.76, hasLeaves: true, hasLimbs: false, hasEars: false, hasGlasses: false, hasRunes: false, hasWings: false },
  { bodyRx: 41, bodyRy: 42, faceScale: 0.88, hasLeaves: false, hasLimbs: true, hasEars: true, hasGlasses: false, hasRunes: false, hasWings: false },
  { bodyRx: 46, bodyRy: 46, faceScale: 1, hasLeaves: false, hasLimbs: true, hasEars: true, hasGlasses: false, hasRunes: false, hasWings: false },
  { bodyRx: 48, bodyRy: 48, faceScale: 1.02, hasLeaves: false, hasLimbs: true, hasEars: true, hasGlasses: true, hasRunes: false, hasWings: false },
  { bodyRx: 50, bodyRy: 50, faceScale: 1.05, hasLeaves: false, hasLimbs: true, hasEars: true, hasGlasses: false, hasRunes: true, hasWings: false },
  { bodyRx: 52, bodyRy: 52, faceScale: 1.08, hasLeaves: false, hasLimbs: true, hasEars: true, hasGlasses: false, hasRunes: true, hasWings: true },
];

/** 段階 5 以降でまとう文字のオーラ。学習できる言語の文字を散らす。 */
const RUNES = ['A', 'あ', '好', 'ん', 'B', 'こ', '你', 'と', 'ば'];

function useBlink(enabled: boolean): boolean {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let openTimer: number | undefined;

    const schedule = (): number =>
      window.setTimeout(
        () => {
          setBlinking(true);
          openTimer = window.setTimeout(() => {
            setBlinking(false);
            timer = schedule();
          }, 130);
        },
        // 一定間隔だと機械的に見えるので、5〜9 秒でばらつかせる。
        4800 + Math.random() * 4200,
      );

    let timer = schedule();
    return () => {
      window.clearTimeout(timer);
      if (openTimer !== undefined) window.clearTimeout(openTimer);
    };
  }, [enabled]);

  return blinking;
}

export function Lumi({
  stageIndex,
  expression,
  size = 200,
  accessories = [],
  still = false,
  onPoke,
  ariaLabel,
}: LumiProps) {
  const uid = useId().replace(/:/g, '');
  const shape = SHAPES[Math.min(Math.max(stageIndex, 0), SHAPES.length - 1)]!;
  const blinking = useBlink(!still);

  const cx = 100;
  const cy = 104;
  const faceCy = cy - shape.bodyRy * 0.12;

  const hasHat = accessories.includes('acc-hat');
  // 頭に載せるものは 1 つだけ。両方あるときは上位のぼうしを優先する。
  const hasRibbon = accessories.includes('acc-ribbon') && !hasHat;
  const hasBondGlow = accessories.includes('acc-bond');

  const runePositions = useMemo(
    () =>
      RUNES.map((ch, i) => {
        const angle = (Math.PI * 2 * i) / RUNES.length;
        return {
          ch,
          x: cx + Math.cos(angle) * (shape.bodyRx + 26),
          y: cy + Math.sin(angle) * (shape.bodyRy + 22),
          delay: `${i * 0.35}s`,
        };
      }),
    [shape.bodyRx, shape.bodyRy],
  );

  const Wrapper = onPoke ? 'button' : 'div';

  return (
    <Wrapper
      className={`lumi ${onPoke ? 'lumi--interactive' : ''} ${still ? '' : 'lumi--alive'}`}
      style={{ width: size, height: size }}
      onClick={onPoke}
      type={onPoke ? 'button' : undefined}
      aria-label={onPoke ? (ariaLabel ?? 'ルミをなでる') : undefined}
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        role="img"
        aria-label={ariaLabel ?? `ルミ（${expression}）`}
        className="lumi__svg"
      >
        <defs>
          <radialGradient id={`body-${uid}`} cx="42%" cy="32%" r="72%">
            <stop offset="0%" stopColor="var(--lumi-body-1)" />
            <stop offset="58%" stopColor="var(--lumi-body-2)" />
            <stop offset="100%" stopColor="var(--lumi-body-3)" />
          </radialGradient>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--lumi-glow)" stopOpacity="0.5" />
            <stop offset="70%" stopColor="var(--lumi-glow)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--lumi-glow)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* オーラ */}
        <circle
          cx={cx}
          cy={cy}
          r={shape.bodyRx + (hasBondGlow ? 46 : 30)}
          fill={`url(#glow-${uid})`}
          className="lumi__aura"
        />

        {/* 翼（最終形態） */}
        {shape.hasWings && (
          <g className="lumi__wings" opacity={0.9}>
            <path
              d={`M ${cx - shape.bodyRx + 6} ${cy - 6}
                  q -46 -34 -58 4 q 22 6 26 22 q 16 -14 32 -8 z`}
              fill="var(--lumi-body-1)"
              opacity={0.85}
            />
            <path
              d={`M ${cx + shape.bodyRx - 6} ${cy - 6}
                  q 46 -34 58 4 q -22 6 -26 22 q -16 -14 -32 -8 z`}
              fill="var(--lumi-body-1)"
              opacity={0.85}
            />
          </g>
        )}

        {/* 文字のオーラ */}
        {shape.hasRunes && (
          <g className="lumi__runes">
            {runePositions.map((r) => (
              <text
                key={r.ch}
                x={r.x}
                y={r.y}
                fontSize={13}
                fontWeight={800}
                textAnchor="middle"
                fill="var(--lumi-body-2)"
                opacity={0.55}
                style={{ animationDelay: r.delay }}
              >
                {r.ch}
              </text>
            ))}
          </g>
        )}

        {/* しっぽ */}
        {shape.hasLimbs && (
          <path
            className="lumi__tail"
            d={`M ${cx + shape.bodyRx - 4} ${cy + 14}
                q 26 4 30 -22 q -3 22 -18 26 z`}
            fill="var(--lumi-body-2)"
          />
        )}

        {/* 耳 */}
        {shape.hasEars && (
          <g>
            <path
              d={`M ${cx - shape.bodyRx * 0.62} ${cy - shape.bodyRy * 0.82}
                  q -6 -26 10 -30 q 6 14 6 26 z`}
              fill="var(--lumi-body-2)"
            />
            <path
              d={`M ${cx + shape.bodyRx * 0.62} ${cy - shape.bodyRy * 0.82}
                  q 6 -26 -10 -30 q -6 14 -6 26 z`}
              fill="var(--lumi-body-2)"
            />
          </g>
        )}

        {/* 手足 */}
        {shape.hasLimbs && (
          <g fill="var(--lumi-body-2)">
            <ellipse cx={cx - shape.bodyRx - 2} cy={cy + 12} rx={9} ry={7} />
            <ellipse cx={cx + shape.bodyRx + 2} cy={cy + 12} rx={9} ry={7} />
            <ellipse cx={cx - 16} cy={cy + shape.bodyRy + 2} rx={11} ry={7} />
            <ellipse cx={cx + 16} cy={cy + shape.bodyRy + 2} rx={11} ry={7} />
          </g>
        )}

        {/* 体 */}
        <ellipse cx={cx} cy={cy} rx={shape.bodyRx} ry={shape.bodyRy} fill={`url(#body-${uid})`} />
        {/* 体のハイライト。丸みと柔らかさを出す。 */}
        <ellipse
          cx={cx - shape.bodyRx * 0.3}
          cy={cy - shape.bodyRy * 0.42}
          rx={shape.bodyRx * 0.34}
          ry={shape.bodyRy * 0.22}
          fill="#fff"
          opacity={0.28}
        />

        {/* 双葉（幼年期） */}
        {shape.hasLeaves && (
          <g className="lumi__leaves">
            <path
              d={`M ${cx - 2} ${cy - shape.bodyRy - 2}
                  q -20 -6 -20 -20 q 18 -2 20 18 z`}
              fill="var(--lumi-leaf-1)"
            />
            <path
              d={`M ${cx + 2} ${cy - shape.bodyRy - 2}
                  q 20 -6 20 -20 q -18 -2 -20 18 z`}
              fill="var(--lumi-leaf-2)"
            />
            <rect x={cx - 1.6} y={cy - shape.bodyRy - 12} width={3.2} height={12} rx={1.6} fill="var(--lumi-leaf-3)" />
          </g>
        )}

        {/* 顔 */}
        <LumiFace
          expression={expression}
          blinking={blinking}
          cx={cx}
          cy={faceCy}
          scale={shape.faceScale}
        />

        {/* めがね（学者期） */}
        {shape.hasGlasses && (
          <g stroke="var(--c-text)" strokeWidth={2.2} fill="none" opacity={0.8}>
            <circle cx={cx - 18 * shape.faceScale} cy={faceCy} r={12 * shape.faceScale} />
            <circle cx={cx + 18 * shape.faceScale} cy={faceCy} r={12 * shape.faceScale} />
            <path
              d={`M ${cx - 6 * shape.faceScale} ${faceCy} h ${12 * shape.faceScale}`}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* リボン */}
        {hasRibbon && (
          <g transform={`translate(${cx + shape.bodyRx * 0.5}, ${cy - shape.bodyRy - 2})`}>
            <path d="M 0 0 q -14 -9 -15 3 q 1 11 15 3 z" fill="var(--c-accent)" />
            <path d="M 0 0 q 14 -9 15 3 q -1 11 -15 3 z" fill="var(--c-accent)" />
            <circle cx={0} cy={3} r={4} fill="#ffd0de" />
          </g>
        )}

        {/* まほうのぼうし */}
        {hasHat && (
          <g transform={`translate(${cx}, ${cy - shape.bodyRy - 4})`}>
            <ellipse cx={0} cy={2} rx={30} ry={7} fill="var(--c-primary-strong)" />
            <path d="M -17 2 q 3 -34 17 -38 q 14 4 17 38 z" fill="var(--c-primary)" />
            <circle cx={2} cy={-32} r={4.5} fill="var(--c-gold)" />
            <path d="M -17 2 q 17 6 34 0 q -17 4 -34 0 z" fill="var(--c-gold)" opacity={0.9} />
          </g>
        )}

        {/* きずなの光 */}
        {hasBondGlow && (
          <g className="lumi__bond-ring">
            <circle
              cx={cx}
              cy={cy}
              r={shape.bodyRx + 20}
              fill="none"
              stroke="var(--c-gold)"
              strokeWidth={1.6}
              strokeDasharray="4 10"
              opacity={0.75}
            />
          </g>
        )}
      </svg>
    </Wrapper>
  );
}
