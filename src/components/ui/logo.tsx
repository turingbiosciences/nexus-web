import Image from 'next/image';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/utils';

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
      className={cn(
        // The wordmark is ink, which vanishes on the dark theme's header.
        'dark:[content:url(/turing-biosciences-logo-dark.svg)]',
        className
      )}
      style={{ width: 'auto', height: 'auto' }}
      priority
    />
  );
}
