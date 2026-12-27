import { useCallback, useEffect, useRef, useState } from 'react';
import type { WizardStep } from './gapChecker';

export type StepNavDir = 'none' | 'forward' | 'back';

const FOCUSABLE_SELECTOR = 'input, textarea, select, button';
const HIGHLIGHT_CLASS = 'field-jump-highlight';
const HIGHLIGHT_MS = 1600;

export function useStepNavigation(onBeforeNavigate: () => void) {
  const [step, setStep] = useState<WizardStep>(1);
  const [navDir, setNavDir] = useState<StepNavDir>('none');
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  const clearHighlight = useCallback(() => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    if (highlightedElRef.current) {
      highlightedElRef.current.classList.remove(HIGHLIGHT_CLASS);
      highlightedElRef.current = null;
    }
  }, []);

  const goStep = useCallback(
    (next: WizardStep, fieldId?: string) => {
      onBeforeNavigate();
      if (next !== step) {
        setNavDir(next > step ? 'forward' : 'back');
        setStep(next);
      }
      if (fieldId) {
        setPendingFocusId(fieldId);
      } else {
        setPendingFocusId(null);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [onBeforeNavigate, step]
  );

  const resetStep = useCallback(() => {
    clearHighlight();
    setPendingFocusId(null);
    setNavDir('none');
    setStep(1);
  }, [clearHighlight]);

  useEffect(() => {
    if (!pendingFocusId || typeof document === 'undefined') return;
    const targetId = pendingFocusId;
    setPendingFocusId(null);
    const rafId = requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const focusTarget = el.matches(FOCUSABLE_SELECTOR)
        ? el
        : el.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      focusTarget?.focus({ preventScroll: true });

      clearHighlight();
      const highlightEl =
        (el.matches('input, textarea, select') ? el.closest<HTMLElement>('.case-field') : null) ?? el;
      highlightEl.classList.add(HIGHLIGHT_CLASS);
      highlightedElRef.current = highlightEl;
      highlightTimerRef.current = window.setTimeout(() => {
        highlightEl.classList.remove(HIGHLIGHT_CLASS);
        if (highlightedElRef.current === highlightEl) highlightedElRef.current = null;
        highlightTimerRef.current = null;
      }, HIGHLIGHT_MS);
    });
    return () => cancelAnimationFrame(rafId);
  }, [step, pendingFocusId, clearHighlight]);

  useEffect(() => clearHighlight, [clearHighlight]);

  return { step, navDir, goStep, resetStep };
}
