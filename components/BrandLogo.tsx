"use client";
import { cls } from "@/lib/logic";

/** Emblema vectorial de Hotel Al Mare (faro + ola minimalista), adaptable a modo claro, oscuro e impresión. */
export function BrandMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cls(
        "logo-grad inline-flex shrink-0 items-center justify-center rounded-xl text-accent-fg print:bg-black print:text-white print:shadow-none",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Faro minimalista */}
        <path d="M12 3l2.4 2.2H9.6L12 3z" fill="currentColor" stroke="none" />
        <path d="M10.2 6h3.6l.8 9.5H9.4L10.2 6z" />
        <path d="M9.7 9.5h4.6" />
        <path d="M9.5 12.6h5" />
        {/* Haz de luz */}
        <path d="M6.5 6.8L4 5.8" opacity="0.75" />
        <path d="M17.5 6.8L20 5.8" opacity="0.75" />
        {/* Ola costera */}
        <path d="M3 18.5c1.8-1.4 3.4-1.4 5 0s3.2 1.4 5 0 3.2-1.4 5 0 2.2 1 3 .4" />
        <path d="M4.5 21.2c1.6-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0" opacity="0.65" />
      </svg>
    </span>
  );
}

/** Logotipo completo de Hotel Al Mare para barra lateral y comprobantes. */
export function HotelBrand({
  name = "Hotel Al Mare",
  subtitle,
  compact = false,
  className,
}: {
  name?: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  const parts = name.trim().split(/\s+/);
  const lead = parts.length > 1 ? parts[0] : "";
  const rest = parts.length > 1 ? parts.slice(1).join(" ") : name;
  return (
    <span className={cls("inline-flex min-w-0 items-center gap-2.5", className)}>
      <BrandMark size={compact ? 34 : 40} />
      <span className="min-w-0 leading-none">
        <span className="block truncate">
          {lead && (
            <span className="display mr-1 text-[13px] tracking-[-0.02em] text-fg print:text-black">
              {lead}
            </span>
          )}
          <span className="serif-accent text-[22px] leading-none print:text-black">
            {rest}
          </span>
        </span>
        {subtitle && (
          <span className="label-mono mt-1 block truncate text-[10.5px] text-gray-600 print:text-neutral-600">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
