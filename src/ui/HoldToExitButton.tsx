import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { IconLock } from './Icons';

const HOLD_MS = 1500;

interface Props {
  label: string;
  holdingLabel: string;
  onUnlock: () => void;
  onShortTap: () => void;
  pulse?: boolean;
}

export function HoldToExitButton({ label, holdingLabel, onUnlock, onShortTap, pulse = false }: Props) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);

  const stopHold = useCallback(
    (triggeredByUserRelease: boolean) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const wasHolding = startRef.current > 0;
      startRef.current = 0;
      setHolding(false);
      setProgress(0);
      if (triggeredByUserRelease && wasHolding && !completedRef.current) {
        onShortTap();
      }
      completedRef.current = false;
    },
    [onShortTap]
  );

  const startHold = useCallback(() => {
    if (startRef.current > 0) return;
    completedRef.current = false;
    startRef.current = performance.now();
    setHolding(true);

    const tick = (now: number) => {
      if (startRef.current === 0) return;
      const ratio = Math.min(1, (now - startRef.current) / HOLD_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        completedRef.current = true;
        startRef.current = 0;
        rafRef.current = null;
        setHolding(false);
        setProgress(0);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(35);
          } catch {
            // ignore vibration restriction
          }
        }
        onUnlock();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [onUnlock]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      stopHold(true);
    }
  };

  const style = { '--hold-progress': String(progress) } as CSSProperties;

  return (
    <button
      type="button"
      className={`hold-exit-btn ${holding ? 'is-holding' : ''} ${pulse ? 'is-pulsing' : ''}`.trim()}
      style={style}
      onPointerDown={handlePointerDown}
      onPointerUp={() => stopHold(true)}
      onPointerCancel={() => stopHold(false)}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
    >
      <span className="hold-exit-fill" aria-hidden="true" />
      <span className="hold-exit-content">
        <IconLock size={16} />
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}
