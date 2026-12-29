import Image from 'next/image';

export function FuiLogo({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  return (
    <Image
      src="/brand/fui-logo-02-roxo-verde-lima-final.png"
      alt="Fui! — sua coleção de experiências"
      width={compact ? 120 : 190}
      height={compact ? 64 : 102}
      priority
      className={`h-auto object-contain ${compact ? 'w-24' : 'w-36 sm:w-44'} ${className}`}
    />
  );
}
