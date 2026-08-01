/**
 * チャット画面。
 *
 * 学習したフレーズを「使う」場。選択肢は習得済みカードから生成されるので、
 * 語彙が増えるほど言えることが増える＝会話が広がる、という関係になっている。
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Lumi } from '@/components/character/Lumi';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/appStore';
import { cardById, cardsFor } from '@/data/deck';
import { courseOf } from '@/data/courses';
import { unlocksFor } from '@/data/unlocks';
import { notEnoughCardsLine } from '@/data/chatScripts';
import { bondFromTotalXp } from '@/domain/bond';
import { expressionFor } from '@/domain/mood';
import { usableCards } from '@/domain/chat';
import type { TopicTag } from '@/domain/types';
import { speakAsLumi, speakLearning } from '@/services/speech';
import './ChatScreen.css';

export function ChatScreen() {
  const chatLog = useAppStore((s) => s.chatLog);
  const activeTopic = useAppStore((s) => s.activeChatTopic);
  const character = useAppStore((s) => s.character);
  const progress = useAppStore((s) => s.progress);
  const courseId = useAppStore((s) => s.courseId);
  const settings = useAppStore((s) => s.settings);
  const openChat = useAppStore((s) => s.openChat);
  const sendChat = useAppStore((s) => s.sendChat);
  const clearChatLog = useAppStore((s) => s.clearChatLog);
  const topics = useAppStore((s) => s.availableTopics)();

  const course = courseOf(courseId);
  const [freeText, setFreeText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const progressMap = useMemo(() => new Map(Object.entries(progress)), [progress]);
  const accessories = useMemo(
    () =>
      unlocksFor(bondFromTotalXp(character.bondXp).level)
        .filter((u) => u.kind === 'accessory')
        .map((u) => u.id),
    [character.bondXp],
  );

  // 直近のルミの発話に紐づくカードが「今期待されている答え」。
  const expectedCardId = useMemo(
    () => [...chatLog].reverse().find((m) => m.role === 'lumi' && m.cardId)?.cardId,
    [chatLog],
  );

  /** 選択肢はトピック内の習得済みカードから作る。 */
  const choices = useMemo(() => {
    if (!activeTopic || !expectedCardId) return [];
    const pool = usableCards(cardsFor(courseId), progressMap, activeTopic);
    const expected = cardById(expectedCardId);
    if (!expected) return pool.slice(0, 4);

    const others = pool.filter((c) => c.id !== expected.id).slice(0, 3);
    const all = [expected, ...others];
    // 正解の位置が固定されないよう、カード ID から決まる量だけ回す。
    const offset = expected.id.length % all.length;
    return [...all.slice(offset), ...all.slice(0, offset)];
  }, [activeTopic, expectedCardId, progressMap, courseId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [chatLog]);

  const send = (text: string) => {
    if (!text.trim()) return;
    sendChat(text);
    setFreeText('');
    if (settings.voiceEnabled) {
      window.setTimeout(() => {
        const line = useAppStore.getState().speech;
        if (line) speakAsLumi(line.text);
      }, 120);
    }
  };

  // --- トピック未選択: 選択画面 ---
  if (!activeTopic) {
    return (
      <div className="chat chat--picker">
        <div className="chat__intro">
          <Lumi
            stageIndex={character.stageIndex}
            expression={expressionFor(character.mood)}
            size={150}
            accessories={accessories}
          />
          <h2 className="chat__intro-title">なにを話そうか？</h2>
          <p className="chat__intro-sub">
            おぼえたことばを使って、ルミとおしゃべりできるよ。
          </p>
        </div>

        <ul className="chat__topics">
          {topics.map(({ topic, unlocked, reason }) => (
            <li key={topic.id}>
              <button
                className={`chat__topic ${unlocked ? '' : 'chat__topic--locked'}`}
                onClick={() => unlocked && openChat(topic.id)}
                disabled={!unlocked}
                type="button"
              >
                <span className="chat__topic-icon" aria-hidden="true">
                  {unlocked ? topic.icon : '🔒'}
                </span>
                <span className="chat__topic-body">
                  <span className="chat__topic-name">{topic.name}</span>
                  {!unlocked && <span className="chat__topic-reason">{reason}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {chatLog.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearChatLog}>
            会話の履歴を消す
          </Button>
        )}
      </div>
    );
  }

  const topicMeta = topics.find((t) => t.topic.id === activeTopic)?.topic;
  const hasChoices = choices.length > 0;

  return (
    <div className="chat">
      <header className="chat__head">
        <button
          className="chat__back"
          onClick={() => useAppStore.setState({ activeChatTopic: null })}
          type="button"
          aria-label="話題をえらびなおす"
        >
          ←
        </button>
        <span className="chat__head-title">
          {topicMeta?.icon} {topicMeta?.name}
        </span>
      </header>

      <div className="chat__log" ref={scrollRef}>
        {chatLog.map((m) => (
          <div key={m.id} className={`chat__msg chat__msg--${m.role}`}>
            {m.role === 'lumi' && (
              <div className="chat__avatar">
                <Lumi
                  stageIndex={character.stageIndex}
                  expression={m.expression ?? 'happy'}
                  size={46}
                  accessories={accessories}
                  still
                />
              </div>
            )}
            <div className="chat__balloon">
              <p className="chat__text">{m.text}</p>
              {m.note && <p className="chat__note">{m.note}</p>}
              {m.role === 'player' && m.cardId && (
                <button
                  className="chat__speak"
                  onClick={() => speakLearning(m.text, course.speechLang)}
                  type="button"
                  aria-label="発音を聞く"
                >
                  🔊
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <footer className="chat__compose">
        {hasChoices ? (
          <ul className="chat__choices">
            {choices.map((card) => (
              <li key={card.id}>
                <button className="chat__choice" onClick={() => send(card.front)} type="button">
                  <span className="chat__choice-front">{card.front}</span>
                  <span className="chat__choice-back">{card.back}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="chat__empty">{notEnoughCardsLine(topicMeta?.name ?? 'この話題')}</p>
        )}

        <form
          className="chat__form"
          onSubmit={(e) => {
            e.preventDefault();
            send(freeText);
          }}
        >
          <input
            className="chat__input"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="じぶんのことばで言ってみる…"
            aria-label="自由入力"
            autoComplete="off"
          />
          <Button type="submit" size="sm" disabled={!freeText.trim()}>
            送る
          </Button>
        </form>
      </footer>
    </div>
  );
}

export type { TopicTag };
