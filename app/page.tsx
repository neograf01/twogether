"use client";

import Link from "next/link";
import { AppShell } from "./components";
import { useDemo } from "../lib/demo-store";

const spaces = [
  { title: "Calendarios sorpresa", description: "Creá puertas para abrir en fechas especiales.", href: "/calendario", icon: "🎁", tint: "rose" },
  { title: "Nuestra distancia", description: "Calculá los kilómetros entre sus ciudades.", href: "/distancia", icon: "📍", tint: "lavender" },
  { title: "Recuerdos", description: "Guardá momentos privados o compartidos.", href: "/recuerdos", icon: "📸", tint: "peach" },
];

export default function Home() {
  const { current, state, ready } = useDemo();
  const couple = current && state.couple?.memberIds.includes(current.id) ? state.couple : null;
  const partner = couple?.memberIds.find((id) => id !== current?.id);
  const partnerProfile = state.accounts.find((account) => account.id === partner);

  return <AppShell><main className="home-page page-wrap">
    <section className="hero-card">
      <div className="hero-copy"><p className="eyebrow">UN ESPACIO PARA COMPARTIR</p>
        <h1>Los momentos más lindos<br className="desktop-break" /> merecen quedarse.</h1>
        <p className="hero-text">Creá sorpresas, guardá recuerdos y sentí cerca a esa persona especial, incluso a la distancia.</p>
        <Link className="button button-primary" href="#espacios">Descubrir Twogether <span>↓</span></Link>
      </div><div className="hero-art" aria-hidden="true"><div className="art-sun">✦</div><div className="art-heart">♡</div><div className="art-caption">vos + yo<br /><span>en cada momento</span></div><span className="floating-heart heart-one">♡</span><span className="floating-heart heart-two">✦</span></div>
    </section>

    <section className="couple-status panel">
      <div className="couple-status-icon">♡</div><div className="couple-status-copy"><p className="eyebrow">SU ESPACIO COMPARTIDO</p>{couple ? <><h2>{couple.name}</h2><p>{current?.name ?? "Vos"} y {partnerProfile?.name ?? "tu persona"} · {partnerProfile ? "Este navegador simula a las dos personas." : "Esperando que se una la otra persona."}</p></> : state.couple ? <><h2>Un espacio privado</h2><p>Este perfil no forma parte del espacio de prueba.</p></> : <><h2>Un lugar para los dos</h2><p>Creá un espacio e invitá a tu persona desde Perfil.</p></>}</div>
      <Link className="button button-secondary" href="/perfil">{couple ? "Ver el espacio" : state.couple ? "Ver invitación" : "Crear espacio"} <span>→</span></Link>
    </section>

    <section className="spaces-section" id="espacios"><div className="section-heading"><div><p className="eyebrow">TUS ESPACIOS</p><h2>Todo lo que nos une</h2></div><p>Pequeños detalles, grandes recuerdos.</p></div>
      <div className="feature-grid">{spaces.map((space, index) => <Link href={space.href} className={`feature-card ${space.tint}`} key={space.href}><div className="feature-top"><span className="feature-icon">{space.icon}</span><span className="feature-arrow">↗</span></div><span className="feature-index">0{index + 1} · TWOGETHER</span><h3>{space.title}</h3><p>{space.description}</p></Link>)}</div>
    </section>

    <section className="welcome-strip"><span className="welcome-flower">✿</span><div><p className="eyebrow">TU PERFIL</p><h2>{ready && current ? `Qué lindo tenerte, ${current.name}.` : "Empezá con tu perfil"}</h2><p>Elegí tu nombre y prepará el espacio para compartir.</p></div><Link className="text-link" href="/perfil">Ir a mi perfil <span>→</span></Link></section>
  </main></AppShell>;
}
