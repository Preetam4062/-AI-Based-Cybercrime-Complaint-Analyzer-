import React from 'react';
import { cn } from '@/lib/utils';

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <main className={cn("flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 relative", className)}>
      {children}
    </main>
  );
}
