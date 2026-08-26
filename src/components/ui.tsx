import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost-danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  full?: boolean;
}

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white active:bg-accent/80',
  secondary: 'bg-surface text-accent border border-hairline active:bg-bg',
  destructive: 'bg-danger text-white active:bg-danger/80',
  'ghost-danger': 'bg-transparent text-danger border border-danger/40 active:bg-danger-soft',
};

export function Button({
  variant = 'primary',
  full = false,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[17px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        full && 'w-full',
        buttonStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function SectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.06)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ListRow({
  label,
  children,
  onClick,
  className,
}: {
  label: ReactNode;
  children?: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cn(
        'flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2 text-left',
        onClick && 'active:bg-bg',
        className,
      )}
    >
      <span className="text-[17px]">{label}</span>
      {children != null && <span className="shrink-0">{children}</span>}
    </Tag>
  );
}

export function Divider() {
  return <div className="ml-4 h-px bg-hairline" />;
}

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'accent' | 'danger' | 'success';
}) {
  const tones = {
    neutral: 'bg-bg text-muted',
    accent: 'bg-accent-soft text-accent',
    danger: 'bg-danger text-white',
    success: 'bg-success/15 text-success',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[31px] w-[51px] shrink-0 overflow-hidden rounded-full transition-colors',
        checked ? 'bg-success' : 'bg-hairline',
      )}
    >
      <span
        className="absolute left-[2px] top-[2px] block h-[27px] w-[27px] rounded-full bg-white shadow-md transition-transform duration-200"
        style={{ transform: checked ? 'translateX(20px)' : 'translateX(0px)' }}
      />
    </button>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="animate-fade-in absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="animate-sheet-up relative max-h-[88dvh] overflow-y-auto rounded-t-2xl bg-bg pb-safe">
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl bg-bg/95 px-4 pb-2 pt-3 backdrop-blur">
          <div className="absolute left-1/2 top-1.5 h-1 w-9 -translate-x-1/2 rounded-full bg-hairline" />
          <h2 className="mt-1 text-[20px] font-semibold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="mt-1 flex h-8 w-8 items-center justify-center rounded-full bg-hairline text-muted"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-4 pb-6 pt-1">{children}</div>
      </div>
    </div>
  );
}
