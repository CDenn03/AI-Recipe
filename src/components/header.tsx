import Link from 'next/link';
import { Logo } from './icons';

export function Header() {
  return (
    <header className="py-4 px-4 sm:px-6 lg:px-8 border-b">
      <div className="container mx-auto flex items-center justify-center sm:justify-start">
        <Link href="/" className="flex items-center gap-2 text-xl font-headline font-bold text-foreground">
          <Logo className="h-6 w-6 text-primary" />
          <span>AI Recipe Magic</span>
        </Link>
      </div>
    </header>
  );
}
