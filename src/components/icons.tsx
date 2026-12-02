// Icônes au trait de l'interface (menu, boutons), reprises des maquettes.
type Props = { size?: number; strokeWidth?: number };

function Svg({ size = 18, strokeWidth = 1.6, children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M4 11l8-7 8 7" />
    <path d="M6 10v10h12V10" />
  </Svg>
);

export const DocumentIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M7 3h7l5 5v13H7z" />
    <path d="M14 3v5h5" />
    <path d="M10 13h6M10 17h6" />
  </Svg>
);

export const TeamIcon = (p: Props) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
    <path d="M16 5a3.5 3.5 0 010 7M18.5 14.8c1.7.8 2.7 2.5 3 5.2" />
  </Svg>
);

export const PlusIcon = (p: Props) => (
  <Svg strokeWidth={2} size={16} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const DownloadIcon = (p: Props) => (
  <Svg strokeWidth={1.8} size={16} {...p}>
    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Svg>
);
