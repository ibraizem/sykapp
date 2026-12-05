interface SykaLogoProps {
  className?: string;
}

export default function SykaLogo({ className = 'h-6' }: SykaLogoProps) {
  return (
    <svg
      viewBox="0 0 180 48"
      role="img"
      aria-label="SYKA"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="90"
        y="34"
        textAnchor="middle"
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontSize="34"
        letterSpacing="10"
        fill="currentColor"
      >
        SYKA
      </text>
    </svg>
  );
}

export function SykaMonogram({ className = 'h-10 w-10' }: SykaLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="Monogramme SYKA"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="32" cy="32" r="30.5" stroke="currentColor" strokeWidth="1.5" />
      <text
        x="32"
        y="43"
        textAnchor="middle"
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontSize="32"
        fontStyle="italic"
        fill="currentColor"
      >
        S
      </text>
    </svg>
  );
}
