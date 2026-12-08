/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion } from "./tokens";
gsap.registerPlugin(useGSAP);
export function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current, {
          opacity: 0,
          y: motion.distance,
          duration: motion.dur.md,
          ease: motion.ease.enter,
        });
      });
      return () => mm.revert();
    },
    { scope: ref }
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
export function Stamp({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        gsap.from(ref.current, {
          scale: 1.12,
          rotation: -4,
          opacity: 0,
          duration: motion.dur.lg,
          ease: motion.ease.emphasis,
        });
    },
    { scope: ref }
  );
  return (
    <span ref={ref} className="paid-stamp">
      {children}
    </span>
  );
}
