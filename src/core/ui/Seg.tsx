import { useLayoutEffect, useRef } from "react";

interface SegProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Seg<T extends string>({ label, options, value, onChange }: SegProps<T>) {
  const seg = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const node = seg.current;
    if (!node) {
      return;
    }
    const place = () => {
      const active = node.querySelector<HTMLElement>(`[data-value="${value}"]`);
      if (active && thumb.current) {
        thumb.current.style.width = `${active.offsetWidth}px`;
        thumb.current.style.transform = `translateX(${active.offsetLeft}px)`;
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={seg} className="seg" role="group" aria-label={label}>
      <span ref={thumb} className="thumb" aria-hidden="true" />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-value={option.value}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
