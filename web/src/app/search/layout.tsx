import type { Metadata } from 'next';
import { pageTitle } from '@/lib/page-title';

export const metadata: Metadata = {
  title: { absolute: pageTitle('全站检索') },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
