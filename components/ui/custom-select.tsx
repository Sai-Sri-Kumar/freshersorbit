"use client";

import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type CustomSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type MenuPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

type CustomSelectProps = {
  label: string;
  value: string;
  options: readonly CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  buttonClassName?: string;
};

const VIEWPORT_MARGIN = 8;
const MENU_GAP = 4;
const OPTION_HEIGHT = 40;
const MENU_MAX_HEIGHT = 320;

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  className = "",
  labelClassName = "sr-only",
  buttonClassName = "",
}: CustomSelectProps) {
  const generatedId = useId();
  const labelId = `custom-select-label-${generatedId}`;
  const valueId = `custom-select-value-${generatedId}`;
  const listboxId = `custom-select-listbox-${generatedId}`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const enabledIndices = options.reduce<number[]>((indices, option, index) => {
    if (!option.disabled) indices.push(index);
    return indices;
  }, []);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(
      Math.max(rect.width, 180),
      Math.max(0, viewportWidth - VIEWPORT_MARGIN * 2),
    );
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rect.left, viewportWidth - VIEWPORT_MARGIN - width),
    );
    const availableBelow = Math.max(
      0,
      viewportHeight - VIEWPORT_MARGIN - rect.bottom - MENU_GAP,
    );
    const availableAbove = Math.max(0, rect.top - VIEWPORT_MARGIN - MENU_GAP);
    const estimatedHeight = Math.min(
      enabledIndices.length * OPTION_HEIGHT + 8,
      MENU_MAX_HEIGHT,
    );
    const shouldOpenUp =
      availableBelow < Math.min(estimatedHeight, 200) &&
      availableAbove > availableBelow;
    const maxHeight = Math.min(
      MENU_MAX_HEIGHT,
      shouldOpenUp ? availableAbove : availableBelow,
    );
    const panelHeight = Math.min(estimatedHeight, maxHeight);

    setMenuPosition({
      top: shouldOpenUp
        ? rect.top - panelHeight - MENU_GAP
        : rect.bottom + MENU_GAP,
      left,
      width,
      maxHeight,
    });
  }, [enabledIndices.length]);

  const openMenu = useCallback((initialIndex = selectedIndex) => {
    updateMenuPosition();
    const usableIndex =
      initialIndex >= 0 && !options[initialIndex]?.disabled
        ? initialIndex
        : (enabledIndices[0] ?? -1);
    setActiveIndex(usableIndex);
    setIsOpen(true);
  }, [enabledIndices, options, selectedIndex, updateMenuPosition]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  const moveActive = useCallback((direction: 1 | -1) => {
    if (enabledIndices.length === 0) return;
    const currentPosition = enabledIndices.indexOf(activeIndex);
    const nextPosition = currentPosition < 0
      ? (direction > 0 ? 0 : enabledIndices.length - 1)
      : (currentPosition + direction + enabledIndices.length) % enabledIndices.length;
    setActiveIndex(enabledIndices[nextPosition]);
  }, [activeIndex, enabledIndices]);

  const selectOption = useCallback((index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    closeMenu();
  }, [closeMenu, onChange, options]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || listboxRef.current?.contains(target)) return;
      closeMenu();
    };
    const handleViewportChange = () => updateMenuPosition();

    document.addEventListener("pointerdown", handleOutsidePointer);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [closeMenu, isOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const panel = listboxRef.current;
    const option = document.getElementById(`${listboxId}-option-${activeIndex}`);
    if (!panel || !option) return;

    const optionTop = (option as HTMLElement).offsetTop;
    const optionBottom = optionTop + (option as HTMLElement).offsetHeight;
    if (optionTop < panel.scrollTop) panel.scrollTop = optionTop;
    else if (optionBottom > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = optionBottom - panel.clientHeight;
    }
  }, [activeIndex, isOpen, listboxId]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) openMenu(selectedIndex >= 0 ? selectedIndex : (direction > 0 ? enabledIndices[0] : enabledIndices.at(-1)));
      else moveActive(direction);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const index = event.key === "Home" ? enabledIndices[0] : enabledIndices.at(-1);
      if (!isOpen) openMenu(index);
      else setActiveIndex(index ?? -1);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOpen) openMenu();
      else if (activeIndex >= 0) selectOption(activeIndex);
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (event.key === "Tab" && isOpen) closeMenu();
  };

  const menu = isOpen && menuPosition && typeof document !== "undefined"
    ? createPortal(
        <div
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className="fixed z-[1000] overflow-y-auto overscroll-contain rounded-lg border border-sand bg-white py-1 shadow-elevated"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
          }}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <div
                key={option.value}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                className={`flex min-h-10 items-center gap-2 px-3 py-2 text-sm transition-colors ${
                  option.disabled
                    ? "cursor-not-allowed text-charcoal-muted/60"
                    : isSelected
                      ? "cursor-pointer bg-sage-light font-medium text-forest"
                      : isActive
                        ? "cursor-pointer bg-sand-light text-charcoal"
                        : "cursor-pointer text-charcoal hover:bg-sand-light"
                }`}
                onMouseMove={() => {
                  if (!option.disabled) setActiveIndex(index);
                }}
                onClick={() => selectOption(index)}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {isSelected ? <Check className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" /> : null}
              </div>
            );
          })}
        </div>,
        document.body,
      )
    : null;

  return (
    <div className={`relative flex min-w-0 items-center gap-1.5 ${className}`}>
      <span id={labelId} className={labelClassName}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={`flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-sand bg-white px-3 py-2 text-left text-xs text-charcoal transition-colors hover:border-forest/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm ${buttonClassName}`}
      >
        <span id={valueId} className="min-w-0 flex-1 truncate">
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-charcoal-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {menu}
    </div>
  );
}
