/**
 * ルミの顔パーツ。表情ごとに目・口・ほっぺを描き分ける。
 *
 * 「かわいさ」は主に次の 3 点で作っている:
 *  1. 目が大きく、下寄りに配置される（幼児体型の比率）
 *  2. ハイライトを 2 つ入れて瞳を潤ませる
 *  3. 口は小さく、輪郭に丸みを持たせる
 */

import type { Expression } from '@/domain/types';

interface FaceProps {
  readonly expression: Expression;
  /** まばたき中は目を閉じる。 */
  readonly blinking: boolean;
  /** 顔の中心 x, y と大きさの基準。 */
  readonly cx: number;
  readonly cy: number;
  readonly scale: number;
}

const EYE = 'var(--lumi-eye)';
const CHEEK = 'var(--lumi-cheek)';

/** 目を閉じた弧（まばたき・照れ・得意げで共有）。 */
function ClosedEye({ x, y, s, flip = false }: { x: number; y: number; s: number; flip?: boolean }) {
  const w = 9 * s;
  const h = 5 * s;
  const d = flip
    ? `M ${x - w} ${y + h * 0.4} q ${w} ${-h * 1.6} ${w * 2} 0`
    : `M ${x - w} ${y - h * 0.2} q ${w} ${h * 1.4} ${w * 2} 0`;
  return (
    <path d={d} stroke={EYE} strokeWidth={2.6 * s} strokeLinecap="round" fill="none" />
  );
}

function OpenEye({
  x,
  y,
  s,
  rx = 6.5,
  ry = 8.5,
  sparkle = true,
}: {
  x: number;
  y: number;
  s: number;
  rx?: number;
  ry?: number;
  sparkle?: boolean;
}) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx * s} ry={ry * s} fill={EYE} />
      {sparkle && (
        <>
          <ellipse
            cx={x - rx * s * 0.32}
            cy={y - ry * s * 0.36}
            rx={rx * s * 0.34}
            ry={ry * s * 0.3}
            fill="#fff"
            opacity={0.95}
          />
          <circle cx={x + rx * s * 0.34} cy={y + ry * s * 0.3} r={rx * s * 0.17} fill="#fff" opacity={0.6} />
        </>
      )}
    </g>
  );
}

/** うるうるした目。ハイライトを大きく取り、下まぶたを描いて涙をためる。 */
function TearyEye({ x, y, s, flip = false }: { x: number; y: number; s: number; flip?: boolean }) {
  const dir = flip ? -1 : 1;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={7.5 * s} ry={9.5 * s} fill={EYE} />
      <ellipse cx={x - 2.6 * s * dir} cy={y - 3.4 * s} rx={3.1 * s} ry={2.7 * s} fill="#fff" />
      <ellipse cx={x + 2.4 * s * dir} cy={y + 3 * s} rx={1.9 * s} ry={1.6 * s} fill="#fff" opacity={0.75} />
      {/* 下まぶたにたまった涙 */}
      <path
        d={`M ${x - 7 * s} ${y + 8.5 * s} q ${7 * s} ${4 * s} ${14 * s} 0`}
        fill="#bfe4ff"
        opacity={0.75}
      />
    </g>
  );
}

function StarEye({ x, y, s }: { x: number; y: number; s: number }) {
  const r = 9 * s;
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.44;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${x + radius * Math.cos(angle)},${y + radius * Math.sin(angle)}`;
  }).join(' ');
  return (
    <g>
      <ellipse cx={x} cy={y} rx={7.4 * s} ry={9 * s} fill={EYE} />
      <polygon points={points} fill="#fff9d6" opacity={0.95} />
    </g>
  );
}

function Cheeks({ cx, cy, s, strong }: { cx: number; cy: number; s: number; strong: boolean }) {
  return (
    <g opacity={strong ? 0.85 : 0.5}>
      <ellipse cx={cx - 25 * s} cy={cy + 9 * s} rx={7.5 * s} ry={5.2 * s} fill={CHEEK} />
      <ellipse cx={cx + 25 * s} cy={cy + 9 * s} rx={7.5 * s} ry={5.2 * s} fill={CHEEK} />
    </g>
  );
}

interface MouthProps {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly expression: Expression;
}

function Mouth({ x, y, s, expression }: MouthProps) {
  const stroke = { stroke: EYE, strokeWidth: 2.4 * s, fill: 'none', strokeLinecap: 'round' as const };

  switch (expression) {
    case 'radiant':
    case 'excited':
      // 大きく開いた口。舌を入れて元気さを出す。
      return (
        <g>
          <path d={`M ${x - 8 * s} ${y} q ${8 * s} ${11 * s} ${16 * s} 0 z`} fill={EYE} />
          <path d={`M ${x - 3.6 * s} ${y + 5.4 * s} q ${3.6 * s} ${4 * s} ${7.2 * s} 0 z`} fill={CHEEK} />
        </g>
      );
    case 'happy':
      return <path d={`M ${x - 7 * s} ${y} q ${7 * s} ${7 * s} ${14 * s} 0`} {...stroke} />;
    case 'proud':
      return <path d={`M ${x - 8 * s} ${y + 1 * s} q ${5 * s} ${6 * s} ${13 * s} ${-2 * s}`} {...stroke} />;
    case 'shy':
      // ちいさな「w」。照れの記号。
      return (
        <path
          d={`M ${x - 6 * s} ${y} q ${3 * s} ${4.5 * s} ${6 * s} 0 q ${3 * s} ${4.5 * s} ${6 * s} 0`}
          {...stroke}
        />
      );
    case 'neutral':
      return <path d={`M ${x - 4.5 * s} ${y + 1 * s} q ${4.5 * s} ${2.6 * s} ${9 * s} 0`} {...stroke} />;
    case 'lonely':
      return <path d={`M ${x - 5.5 * s} ${y + 3 * s} q ${5.5 * s} ${-3 * s} ${11 * s} 0`} {...stroke} />;
    case 'sad':
    case 'pleading':
      return (
        <path
          d={`M ${x - 6 * s} ${y + 4 * s} q ${3 * s} ${-4.5 * s} ${6 * s} 0 q ${3 * s} ${4.5 * s} ${6 * s} ${-1 * s}`}
          {...stroke}
        />
      );
    case 'sleepy':
      return <ellipse cx={x} cy={y + 2 * s} rx={3.4 * s} ry={4.4 * s} fill={EYE} opacity={0.85} />;
    case 'surprised':
      return <ellipse cx={x} cy={y + 2 * s} rx={4.6 * s} ry={5.6 * s} fill={EYE} />;
    default:
      return <path d={`M ${x - 6 * s} ${y} q ${6 * s} ${6 * s} ${12 * s} 0`} {...stroke} />;
  }
}

/** 表情に応じた眉。ないと感情の幅が出ないので、必要な表情にだけ足す。 */
function Brows({ cx, cy, s, expression }: { cx: number; cy: number; s: number; expression: Expression }) {
  const common = { stroke: EYE, strokeWidth: 2.2 * s, fill: 'none', strokeLinecap: 'round' as const, opacity: 0.75 };
  const y = cy - 17 * s;

  switch (expression) {
    case 'sad':
    case 'pleading':
    case 'lonely':
      // ハの字。困り眉。
      return (
        <g>
          <path d={`M ${cx - 24 * s} ${y + 3 * s} q ${5 * s} ${-3.5 * s} ${11 * s} ${1 * s}`} {...common} />
          <path d={`M ${cx + 13 * s} ${y + 4 * s} q ${6 * s} ${-4.5 * s} ${11 * s} ${-1 * s}`} {...common} />
        </g>
      );
    case 'proud':
      return (
        <g>
          <path d={`M ${cx - 24 * s} ${y} q ${5 * s} ${-2.5 * s} ${11 * s} ${-1 * s}`} {...common} />
          <path d={`M ${cx + 13 * s} ${y - 1 * s} q ${6 * s} ${1.5 * s} ${11 * s} ${1 * s}`} {...common} />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <path d={`M ${cx - 24 * s} ${y - 3 * s} q ${5 * s} ${-3 * s} ${11 * s} 0`} {...common} />
          <path d={`M ${cx + 13 * s} ${y - 3 * s} q ${6 * s} ${-3 * s} ${11 * s} 0`} {...common} />
        </g>
      );
    default:
      return null;
  }
}

export function LumiFace({ expression, blinking, cx, cy, scale: s }: FaceProps) {
  const eyeY = cy;
  const eyeDx = 18 * s;
  const mouthY = cy + 17 * s;

  const strongCheeks =
    expression === 'shy' || expression === 'radiant' || expression === 'excited';

  const eyes = (() => {
    if (blinking && expression !== 'sleepy' && expression !== 'shy' && expression !== 'proud') {
      return (
        <>
          <ClosedEye x={cx - eyeDx} y={eyeY} s={s} />
          <ClosedEye x={cx + eyeDx} y={eyeY} s={s} />
        </>
      );
    }

    switch (expression) {
      case 'excited':
        return (
          <>
            <StarEye x={cx - eyeDx} y={eyeY} s={s} />
            <StarEye x={cx + eyeDx} y={eyeY} s={s} />
          </>
        );
      case 'pleading':
      case 'sad':
        return (
          <>
            <TearyEye x={cx - eyeDx} y={eyeY} s={s} />
            <TearyEye x={cx + eyeDx} y={eyeY} s={s} flip />
          </>
        );
      case 'shy':
      case 'proud':
        return (
          <>
            <ClosedEye x={cx - eyeDx} y={eyeY} s={s} flip />
            <ClosedEye x={cx + eyeDx} y={eyeY} s={s} flip />
          </>
        );
      case 'sleepy':
        return (
          <>
            <ClosedEye x={cx - eyeDx} y={eyeY} s={s} />
            <ClosedEye x={cx + eyeDx} y={eyeY} s={s} />
          </>
        );
      case 'lonely':
        return (
          <>
            <OpenEye x={cx - eyeDx} y={eyeY + 1.5 * s} s={s} rx={6} ry={7} />
            <OpenEye x={cx + eyeDx} y={eyeY + 1.5 * s} s={s} rx={6} ry={7} />
          </>
        );
      case 'surprised':
        return (
          <>
            <OpenEye x={cx - eyeDx} y={eyeY} s={s} rx={7.6} ry={10} />
            <OpenEye x={cx + eyeDx} y={eyeY} s={s} rx={7.6} ry={10} />
          </>
        );
      case 'radiant':
        return (
          <>
            <OpenEye x={cx - eyeDx} y={eyeY} s={s} rx={7.2} ry={9.4} />
            <OpenEye x={cx + eyeDx} y={eyeY} s={s} rx={7.2} ry={9.4} />
          </>
        );
      default:
        return (
          <>
            <OpenEye x={cx - eyeDx} y={eyeY} s={s} />
            <OpenEye x={cx + eyeDx} y={eyeY} s={s} />
          </>
        );
    }
  })();

  return (
    <g>
      <Brows cx={cx} cy={cy} s={s} expression={expression} />
      {eyes}
      <Cheeks cx={cx} cy={cy} s={s} strong={strongCheeks} />
      <Mouth x={cx} y={mouthY} s={s} expression={expression} />
      {expression === 'sad' && (
        // 涙のしずく。切実さを一段引き上げる。
        <path
          d={`M ${cx + eyeDx + 6 * s} ${cy + 10 * s}
              q ${2.4 * s} ${5 * s} 0 ${8 * s}
              q ${-2.4 * s} ${-3 * s} 0 ${-8 * s} z`}
          fill="#8fd0ff"
          opacity={0.9}
        />
      )}
      {expression === 'sleepy' && (
        <text
          x={cx + 34 * s}
          y={cy - 18 * s}
          fontSize={14 * s}
          fill="var(--c-text-faint)"
          fontWeight={700}
        >
          zzz
        </text>
      )}
    </g>
  );
}
