import type { SVGProps } from "react";

export type IconName =
  | "brand"
  | "report"
  | "map"
  | "track"
  | "admin"
  | "camera"
  | "garbage"
  | "drain"
  | "creek"
  | "location"
  | "check";

type Props = SVGProps<SVGSVGElement> & { name: IconName };

export default function Icon({ name, ...props }: Props) {
  const shared = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.7,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...shared} {...props}>
      {name === "brand" && (
        <>
          <path d="M12 3.5c-2.7 3.6-5.8 7.1-5.8 10.8a5.8 5.8 0 0 0 11.6 0C17.8 10.6 14.7 7.1 12 3.5Z" />
          <path d="M9.2 15.2a3 3 0 0 0 3 3" />
        </>
      )}
      {name === "report" && (
        <>
          <path d="M12 5v14M5 12h14" />
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
        </>
      )}
      {name === "map" && (
        <>
          <path d="m3.5 6 5-2.5 7 2.5 5-2.5v14l-5 2.5-7-2.5-5 2.5V6Z" />
          <path d="M8.5 3.5v14M15.5 6v14" />
        </>
      )}
      {name === "track" && (
        <>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </>
      )}
      {name === "admin" && (
        <>
          <path d="M3 20.5h18M5 20.5V8l7-4.5L19 8v12.5M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 20.5v-3h4v3" />
        </>
      )}
      {name === "camera" && (
        <>
          <path d="M4 7.5h3l1.5-2h7l1.5 2h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-16A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z" />
          <circle cx="12" cy="13" r="3.5" />
        </>
      )}
      {name === "garbage" && (
        <>
          <path d="M4.5 7h15M9 7V4.5h6V7M7 7l.8 13h8.4L17 7M10 10.5v6M14 10.5v6" />
        </>
      )}
      {name === "drain" && (
        <>
          <path d="M4 6.5h16M4 12h16M4 17.5h16M7 6.5v11M12 6.5v11M17 6.5v11" />
        </>
      )}
      {name === "creek" && (
        <>
          <path d="M4 7c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2M4 12c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2M4 17c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2" />
        </>
      )}
      {name === "location" && (
        <>
          <path d="M19 10.2c0 5-7 10.3-7 10.3S5 15.2 5 10.2a7 7 0 1 1 14 0Z" />
          <circle cx="12" cy="10" r="2.2" />
        </>
      )}
      {name === "check" && <path d="m5 12.5 4.3 4.3L19 7" />}
    </svg>
  );
}
