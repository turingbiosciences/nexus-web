import Image from 'next/image';

import { BRAND_NAME } from '@/lib/brand';

interface LogoProps {
  className?: string;
}

export function Logo({ className = 'h-12 w-auto' }: LogoProps) {
  return (
    <Image
      src="/turing-biosciences-logo.svg"
      alt={BRAND_NAME}
      width={200}
      height={48}
      className={className}
      style={{ width: 'auto', height: 'auto' }}
      priority
    />
  );
}
