interface SykaLogoProps {
  className?: string;
  variant?: 'default' | 'light';
}

export default function SykaLogo({ className = 'h-6', variant = 'default' }: SykaLogoProps) {
  return (
    <img
      src="/logo-syka-officiel.svg"
      alt="SYKA"
      className={`${className} object-contain ${variant === 'light' ? 'brightness-0 invert' : ''}`}
    />
  );
}

export function SykaMonogram({ className = 'h-10 w-10' }: SykaLogoProps) {
  return (
    <img src="/monogramme-syka.svg" alt="Monogramme SYKA" className={`${className} object-contain`} />
  );
}
