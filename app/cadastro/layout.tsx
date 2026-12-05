import { PaginaSobreMapa } from '@/components/ui/PaginaSobreMapa';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PaginaSobreMapa>{children}</PaginaSobreMapa>;
}
