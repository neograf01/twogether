"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { useDemo } from "../lib/demo-store";

const links = [
  ["Inicio", "/", "⌂"],
  ["Calendarios", "/calendario", "♡"],
  ["Distancia", "/distancia", "⌖"],
  ["Recuerdos", "/recuerdos", "✿"],
  ["Perfil", "/perfil", "◉"],
];

export function AppShell({ children }: { children: ReactNode }) {
  const { current } = useDemo();
  return <div className="app-frame">
    <header className="site-header">
      <Link className="brand" href="/">twogether<span>♡</span></Link>
      <nav className="main-nav" aria-label="Navegación principal">
        {links.map(([label, href, icon]) => <Link key={href} href={href}><span aria-hidden="true">{icon}</span>{label}</Link>)}
      </nav>
      <Link className="header-profile" href="/perfil"><span className="avatar-small">{current?.avatar ?? "♡"}</span><span>{current?.name ?? "Mi perfil"}</span></Link>
    </header>
    <div className="demo-banner"><span>DEMO LOCAL</span><span>Los datos quedan en este navegador. No se sincronizan con otra persona ni están protegidos como una cuenta real.</span></div>
    {children}
    <footer className="site-footer">Hecho con cariño · Twogether <span>♡</span></footer>
  </div>;
}

export function PageIntro({ eyebrow, title, description, icon }: { eyebrow: string; title: string; description: string; icon: string }) {
  return <div className="page-intro"><div className="intro-icon" aria-hidden="true">{icon}</div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>;
}

export function DemoNotice({ children }: { children: ReactNode }) {
  return <div className="notice"><span aria-hidden="true">ⓘ</span><div>{children}</div></div>;
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return <div className="empty-state"><span aria-hidden="true">{icon}</span><h3>{title}</h3><p>{children}</p></div>;
}
