import { useState, useEffect, useRef } from "react";

export interface TourStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  position?: "top" | "bottom" | "left" | "right" | "center";
  icon?: string;
}

interface TourGuideProps {
  steps: TourStep[];
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

export default function TourGuide({ steps, isOpen, onClose, onComplete }: TourGuideProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [targetRef, setTargetRef] = useState<HTMLElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [cardPosition, setCardPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [arrowSide, setArrowSide] = useState<"top" | "bottom" | "left" | "right">("bottom");

  useEffect(() => {
    if (!isOpen) return;
    updateTarget();
    window.addEventListener("resize", updateTarget);
    window.addEventListener("scroll", updateTarget, true);
    return () => {
      window.removeEventListener("resize", updateTarget);
      window.removeEventListener("scroll", updateTarget, true);
    };
  }, [isOpen, currentStep]);

  function updateTarget() {
    const step = steps[currentStep];
    if (!step?.targetSelector) {
      setTargetRect(null);
      setCardPosition({ top: window.innerHeight / 2 - 120, left: window.innerWidth / 2 - 180 });
      setArrowSide("bottom");
      return;
    }
    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      setCardPosition({ top: window.innerHeight / 2 - 120, left: window.innerWidth / 2 - 180 });
      setArrowSide("bottom");
      return;
    }
    const rect = el.getBoundingClientRect();
    setTargetRect(rect);
    setTargetRef(el);

    const cardW = 360;
    const cardH = 180;
    const gap = 16;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let top = 0, left = 0, side: "top" | "bottom" | "left" | "right" = "bottom";

    if (rect.bottom + cardH + gap < vh) {
      top = rect.bottom + gap;
      left = Math.min(Math.max(rect.left + rect.width / 2 - cardW / 2, 12), vw - cardW - 12);
      side = "top";
    } else if (rect.top - cardH - gap > 0) {
      top = rect.top - cardH - gap;
      left = Math.min(Math.max(rect.left + rect.width / 2 - cardW / 2, 12), vw - cardW - 12);
      side = "bottom";
    } else if (rect.right + cardW + gap < vw) {
      top = Math.min(Math.max(rect.top + rect.height / 2 - cardH / 2, 12), vh - cardH - 12);
      left = rect.right + gap;
      side = "left";
    } else if (rect.left - cardW - gap > 0) {
      top = Math.min(Math.max(rect.top + rect.height / 2 - cardH / 2, 12), vh - cardH - 12);
      left = rect.left - cardW - gap;
      side = "right";
    } else {
      top = vh / 2 - cardH / 2;
      left = vw / 2 - cardW / 2;
      side = "bottom";
    }

    setCardPosition({ top, left });
    setArrowSide(side);
  }

  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) return;
  }

  function handleNext() {
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      onComplete?.();
      onClose();
    }
  }

  function handlePrev() {
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
    }
  }

  if (!isOpen) return null;

  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;
  const isLast = currentStep === steps.length - 1;
  const isFirst = currentStep === 0;

  return (
    <>
      {/* Dark overlay */}
      <div
        ref={overlayRef}
        className="tour-overlay"
        onClick={handleOverlayClick}
      />

      {/* Spotlight hole for target element */}
      {targetRect && (
        <div
          className="tour-spotlight"
          style={{
            top: targetRect.top - 8,
            left: targetRect.left - 8,
            width: targetRect.width + 16,
            height: targetRect.height + 16,
          }}
        />
      )}

      {/* Tour card */}
      <div
        className={`tour-card tour-card-arrow-${arrowSide}`}
        style={{
          top: cardPosition.top,
          left: cardPosition.left,
        }}
      >
        {/* Progress bar */}
        <div className="tour-progress-bar">
          <div className="tour-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Header */}
        <div className="tour-card-header">
          <div className="tour-step-badge">
            <span className="tour-step-icon">{step.icon ?? "💡"}</span>
            <span className="tour-step-number">步骤 {currentStep + 1}/{steps.length}</span>
          </div>
          <button className="tour-close-btn" onClick={onClose} title="跳过引导">
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="tour-card-body">
          <h3 className="tour-card-title">{step.title}</h3>
          <p className="tour-card-desc">{step.description}</p>
        </div>

        {/* Footer */}
        <div className="tour-card-footer">
          <div className="tour-dots">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`tour-dot ${i === currentStep ? "active" : i < currentStep ? "done" : ""}`}
              />
            ))}
          </div>
          <div className="tour-actions">
            {!isFirst && (
              <button className="tour-btn tour-btn-ghost" onClick={handlePrev}>
                ← 上一步
              </button>
            )}
            <button className="tour-btn tour-btn-primary" onClick={handleNext}>
              {isLast ? "开始使用" : "下一步 →"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
