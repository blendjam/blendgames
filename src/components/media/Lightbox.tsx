import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, type ReactNode } from "react";

/** Modal overlay. Esc closes; arrows call onPrev/onNext when given. */
export function Modal({
  onClose,
  onPrev,
  onNext,
  label,
  children,
}: {
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  label: string;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    },
    [onClose, onPrev, onNext],
  );

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onKey]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[100] grid place-items-center bg-royal-950/85 p-4 backdrop-blur-sm sm:p-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 grid h-12 w-12 place-items-center rounded-2xl bg-white text-royal-700 shadow-[0_5px_0_0_var(--color-royal-200)]"
        aria-label="Close"
      >
        <XIcon size={22} weight="bold" />
      </button>
      {onPrev && (
        <button
          type="button"
          onClick={onPrev}
          className="absolute left-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 ring-2 ring-white/40 hover:bg-white/25"
          aria-label="Previous"
        >
          <CaretLeftIcon size={22} weight="bold" />
        </button>
      )}
      {onNext && (
        <button
          type="button"
          onClick={onNext}
          className="absolute right-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 ring-2 ring-white/40 hover:bg-white/25"
          aria-label="Next"
        >
          <CaretRightIcon size={22} weight="bold" />
        </button>
      )}
      <div className="animate-pop-in w-full max-w-5xl">{children}</div>
    </div>
  );
}
