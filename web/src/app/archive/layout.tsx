import type { Metadata } from 'next';
import { pageTitle } from '@/lib/page-title';

export const metadata: Metadata = {
  title: { absolute: pageTitle('往期归档') },
};

export default function ArchiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
