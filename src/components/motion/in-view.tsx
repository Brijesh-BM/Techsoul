"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Marks its element `data-visible="true"` the first time it scrolls into view. Pure trigger: the
 * CSS decides what happens (split headings rise, line art draws). Unlike <Reveal> it adds no fade.
 */
export function InView({
  as: Tag = "div",
  children,
  className,
  style,
  margin = "0px 0px -12% 0px",
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  margin?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return (
    <Tag ref={ref} data-visible={visible} className={className} style={style}>
      {children}
    </Tag>
  );
}
