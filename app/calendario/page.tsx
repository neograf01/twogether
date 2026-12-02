
"use client";

import { useEffect, useState } from "react";

type Sorpresa = {
  id: number;
  titulo: string;
  mensaje: string;
  fecha: string;
};

export default function Calendario() {
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [fecha, setFecha] = useState("");
  const [sorpresas, setSorpresas] = useState<Sorpresa[]>([]);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const guardadas = localStorage.getItem("twogether-calendario");

      if (guardadas) {
        const datos = JSON.parse(guardadas);

        if (Array.isArray(datos)) {
          setSorpresas(datos);
        }
      }
    } catch {
      console.error("Error al cargar las sorpresas");
    }

    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) {
      localStorage.setItem(
        "twogether-calendario",
        JSON.stringify(sorpresas)
      );
    }
  }, [sorpresas, cargado]);

  function crearSorpresa() {
    if (!titulo.trim() || !mensaje.trim() || !fecha) {
      alert("Completá todos los campos ❤️");
      return;
    }

    const nueva: Sorpresa = {
      id: Date.now(),
      titulo: titulo.trim(),
      mensaje: mensaje.trim(),
      fecha,
    };

    setSorpresas((anteriores) =>
      [...anteriores, nueva].sort((a, b) =>
        a.fecha.localeCompare(b.fecha)
      )
    );

    setTitulo("");
    setMensaje("");
    setFecha("");
  }

  function eliminarSorpresa(id: number) {
    if (window.confirm("¿Querés eliminar esta sorpresa?")) {
      setSorpresas((anteriores) =>
        anteriores.filter((s) => s.id !== id)
      );
    }
  }

  const hoy = new Date().toLocaleDateString("en-CA");

  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px 20px",
      background: "#fff5f8",
      color: "#49333d",
      textAlign: "center",
    }}>

      <h1>🎁 Nuestro calendario</h1>

      <p>
        Cada fecha puede convertirse en un momento inolvidable.
      </p>

      <div style={{
        maxWidth: "450px",
        margin: "35px auto",
        padding: "25px",
        background: "white",
        borderRadius: "20px",
        boxShadow: "0 5px 20px #00000010",
      }}>

        <h2>♡ Crear una sorpresa</h2>

        <input
          type="text"
          placeholder="Título de la sorpresa"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          style={estiloInput}
        />

        <textarea
          placeholder="Escribí un mensaje especial..."
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          rows={4}
          style={{
            ...estiloInput,
            resize: "vertical",
          }}
        />

        <label style={{
          display: "block",
          textAlign: "left",
          marginBottom: "8px",
        }}>
          📅 ¿Cuándo se podrá abrir?
        </label>

        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          min={hoy}
          style={estiloInput}
        />

        <button
          onClick={crearSorpresa}
          style={boton}
        >
          + Crear sorpresa ❤️
        </button>

      </div>

      <section style={{
        maxWidth: "650px",
        margin: "auto",
      }}>

        <h2>♡ Nuestras fechas especiales</h2>

        {!cargado ? (
          <p>Cargando calendario...</p>
        ) : sorpresas.length === 0 ? (
          <p>Todavía no hay sorpresas. ¡Creemos la primera!</p>
        ) : (
          sorpresas.map((sorpresa) => {
            const abierta = sorpresa.fecha <= hoy;

            return (
              <article
                key={sorpresa.id}
                style={{
                  background: "white",
                  padding: "22px",
                  margin: "18px 0",
                  borderRadius: "18px",
                  textAlign: "left",
                  boxShadow: "0 3px 12px #00000008",
                }}
              >

                <h3>🎁 {sorpresa.titulo}</h3>

                <p>
                  📅 {new Date(
                    sorpresa.fecha + "T12:00:00"
                  ).toLocaleDateString("es-AR")}
                </p>

                {abierta ? (
                  <div style={{
                    padding: "15px",
                    background: "#fff0f5",
                    borderRadius: "12px",
                  }}>
                    <p>💌 ¡Tu sorpresa está abierta!</p>
                    <p>{sorpresa.mensaje}</p>
                  </div>
                ) : (
                  <div style={{
                    padding: "15px",
                    background: "#f4efff",
                    borderRadius: "12px",
                  }}>
                    <p>🔒 Sorpresa cerrada</p>
                    <p>¡Volvé en la fecha especial para descubrirla!</p>
                  </div>
                )}

                <button
                  onClick={() => eliminarSorpresa(sorpresa.id)}
                  style={{
                    ...boton,
                    background: "#fff0f0",
                    color: "#bd5265",
                    marginTop: "15px",
                  }}
                >
                  🗑️ Eliminar
                </button>

              </article>
            );
          })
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

const estiloInput = {
  width: "100%",
  padding: "13px",
  marginBottom: "15px",
  borderRadius: "10px",
  border: "1px solid #edc5d5",
  boxSizing: "border-box" as const,
  fontSize: "15px",
};

const boton = {
  padding: "13px 22px",
  border: "none",
  borderRadius: "12px",
  background: "#d96c95",
  color: "white",
  cursor: "pointer",
  fontWeight: "bold" as const,
};
