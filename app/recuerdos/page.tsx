
"use client";

import { useEffect, useState } from "react";

type Recuerdo = {
  id: number;
  titulo: string;
  mensaje: string;
  fecha: string;
};

export default function Recuerdos() {
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [recuerdos, setRecuerdos] = useState<Recuerdo[]>([]);
  const [listo, setListo] = useState(false);

  // Recuperar recuerdos guardados
  useEffect(() => {
    try {
      const guardados = localStorage.getItem("twogether-recuerdos");

      if (guardados) {
        const datos = JSON.parse(guardados);

        if (Array.isArray(datos)) {
          setRecuerdos(datos);
        }
      }
    } catch {
      console.error("No se pudieron recuperar los recuerdos.");
    }

    setListo(true);
  }, []);

  // Guardar cambios automáticamente
  useEffect(() => {
    if (listo) {
      localStorage.setItem(
        "twogether-recuerdos",
        JSON.stringify(recuerdos)
      );
    }
  }, [recuerdos, listo]);

  function agregarRecuerdo() {
    if (!titulo.trim() || !mensaje.trim()) {
      alert("Completá el título y el mensaje ❤️");
      return;
    }

    const nuevoRecuerdo: Recuerdo = {
      id: Date.now(),
      titulo: titulo.trim(),
      mensaje: mensaje.trim(),
      fecha: new Date().toLocaleDateString("es-AR"),
    };

    setRecuerdos((anteriores) => [
      nuevoRecuerdo,
      ...anteriores,
    ]);

    setTitulo("");
    setMensaje("");
  }

  function eliminarRecuerdo(id: number) {
    const confirmar = window.confirm(
      "¿Querés eliminar este recuerdo?"
    );

    if (confirmar) {
      setRecuerdos((anteriores) =>
        anteriores.filter((r) => r.id !== id)
      );
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px 20px",
      background: "#fff5f8",
      color: "#49333d",
      textAlign: "center",
    }}>

      <h1>📸 Nuestros recuerdos</h1>

      <p>
        Los momentos especiales merecen quedarse para siempre.
      </p>

      <div style={{
        maxWidth: "450px",
        margin: "35px auto",
        padding: "25px",
        background: "white",
        borderRadius: "20px",
        boxShadow: "0 5px 20px #00000010",
      }}>

        <h2>♡ Guardar un recuerdo</h2>

        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Nombre del recuerdo"
          style={{
            width: "100%",
            padding: "12px",
            marginBottom: "15px",
            borderRadius: "10px",
            border: "1px solid #edc5d5",
            boxSizing: "border-box",
          }}
        />

        <textarea
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          placeholder="Contá ese momento especial..."
          rows={4}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "10px",
            border: "1px solid #edc5d5",
            boxSizing: "border-box",
            resize: "vertical",
          }}
        />

        <button
          onClick={agregarRecuerdo}
          style={{
            marginTop: "15px",
            padding: "13px 25px",
            border: "none",
            borderRadius: "12px",
            background: "#d96c95",
            color: "white",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          + Guardar recuerdo
        </button>

      </div>

      <section style={{
        maxWidth: "600px",
        margin: "auto",
      }}>

        <h2>♡ Nuestra colección</h2>

        {!listo ? (
          <p>Cargando recuerdos...</p>
        ) : recuerdos.length === 0 ? (
          <p>Todavía no hay recuerdos. ¡Creemos el primero!</p>
        ) : (
          recuerdos.map((recuerdo) => (
            <article
              key={recuerdo.id}
              style={{
                background: "white",
                padding: "20px",
                margin: "15px 0",
                borderRadius: "15px",
                textAlign: "left",
              }}
            >
              <h3>♡ {recuerdo.titulo}</h3>

              <p>{recuerdo.mensaje}</p>

              <small style={{ color: "#999" }}>
                📅 {recuerdo.fecha}
              </small>

              <div>
                <button
                  onClick={() => eliminarRecuerdo(recuerdo.id)}
                  style={{
                    marginTop: "15px",
                    padding: "8px 14px",
                    border: "none",
                    borderRadius: "8px",
                    background: "#fff0f0",
                    color: "#bd5265",
                    cursor: "pointer",
                  }}
                >
                  🗑️ Eliminar
                </button>
              </div>
            </article>
          ))
        )}

      </section>

      <p style={{ marginTop: "40px" }}>
        <a href="/" style={{ color: "#d45b87" }}>
          ← Volver al inicio
        </a>
      </p>

    </main>
  );
}
