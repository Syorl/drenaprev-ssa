import { PaginaSobreMapa } from '@/components/ui/PaginaSobreMapa';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PaginaSobreMapa amplo>{children}</PaginaSobreMapa>;
}
