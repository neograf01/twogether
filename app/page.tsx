
const sections = [
  {
    icon: "🎁",
    title: "Calendarios",
    description: "Prepará sorpresas para abrir en días especiales.",
    link: "/calendario",
  },
  {
    icon: "📍",
    title: "Distancia",
    description: "Descubrí cuántos kilómetros los separan.",
    link: "/distancia",
  },
  {
    icon: "📸",
    title: "Recuerdos",
    description: "Guardá fotos, videos, audios y momentos.",
    link: "/recuerdos",
  },
];

export default function Home() {
  return (
    <main className="page">
      <nav className="nav">
        <a className="logo" href="/">twogether<span>♡</span></a>
        <span className="tag">Cada momento nos une</span>
      </nav>

      <section className="hero">
        <div className="sparkle">✦ ✧ ✦</div>
        <p className="eyebrow">UN ESPACIO PARA COMPARTIR</p>

        <h1>
          Los momentos más lindos<br />
          merecen quedarse.
        </h1>

        <p className="intro">
          Creá sorpresas, compartí la distancia y conservá recuerdos
          importantes con las personas que querés.
        </p>

        <a className="primary" href="#espacios">
          Descubrir Twogether
        </a>

        <div className="heart">♡</div>
      </section>

      <section className="spaces" id="espacios">
        <p className="eyebrow">TUS TRES ESPACIOS</p>
        <h2>Todo lo que nos une</h2>

        <div className="cards">
          {sections.map((section) => (
            <a
              href={section.link}
              className="card"
              key={section.title}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className="icon">{section.icon}</div>
              <h3>{section.title}</h3>
              <p>{section.description}</p>
              <span className="soon">Entrar →</span>
            </a>
          ))}
        </div>
      </section>

      <footer>Hecho para compartir momentos ♡</footer>
    </main>
  );
}
