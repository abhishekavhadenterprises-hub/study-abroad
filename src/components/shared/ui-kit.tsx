"use client";

import Link from "next/link";
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCIPStore } from "@/store/cip-store";
import type { PermissionAction } from "@/types/cip";
import { cn } from "@/lib/utils";
import { initials } from "@/utils/format";

export const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const E_P4: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const E_IN: [number, number, number, number] = [0.4, 0, 1, 1];
export const E_INOUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

export function CipLogo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="25" height="25" rx="8.5" />
      <path d="M16 23.5v-9" />
      <path d="M16 16c0-4.2 2.9-6.9 7-6.9 0 4.2-2.9 6.9-7 6.9Z" />
      <path d="M16 19c0-3.3-2.3-5.4-5.6-5.4 0 3.3 2.3 5.4 5.6 5.4Z" />
    </svg>
  );
}

export function Avatar({
  name,
  tint = "#cdeedb",
  size = 44,
  ring,
}: {
  name: string;
  tint?: string;
  size?: number;
  ring?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full font-semibold tracking-[0.02em] text-[rgb(19_26_21/0.82)]"
      style={{
        width: size,
        height: size,
        background: tint,
        fontSize: Math.round(size * 0.32),
        boxShadow: ring ? `0 0 0 2px ${ring}` : undefined,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function useCountUp(
  to: number,
  { duration = 1.1, delay = 0.25 }: { duration?: number; delay?: number } = {},
) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const cur = useRef(reduce ? to : 0);
  const first = useRef(true);

  useEffect(() => {
    if (reduce) {
      cur.current = to;
      return;
    }
    const c = animate(cur.current, to, {
      duration,
      delay: first.current ? delay : 0,
      ease: E_OUT,
      onUpdate: (x) => {
        cur.current = x;
        setV(x);
      },
    });
    first.current = false;
    return () => c.stop();
  }, [to, reduce, duration, delay]);

  return reduce ? to : v;
}

export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useCountUp(value);
  return (
    <>
      {Math.round(v)}
      {suffix}
    </>
  );
}

export function Card({
  children,
  className = "",
  area,
  label,
  lift,
}: {
  children: ReactNode;
  className?: string;
  area?: string;
  label?: string;
  lift?: boolean;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: E_OUT }}
      aria-label={label}
      whileHover={lift ? { y: -4, transition: { duration: 0.35, ease: E_OUT } } : undefined}
      style={area ? { gridArea: area } : undefined}
      className={cn(
        "relative min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5",
        className,
      )}
    >
      {children}
    </motion.section>
  );
}

export function CardTitle({ children, id, className }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <h2 id={id} className={cn("text-[18px] font-medium tracking-[-0.02em]", className)}>
      {children}
    </h2>
  );
}

export function MagneticButton({
  children,
  className = "",
  onClick,
  label,
  variant = "primary",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  label?: string;
  variant?: "primary" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 26, mass: 0.6 });
  const y = useSpring(my, { stiffness: 260, damping: 26, mass: 0.6 });

  return (
    <motion.button
      type={type}
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || disabled) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left - r.width / 2) * 0.2);
        my.set((e.clientY - r.top - r.height / 2) * 0.25);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={cn(
        "fy-focus inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[14.5px] font-medium transition-[background-color,box-shadow,color,opacity] duration-200 disabled:pointer-events-none disabled:opacity-50 sm:h-12 sm:px-6 sm:text-[15px]",
        variant === "primary" ? "fy-primary" : "fy-ghost",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

export function ChipButton({
  children,
  onClick,
  icon: Icon,
  className,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: LucideIcon;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "fy-chip fy-focus inline-flex h-9 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors disabled:opacity-50",
        className,
      )}
    >
      {Icon ? <Icon className="h-[15px] w-[15px]" strokeWidth={2} /> : null}
      {children}
    </button>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
      {items.map((item, idx) => (
        <Fragment key={`${item.label}-${idx}`}>
          {idx > 0 ? <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" /> : null}
          {item.href && idx < items.length - 1 ? (
            <Link href={item.href} className="rounded px-1 py-0.5 transition-colors hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className={idx === items.length - 1 ? "font-semibold text-foreground" : ""}>
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: {
  title: string;
  subtitle: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1 sm:mb-6 sm:px-0">
      <div className="min-w-0">
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}
        <h1 className="text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[34px] xl:text-[38px]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground sm:text-[15px]">{subtitle}</p>
      </div>
      {actions ? (
        <div className="flex w-full flex-wrap gap-2.5 sm:w-auto sm:gap-3 [&>*]:flex-1 sm:[&>*]:flex-none">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function SegmentedPills<T extends string>({
  options,
  value,
  onChange,
  label,
  id,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  id: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="fy-noscroll relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-card p-[5px] shadow-[var(--fy-shadow)]"
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "fy-focus-in relative h-9 flex-none whitespace-nowrap rounded-full px-4 text-xs font-medium transition-colors duration-200 sm:h-10 sm:px-[18px] sm:text-sm",
              on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {on ? (
              <motion.span
                layoutId={`${id}-pill`}
                className="fy-primary absolute inset-0 rounded-full"
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              />
            ) : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

export function StatusBadge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const styles: Record<BadgeTone, string> = {
    success: "text-[var(--fy-text)] bg-[var(--fy-soft)]",
    warning: "text-[var(--fy-amber)] bg-[var(--fy-amber-bg)]",
    danger: "text-[var(--fy-rose)] bg-[var(--fy-rose-bg)]",
    info: "text-[var(--fy-blue)] bg-[var(--fy-blue-bg)]",
    neutral: "text-muted-foreground bg-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-semibold shadow-[inset_0_0_0_1px_currentColor]",
        styles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StepperBar({
  steps,
  currentStep,
  onStepClick,
}: {
  steps: { id: number; title: string; subtitle?: string }[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}) {
  return (
    <div className="mb-5 overflow-x-auto pb-1 fy-noscroll">
      <ol className="flex min-w-max items-center gap-2">
        {steps.map((s) => {
          const active = s.id === currentStep;
          const done = s.id < currentStep;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onStepClick?.(s.id)}
                className={cn(
                  "fy-focus flex items-center gap-2.5 rounded-full px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "fy-primary text-[#f2f8f4]"
                    : done
                      ? "bg-[var(--fy-soft)] text-foreground"
                      : "bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-6 w-6 flex-none place-items-center rounded-full text-xs font-semibold",
                    active
                      ? "bg-white/20 text-white"
                      : done
                        ? "bg-[var(--fy-700)] text-white"
                        : "bg-muted text-foreground",
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : s.id}
                </span>
                <span className="whitespace-nowrap">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Form Controls                                                              */
/* -------------------------------------------------------------------------- */

const FIELD_INPUT_CLS =
  "h-11 w-full rounded-xl border-[1.5px] border-border bg-muted px-3.5 text-[14.5px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--fy-600)] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fy-600)_20%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-[var(--fy-rose)]";

export function FieldShell({
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">
          {label}
          {required ? <span className="ml-0.5 text-[var(--fy-rose)]">*</span> : null}
        </span>
        {hint ? <span className="text-[11.5px] text-[var(--fy-faint)]">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--fy-rose)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return <input aria-invalid={error} className={cn(FIELD_INPUT_CLS, className)} {...props} />;
}

export function NumberInput({
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return (
    <input
      type="number"
      aria-invalid={error}
      className={cn(FIELD_INPUT_CLS, className)}
      {...props}
    />
  );
}

export function CurrencyInput({
  currency,
  value,
  onChange,
  min = 0,
  placeholder,
  disabled,
  error,
}: {
  currency: string;
  value: number | "";
  onChange: (val: number | "") => void;
  min?: number;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
}) {
  return (
    <div className="relative flex items-center">
      <span className="pointer-events-none absolute left-3 text-xs font-semibold text-muted-foreground">
        {currency}
      </span>
      <input
        type="number"
        min={min}
        disabled={disabled}
        aria-invalid={error}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? "" : Number(raw));
        }}
        className={cn(FIELD_INPUT_CLS, "pl-12")}
      />
    </div>
  );
}

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return extractNodeText(node.props.children);
  return "";
}

function parseSelectOptions(children: ReactNode): ParsedOption[] {
  const result: ParsedOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>(child)) {
      return;
    }
    if (child.type === Fragment) {
      result.push(...parseSelectOptions(child.props.children));
      return;
    }
    if (child.type === "option") {
      const label = extractNodeText(child.props.children).trim();
      const val =
        child.props.value !== undefined ? String(child.props.value) : label;
      result.push({
        value: val,
        label: label || val,
        disabled: Boolean(child.props.disabled),
      });
      return;
    }
    if (child.props?.children) {
      result.push(...parseSelectOptions(child.props.children));
    }
  });
  return result;
}

export function SelectInput({
  error,
  className,
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  id,
  "aria-label": ariaLabel,
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }) {
  const options = parseSelectOptions(children);
  const currentValue =
    value !== undefined
      ? String(value)
      : defaultValue !== undefined
        ? String(defaultValue)
        : options[0]?.value ?? "";

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    width: number;
    openUp: boolean;
    portalEl: Element;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const selectedOption = options.find((o) => o.value === currentValue) ?? options[0];

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 240 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 180);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setCoords({
      left,
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      width,
      openUp,
      portalEl: el.closest(".fy-root") ?? document.body,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const commitValue = (nextVal: string) => {
    setOpen(false);
    if (nextVal !== currentValue) {
      onChange?.({
        target: { value: nextVal },
        currentTarget: { value: nextVal },
      } as ChangeEvent<HTMLSelectElement>);
    }
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled || options.length === 0) return;
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const idx = Math.max(0, options.findIndex((o) => o.value === currentValue));
      setActiveIndex(idx);
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const opt = options[activeIndex];
      if (opt && !opt.disabled) commitValue(opt.value);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-invalid={error ? "true" : undefined}
        onClick={() => {
          if (disabled) return;
          const idx = Math.max(0, options.findIndex((o) => o.value === currentValue));
          setActiveIndex(idx);
          setOpen((v) => !v);
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          FIELD_INPUT_CLS,
          "group flex items-center justify-between gap-2 text-left transition-all hover:border-[var(--fy-hatch)] data-[invalid=true]:border-[var(--fy-rose)]",
          open && "border-[var(--fy-600)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--fy-600)_18%,transparent)]",
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate">{selectedOption?.label ?? "Select..."}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 flex-none text-muted-foreground transition-transform duration-200 group-hover:text-foreground",
            open && "rotate-180 text-[var(--fy-700)]",
          )}
        />
      </button>

      {coords
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  ref={menuRef}
                  id={listId}
                  role="listbox"
                  data-cip-select-menu="true"
                  aria-label={ariaLabel ?? "Options"}
                  initial={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: E_OUT }}
                  style={{
                    position: "fixed",
                    left: coords.left,
                    top: coords.top,
                    width: coords.width,
                    transform: coords.openUp ? "translateY(-100%)" : undefined,
                  }}
                  className="fy-scroll z-[120] max-h-64 overflow-y-auto rounded-2xl border border-border/80 bg-card p-1.5 shadow-[var(--fy-pop)]"
                >
                  {options.map((opt, idx) => {
                    const selected = opt.value === currentValue;
                    const highlighted = idx === activeIndex;
                    return (
                      <button
                        key={`${opt.value}-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        disabled={opt.disabled}
                        onPointerEnter={() => setActiveIndex(idx)}
                        onClick={() => !opt.disabled && commitValue(opt.value)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          selected
                            ? "bg-[var(--fy-soft)] font-semibold text-foreground"
                            : highlighted
                              ? "bg-muted text-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                        {selected ? (
                          <Check className="h-3.5 w-3.5 flex-none text-[var(--fy-700)]" strokeWidth={2.5} />
                        ) : null}
                      </button>
                    );
                  })}
                </motion.div>
              ) : null}
            </AnimatePresence>,
            coords.portalEl,
          )
        : null}
    </>
  );
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  allowEmpty = true,
  emptyLabel = "All / Any",
}: {
  options: { value: string; label: string; sub?: string }[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    width: number;
    openUp: boolean;
    portalEl: Element;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 280 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 240);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setCoords({
      left,
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      width,
      openUp,
      portalEl: el.closest(".fy-root") ?? document.body,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);
  const filtered = options.filter(
    (o) =>
      !q.trim() ||
      `${o.label} ${o.sub ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          FIELD_INPUT_CLS,
          "group flex items-center justify-between gap-2 text-left transition-all hover:border-[var(--fy-hatch)]",
          open && "border-[var(--fy-600)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--fy-600)_18%,transparent)]",
        )}
      >
        <span className={cn("truncate", !current && "text-[var(--fy-faint)]")}>
          {current ? current.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 flex-none text-muted-foreground transition-transform duration-200 group-hover:text-foreground",
            open && "rotate-180 text-[var(--fy-700)]",
          )}
        />
      </button>

      {coords
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  ref={menuRef}
                  data-cip-select-menu="true"
                  initial={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: E_OUT }}
                  style={{
                    position: "fixed",
                    left: coords.left,
                    top: coords.top,
                    width: coords.width,
                    transform: coords.openUp ? "translateY(-100%)" : undefined,
                  }}
                  className="z-[120] rounded-2xl border border-border/80 bg-card p-2 shadow-[var(--fy-pop)]"
                >
                  <div className="relative mb-1.5">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Filter options..."
                      autoFocus
                      className="h-9 w-full rounded-xl border border-border bg-muted pl-8 pr-2.5 text-sm outline-none focus-visible:border-[var(--fy-600)]"
                    />
                  </div>
                  <div className="fy-scroll max-h-56 overflow-y-auto">
                    {allowEmpty ? (
                      <button
                        type="button"
                        onClick={() => {
                          onChange("");
                          setOpen(false);
                          setQ("");
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors hover:bg-muted",
                          value === "" && "bg-[var(--fy-soft)] font-semibold",
                        )}
                      >
                        <span>{emptyLabel}</span>
                        {value === "" ? (
                          <Check className="h-3.5 w-3.5 flex-none text-[var(--fy-700)]" strokeWidth={2.5} />
                        ) : null}
                      </button>
                    ) : null}
                    {filtered.map((o) => {
                      const selected = value === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => {
                            onChange(o.value);
                            setOpen(false);
                            setQ("");
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors hover:bg-muted",
                            selected && "bg-[var(--fy-soft)] font-semibold",
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">{o.label}</span>
                          {o.sub ? (
                            <span className="flex-none text-xs text-muted-foreground">{o.sub}</span>
                          ) : null}
                          {selected ? (
                            <Check className="h-3.5 w-3.5 flex-none text-[var(--fy-700)]" strokeWidth={2.5} />
                          ) : null}
                        </button>
                      );
                    })}
                    {filtered.length === 0 ? (
                      <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">No matches</p>
                    ) : null}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            coords.portalEl,
          )
        : null}
    </div>
  );
}

export function MultiSelect({
  options,
  values,
  onChange,
}: {
  options: { value: string; label: string }[];
  values: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (val: string) => {
    onChange(values.includes(val) ? values.filter((v) => v !== val) : [...values, val]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            className={cn(
              "fy-focus inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
              on
                ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_1.5px_var(--fy-600)]"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {on ? <Check className="h-3.5 w-3.5 text-[var(--fy-700)]" strokeWidth={2.5} /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function CheckboxField({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/70 p-3 transition-colors hover:bg-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[var(--fy-700)]"
      />
      <span className="grid gap-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {description ? <span className="text-xs text-muted-foreground">{description}</span> : null}
      </span>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Drawers, Modals, Tables, Pagination, States, RoleGate                      */
/* -------------------------------------------------------------------------- */

export function RightDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[65] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close drawer"
            className="absolute inset-0 bg-[rgb(13_24_17/0.4)] backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: E_OUT }}
            className="fy-scroll relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto bg-card p-5 shadow-[var(--fy-pop)] sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 id={id} className="text-xl font-semibold tracking-[-0.02em]">
                  {title}
                </h2>
                {subtitle ? <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="fy-focus grid h-9 w-9 flex-none place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1">{children}</div>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[70] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close confirmation"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={onCancel}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={id}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: E_OUT }}
            className="relative z-10 w-full max-w-md rounded-[22px] bg-card p-6 shadow-[var(--fy-pop)]"
          >
            <h2 id={id} className="text-lg font-semibold tracking-[-0.02em]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="fy-ghost fy-focus h-10 rounded-full px-5 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={cn(
                  "fy-focus h-10 rounded-full px-5 text-sm font-medium text-white",
                  danger
                    ? "bg-[linear-gradient(180deg,#d24b4b,#9f2525)]"
                    : "fy-primary",
                )}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-muted-foreground sm:text-sm">
      <span>
        Page <b className="font-semibold text-foreground">{page}</b> of{" "}
        <b className="font-semibold text-foreground">{totalPages}</b> ({totalItems} records)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="fy-ghost fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-xs font-medium disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="fy-ghost fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-xs font-medium disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-700)]">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something needs attention",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-[var(--fy-rose-bg)] p-4 text-[var(--fy-rose)] shadow-[inset_0_0_0_1px_currentColor]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 flex-none" />
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-xs opacity-90">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-foreground shadow-sm"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-[18px] bg-card/80 p-4" />
      ))}
    </div>
  );
}

export function RoleGate({
  action,
  children,
  fallback,
}: {
  action: PermissionAction;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can } = useCIPStore();
  if (can(action)) return <>{children}</>;
  if (fallback !== undefined) return <>{fallback}</>;
  return null;
}

export function PermissionDeniedCard({ actionLabel }: { actionLabel: string }) {
  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Access Restricted in Current Demo Role</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {actionLabel} requires elevated permissions. Use the Demo Role Switcher in the top bar
            to test this workflow. (Note: frontend permission checks demonstrate RBAC UX; real
            enforcement belongs on the backend API.)
          </p>
        </div>
      </div>
    </Card>
  );
}
