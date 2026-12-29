import type { SVGProps } from "react";

type Props = {
  compact?: boolean;
  stopped?: boolean;
  svgProps?: SVGProps<SVGSVGElement>;
};

export default function AvailabilityGear({ compact = false, stopped = false, svgProps }: Props) {
  const wrapperClass = "availability-gear-wrap" + (compact ? " availability-gear-wrap-compact" : "");
  const gearClass = "availability-gear" + (compact ? " availability-recovery-gear" : "") + (stopped ? " review-gear-stopped" : "");
  return (
    <span className={wrapperClass} aria-hidden="true">
      <svg {...svgProps} className={[gearClass, svgProps?.className].filter(Boolean).join(" ")} viewBox="0 0 24 24" focusable="false">
        <path fill="currentColor" fillRule="evenodd" d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.95l-.36-2.54A.5.5 0 0 0 13.88 2h-3.76a.5.5 0 0 0-.49.42L9.27 4.96c-.59.23-1.14.55-1.63.95l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.49a.5.5 0 0 0 .12.64l2.03 1.58a6.2 6.2 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.49.4 1.04.72 1.63.95l.36 2.54a.5.5 0 0 0 .49.42h3.76a.5.5 0 0 0 .49-.42l.36-2.54c.59-.23 1.14-.55 1.63-.95l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/>
      </svg>
    </span>
  );
}
