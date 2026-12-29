"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const BASE =
  "w-full border border-gray-300 rounded-theme-sm px-3 py-2 text-sm bg-white outline-none focus:border-primary disabled:bg-gray-100";

function extractOptions(children: ReactNode): SelectOption[] {
  const options: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === "option") {
      const props = child.props as { value?: string | number; children?: ReactNode; disabled?: boolean };
      const label = Children.toArray(props.children)
        .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : ""))
        .join("")
        .trim();
      const value = props.value !== undefined ? String(props.value) : label;
      options.push({ value, label: label || value, disabled: props.disabled });
    } else if ((child.props as { children?: ReactNode })?.children) {
      options.push(...extractOptions((child.props as { children?: ReactNode }).children));
    }
  });
  return options;
}

export function SearchableSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const {
    children,
    value: controlledValue,
    defaultValue,
    onChange,
    name,
    id,
    className = "",
    disabled,
    required,
    "aria-label": ariaLabel,
  } = props;

  const options = useMemo(() => extractOptions(children), [children]);
  const isControlled = controlledValue !== undefined;
  const initial =
    defaultValue !== undefined
      ? String(defaultValue)
      : options.find((o) => !o.disabled)?.value ?? "";
  const [internalValue, setInternalValue] = useState(initial);
  const currentValue = isControlled ? String(controlledValue ?? "") : internalValue;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.value === currentValue);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(needle) || o.value.toLowerCase().includes(needle),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  function openMenu() {
    if (disabled) return;
    setOpen(true);
    setQuery("");
    const idx = options.findIndex((o) => o.value === currentValue);
    setHighlight(idx >= 0 ? idx : 0);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function pick(opt: SelectOption) {
    if (opt.disabled) return;
    if (!isControlled) setInternalValue(opt.value);
    if (onChange) {
      const synthetic = {
        target: { value: opt.value, name: name ?? "" },
        currentTarget: { value: opt.value, name: name ?? "" },
      } as unknown as ChangeEvent<HTMLSelectElement>;
      onChange(synthetic);
    }
    setOpen(false);
    setQuery("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setQuery("");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(Math.max(filtered.length - 1, 0), h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[highlight];
      if (target) pick(target);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${disabled ? "opacity-70" : ""}`}>
      {name ? <input type="hidden" name={name} value={currentValue} required={required} /> : null}
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`${BASE} flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className="truncate">{selected ? selected.label : "Pilih..."}</span>
        <span className="shrink-0 text-[10px] text-gray-400">▼</span>
      </button>

      {open ? (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-theme-sm border border-gray-200 bg-white shadow-lg">
          <div className="border-b border-gray-100 p-1.5">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Ketik untuk mencari..."
              className="w-full rounded border border-gray-200 px-2 py-1 text-xs outline-none focus:border-primary"
            />
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1 text-sm">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-gray-400">Tidak ditemukan</li>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === currentValue;
                const isActive = idx === highlight;
                return (
                  <li
                    key={`${opt.value}-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlight(idx)}
                    onClick={() => pick(opt)}
                    className={`cursor-pointer px-3 py-1.5 text-sm ${
                      opt.disabled
                        ? "cursor-not-allowed text-gray-300"
                        : isSelected
                          ? "bg-primary-soft font-semibold text-primary"
                          : isActive
                            ? "bg-gray-100 text-gray-900"
                            : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {opt.label}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
