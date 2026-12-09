import { useEffect, useMemo, useRef, useState } from 'react';
import DemoContact from './DemoContact';
import {
  BRIEF_MOODS,
  BRIEF_PRIORITIES,
  BRIEF_ROOMS,
  BRIEF_TIMELINES,
  BRIEF_WINDOWS,
} from '../data/moriContent';

interface SpaceBriefDrawerProps {
  open: boolean;
  initialRoom: string | null;
  onClose: () => void;
}

export function SpaceBriefDrawer({
  open,
  initialRoom,
  onClose,
}: SpaceBriefDrawerProps) {
  const [room, setRoom] = useState<string | null>(initialRoom);
  const [priorities, setPriorities] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<string | null>(null);
  const [windowsCount, setWindowsCount] = useState<string>('尚未確認');
  const [mood, setMood] = useState<string>('尚未確認');
  const [notes, setNotes] = useState<string>('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'fallback'>(
    'idle'
  );
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialRoom) {
      setRoom(initialRoom);
    }
  }, [initialRoom]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const togglePriority = (value: string) => {
    setPriorities((prev) => {
      if (prev.includes(value)) {
        return prev.filter((item) => item !== value);
      }
      if (prev.length >= 2) {
        return [prev[1], value];
      }
      return [...prev, value];
    });
  };

  const resetAll = () => {
    setRoom(null);
    setPriorities([]);
    setTimeline(null);
    setWindowsCount('尚未確認');
    setMood('尚未確認');
    setNotes('');
    setCopyState('idle');
  };

  const hasAnySelection = Boolean(
    room ||
      priorities.length > 0 ||
      timeline ||
      windowsCount !== '尚未確認' ||
      mood !== '尚未確認' ||
      notes.trim()
  );

  const brief = useMemo(() => {
    const resolvedRoom = room || '這個空間';
    const resolvedPriorities = priorities.length
      ? priorities.join('、')
      : '尚未選擇的重點';
    const resolvedTimeline = timeline || '尚未確認的時間點';
    const trimmedNotes = notes.trim();

    const unknownList: string[] = [];
    if (!room) unknownList.push('空間類型');
    if (priorities.length === 0) unknownList.push('最優先的生活需求');
    if (windowsCount === '尚未確認') unknownList.push('窗戶數量與尺寸');
    if (mood === '尚未確認') unknownList.push('偏好的空間感受');

    const actions = [
      `確認${resolvedRoom}的窗型、開口方向與實際尺寸`,
      priorities.length > 0
        ? `在現場觀察「${resolvedPriorities}」在早晚光線下的差異`
        : '在現場確認最想改善的採光、隱私或遮光問題',
      `${resolvedTimeline}；討論丈量、提案與安裝可行的時間安排`,
    ];

    const plainText = [
      'MORI 空間需求 Brief',
      `空間：${resolvedRoom}`,
      `優先需求：${resolvedPriorities}`,
      `時間點：${resolvedTimeline}`,
      `窗戶：${windowsCount}`,
      `空間感受：${mood}`,
      trimmedNotes ? `備註：${trimmedNotes}` : null,
      '',
      '現場優先確認：',
      ...actions.map((a) => `- ${a}`),
      '',
      '提醒：此摘要不是報價或設計承諾；現場丈量與人工確認後再進入正式提案。',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      resolvedRoom,
      resolvedPriorities,
      resolvedTimeline,
      unknownList,
      actions,
      plainText,
    };
  }, [room, priorities, timeline, windowsCount, mood, notes]);

  const handleCopy = async () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(brief.plainText);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = brief.plainText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    setCopyState(ok ? 'copied' : 'fallback');
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      copyTimerRef.current = null;
    }, 2400);
  };

  return (
    <>
      <div
        className="drawer-backdrop"
        hidden={!open}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="brief-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="brief-drawer-title"
        hidden={!open}
      >
        <div className="drawer-header">
          <div>
            <p className="meta-line">空間需求整理 · 僅留本機瀏覽器</p>
            <h2 id="brief-drawer-title" className="drawer-title">
              MORI 空間需求 Brief
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            aria-label="關閉空間需求整理面板"
            onClick={onClose}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body">
          <p className="drawer-intro">
            不用先懂布料或報價。選出空間與生活重點，即時整理成一份可複製、便於現場討論的需求摘要；不清楚的項目可先保留。
          </p>

          <div className="brief-group">
            <div className="brief-label-row">
              <span className="brief-step">01</span>
              <span className="brief-label">這是哪一個空間？</span>
            </div>
            <div className="choice-grid">
              {BRIEF_ROOMS.map((item) => {
                const active = room === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    className={`choice-btn${active ? ' is-active' : ''}`}
                    onClick={() => setRoom(active ? null : item)}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="brief-group">
            <div className="brief-label-row">
              <span className="brief-step">02</span>
              <span className="brief-label">最想先改善什麼？</span>
              <span className="brief-hint">最多選兩項</span>
            </div>
            <div className="choice-grid">
              {BRIEF_PRIORITIES.map((item) => {
                const active = priorities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    className={`choice-btn${active ? ' is-active' : ''}`}
                    onClick={() => togglePriority(item)}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="brief-group">
            <div className="brief-label-row">
              <span className="brief-step">03</span>
              <span className="brief-label">目前時間點？</span>
            </div>
            <div className="choice-grid choice-grid-stack">
              {BRIEF_TIMELINES.map((item) => {
                const active = timeline === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    className={`choice-btn${active ? ' is-active' : ''}`}
                    onClick={() => setTimeline(active ? null : item)}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="brief-select-row">
            <label className="brief-field">
              <span>大約有幾扇窗？</span>
              <select
                value={windowsCount}
                onChange={(e) => setWindowsCount(e.target.value)}
              >
                {BRIEF_WINDOWS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="brief-field">
              <span>偏好的空間感受？</span>
              <select value={mood} onChange={(e) => setMood(e.target.value)}>
                {BRIEF_MOODS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="brief-field brief-notes-field">
            <span>想保留或避開的細節（選填）</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：下午西曬較強、想保留窗外綠意、家裡有寵物…"
            />
          </label>

          <section className="brief-preview" aria-live="polite">
            <div className="brief-preview-head">
              <span className="meta-line">
                {hasAnySelection ? '需求摘要已即時更新' : '等待你的選擇'}
              </span>
              {hasAnySelection && (
                <button
                  type="button"
                  className="text-action-btn"
                  onClick={resetAll}
                >
                  重設
                </button>
              )}
            </div>

            <h3 className="brief-preview-title">
              {hasAnySelection
                ? `${brief.resolvedRoom}的第一次討論，先從這些事開始。`
                : '你的空間需求會即時整理在這裡。'}
            </h3>

            <p className="brief-preview-summary">
              {hasAnySelection
                ? `目前優先在意「${brief.resolvedPriorities}」。${
                    windowsCount === '尚未確認'
                      ? '窗戶數量尚未確認，'
                      : `預估 ${windowsCount}，`
                  }可將這份筆記帶進後續現場丈量與材質確認。`
                : '先選一個空間與最在意的光線或生活問題，MORI 會協助收斂為第一次對談可直接使用的摘要。'}
            </p>

            <div className="brief-block">
              <p className="brief-block-label">現場優先確認</p>
              <ul className="brief-checklist">
                {brief.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </div>

            <div className="brief-block">
              <p className="brief-block-label">尚未確認項目</p>
              <p className="brief-unknowns">
                {brief.unknownList.length > 0
                  ? `尚缺：${brief.unknownList.join('、')}。現場光線、實際尺寸與最終材質，仍須由丈量後人工確認。`
                  : '現場光線、實際尺寸與最終材質，仍須由丈量後人工確認。'}
              </p>
            </div>
          </section>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={handleCopy}
          >
            {copyState === 'copied'
              ? '已複製需求摘要'
              : copyState === 'fallback'
                ? '請手動選取上方摘要複製'
                : '複製需求摘要'}
          </button>
          <div className="drawer-send">
            <p className="drawer-send-title">下一步 · 把需求傳給店家</p>
            <p className="drawer-send-meta">
              示範：店家 LINE @示範店家 · 電話 0900-000-000（示範）
            </p>
            <DemoContact
              label="傳給店家"
              note="示範：正式版會把上方摘要傳到店家的 LINE 官方帳號或智慧客服；此示範不會送出任何資料。"
            />
          </div>
          <p className="drawer-boundary">
            此為教學示範工具，不是報價或預約表單；所有內容只留在你的瀏覽器，不會傳送至任何伺服器。
          </p>
        </div>
      </aside>
    </>
  );
}
