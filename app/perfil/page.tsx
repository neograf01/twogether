
"use client";

import { useEffect, useState } from "react";

export default function Perfil() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [avatar, setAvatar] = useState("💗");
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    const perfil = localStorage.getItem("twogether-perfil");

    if (perfil) {
      try {
        const datos = JSON.parse(perfil);
        setNombre(datos.nombre || "");
        setCiudad(datos.ciudad || "");
        setAvatar(datos.avatar || "💗");
      } catch {
        console.error("No se pudo cargar el perfil");
      }
    }
  }, []);

  function guardarPerfil() {
    if (!nombre.trim() || !ciudad.trim()) {
      alert("Completá tu nombre y ciudad ❤️");
      return;
    }

    localStorage.setItem(
      "twogether-perfil",
      JSON.stringify({
        nombre: nombre.trim(),
        ciudad: ciudad.trim(),
        avatar,
      })
    );

    setGuardado(true);
  }

  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px 20px",
      background: "#fff5f8",
      color: "#49333d",
      textAlign: "center",
    }}>

      <h1>👤 Mi perfil</h1>

      <p>Este es tu pequeño espacio en Twogether.</p>

      <div style={{
        maxWidth: "420px",
        margin: "35px auto",
        padding: "30px",
        background: "white",
        borderRadius: "22px",
        boxShadow: "0 5px 20px #00000010",
      }}>

        <div style={{ fontSize: "75px" }}>
          {avatar}
        </div>

        <h3>Elegí tu avatar</h3>

        <div style={{
          display: "flex",
          justifyContent: "center",
          gap: "15px",
          fontSize: "30px",
          marginBottom: "25px",
        }}>
          {["💗", "🐻", "🌸", "🐱", "🦋", "⭐"].map((emoji) => (
            <button
              key={emoji}
              onClick={() => setAvatar(emoji)}
              style={{
                border: avatar === emoji
                  ? "2px solid #d96c95"
                  : "1px solid #eee",
                background: "#fff5f8",
                borderRadius: "12px",
                padding: "8px",
                cursor: "pointer",
              }}
            >
              {emoji}
            </button>
          ))}
        </div>

        <input
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setGuardado(false);
          }}
          placeholder="Tu nombre"
          style={estilo}
        />

        <input
          value={ciudad}
          onChange={(e) => {
            setCiudad(e.target.value);
            setGuardado(false);
          }}
          placeholder="Tu ciudad"
          style={estilo}
        />

        <button
          onClick={guardarPerfil}
          style={{
            ...estiloBoton,
            width: "100%",
          }}
        >
          Guardar mi perfil ❤️
        </button>

        {guardado && (
          <p style={{ color: "#32966b" }}>
            ¡Tu perfil fue guardado correctamente! ✓
          </p>
        )}

      </div>

      <a href="/" style={{ color: "#d45b87" }}>
        ← Volver al inicio
      </a>

    </main>
  );
}

const estilo = {
  width: "100%",
  padding: "13px",
  marginBottom: "15px",
  borderRadius: "10px",
  border: "1px solid #edc5d5",
  boxSizing: "border-box" as const,
  fontSize: "15px",
};

const estiloBoton = {
  padding: "14px",
  border: "none",
  borderRadius: "12px",
  background: "#d96c95",
  color: "white",
  cursor: "pointer",
  fontWeight: "bold" as const,
};
