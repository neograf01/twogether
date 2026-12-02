
"use client";

import { useState } from "react";

export default function Distancia() {
  const [ciudad1, setCiudad1] = useState("");
  const [ciudad2, setCiudad2] = useState("");

  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px 20px",
      textAlign: "center",
      background: "#f5f3ff",
      color: "#49333d"
    }}>
      <h1>📍 Nuestra distancia</h1>

      <p>La distancia no impide estar conectados.</p>

      <input
        placeholder="Tu ciudad"
        value={ciudad1}
        onChange={(e) => setCiudad1(e.target.value)}
      />

      <br /><br />

      <input
        placeholder="La ciudad de esa persona"
        value={ciudad2}
        onChange={(e) => setCiudad2(e.target.value)}
      />

      <p>
        ♡ Dos lugares, una conexión ♡
      </p>

      <a href="/">Volver al inicio</a>
    </main>
  );
}
