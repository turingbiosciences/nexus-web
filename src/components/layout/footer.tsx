'use client';

import { BRAND_NAME } from '@/lib/brand';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-surface border-t mt-auto">
      <div className="container-page py-6">
        <p className="text-center text-sm text-gray-600">
          &copy; {currentYear} {BRAND_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
