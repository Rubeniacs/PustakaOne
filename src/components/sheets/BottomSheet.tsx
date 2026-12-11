import { useEffect, type ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  zIndexClass?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  zIndexClass = 'z-40',
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 bg-obsidian/50 backdrop-blur-[2px] ${zIndexClass} flex items-end animate-[fadeIn_180ms_ease-out]`}
    >
      <div className="w-full bg-surface rounded-t-[28px] shadow-[var(--shadow-sheet)] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] max-h-[88%] overflow-y-auto no-scrollbar">
        <div
          className="w-10 h-1 bg-obsidian/15 rounded-full mx-auto mb-4"
          aria-hidden="true"
        />
        {children}
      </div>
    </div>
  );
}
