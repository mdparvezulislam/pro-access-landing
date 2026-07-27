export const dynamic = 'force-dynamic';

import AffiliateClientLayout from './AffiliateClientLayout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AffiliateClientLayout>{children}</AffiliateClientLayout>;
}
