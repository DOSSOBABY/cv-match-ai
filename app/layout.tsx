import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'CVmatch — Lire son CV avant de postuler', description: 'Compare ton CV à une offre précise et repère les écarts avant d’envoyer ta candidature.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fr"><body>{children}</body></html>; }
