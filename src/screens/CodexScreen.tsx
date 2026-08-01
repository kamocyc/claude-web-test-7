/**
 * ずかん画面。成長段階の記録と、親愛度で解放されるものの一覧。
 *
 * 未解放のものも「名前だけ」見せる。何が待っているか分かるほうが、
 * 「あと 1 レベル」の動機になる。ただし中身（セリフ）は伏せる。
 */

import { useMemo, useState } from 'react';
import { Lumi } from '@/components/character/Lumi';
import { Panel, ProgressBar } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/appStore';
import { UNLOCKS, unlocksFor } from '@/data/unlocks';
import { VOICE_LINES } from '@/data/voiceLines';
import { GROWTH_STAGES, stageProgress } from '@/domain/growth';
import { bondFromTotalXp, bondTitle, MAX_BOND_LEVEL } from '@/domain/bond';
import { countMastered } from '@/domain/srs';
import type { UnlockKind } from '@/domain/types';
import { speakAsLumi } from '@/services/speech';
import './CodexScreen.css';

const KIND_LABEL: Record<UnlockKind, string> = {
  expression: '表情',
  voice: 'ボイス',
  accessory: 'アクセサリ',
  topic: '話題',
  background: '背景',
};

export function CodexScreen() {
  const character = useAppStore((s) => s.character);
  const progress = useAppStore((s) => s.progress);
  const totalStudyDays = useAppStore((s) => s.totalStudyDays);
  const settings = useAppStore((s) => s.settings);

  const [preview, setPreview] = useState<number>(character.stageIndex);

  const mastered = countMastered(useMemo(() => new Map(Object.entries(progress)), [progress]));
  const bond = bondFromTotalXp(character.bondXp);
  const stage = stageProgress(mastered, totalStudyDays, character.stageIndex);
  const accessories = unlocksFor(bond.level)
    .filter((u) => u.kind === 'accessory')
    .map((u) => u.id);

  const unlockedVoices = VOICE_LINES.filter((v) => v.bondLevel <= bond.level);

  return (
    <div className="codex">
      {/* --- 成長の記録 --- */}
      <Panel title="成長のきろく">
        <div className="codex__preview">
          <Lumi
            stageIndex={preview}
            expression={preview === character.stageIndex ? 'happy' : 'neutral'}
            size={170}
            accessories={preview === character.stageIndex ? accessories : []}
            still={preview !== character.stageIndex}
          />
          <p className="codex__preview-name">
            {preview <= character.stageIndex ? GROWTH_STAGES[preview]?.name : '？？？'}
          </p>
          <p className="codex__preview-caption">
            {preview <= character.stageIndex
              ? GROWTH_STAGES[preview]?.caption
              : `${GROWTH_STAGES[preview]?.requiredWords} 語 ＆ ${GROWTH_STAGES[preview]?.requiredStudyDays} 日で解放`}
          </p>
        </div>

        <ul className="codex__stages">
          {GROWTH_STAGES.map((s) => {
            const reached = s.index <= character.stageIndex;
            return (
              <li key={s.index}>
                <button
                  className={`codex__stage ${preview === s.index ? 'codex__stage--active' : ''} ${
                    reached ? '' : 'codex__stage--locked'
                  }`}
                  onClick={() => setPreview(s.index)}
                  type="button"
                  aria-label={reached ? s.name : `未到達の段階 ${s.index + 1}`}
                >
                  {reached ? (
                    <Lumi stageIndex={s.index} expression="neutral" size={44} still />
                  ) : (
                    <span className="codex__stage-lock">?</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {stage.next && (
          <div className="codex__next">
            <p className="codex__next-title">つぎは「{stage.next.name}」</p>
            <ProgressBar
              value={stage.wordProgress}
              size="sm"
              tone="success"
              label="ことば"
              caption={`${mastered} / ${stage.next.requiredWords}`}
            />
            <ProgressBar
              value={stage.dayProgress}
              size="sm"
              tone="gold"
              label="日数"
              caption={`${totalStudyDays} / ${stage.next.requiredStudyDays}`}
            />
          </div>
        )}
      </Panel>

      {/* --- 親愛度 --- */}
      <Panel title="親愛度">
        <div className="codex__bond">
          <div className="codex__bond-num">
            <span className="codex__bond-level">{bond.level}</span>
            <span className="codex__bond-max">/ {MAX_BOND_LEVEL}</span>
          </div>
          <div className="codex__bond-info">
            <p className="codex__bond-title">{bondTitle(bond.level)}</p>
            <ProgressBar
              value={bond.progress}
              size="sm"
              tone="accent"
              caption={bond.isMax ? 'MAX' : `あと ${bond.neededForNext - bond.intoLevel}`}
            />
          </div>
        </div>
      </Panel>

      {/* --- 解放コレクション --- */}
      <Panel title="解放されたもの">
        <ul className="codex__unlocks">
          {UNLOCKS.map((u) => {
            const open = u.bondLevel <= bond.level;
            return (
              <li key={u.id} className={`codex__unlock ${open ? '' : 'codex__unlock--locked'}`}>
                <span className="codex__unlock-lv">Lv{u.bondLevel}</span>
                <span className="codex__unlock-main">
                  <span className="codex__unlock-kind">{KIND_LABEL[u.kind]}</span>
                  <span className="codex__unlock-name">{open ? u.name : '？？？'}</span>
                  <span className="codex__unlock-desc">
                    {open ? u.description : `親愛度 Lv${u.bondLevel} で解放`}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* --- ボイス --- */}
      <Panel
        title="ボイス"
        action={
          <span className="codex__voice-count">
            {unlockedVoices.length} / {VOICE_LINES.length}
          </span>
        }
      >
        {!settings.voiceEnabled && (
          <p className="codex__voice-off">
            設定でボイスがオフになっています。オンにすると再生できます。
          </p>
        )}
        <ul className="codex__voices">
          {VOICE_LINES.map((v) => {
            const open = v.bondLevel <= bond.level;
            return (
              <li key={v.event}>
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  disabled={!open || !settings.voiceEnabled}
                  onClick={() => speakAsLumi(v.text)}
                  icon={open ? '🔊' : '🔒'}
                >
                  {open ? v.label : `Lv${v.bondLevel} で解放`}
                </Button>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
