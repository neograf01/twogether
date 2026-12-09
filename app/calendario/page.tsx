"use client";

import { FormEvent, useMemo, useState } from "react";
import { AppShell, DemoNotice, EmptyState, PageIntro } from "../components";
import { addActivity, DemoCalendar, DemoCalendarDay, formatDate, localDate, makeId, useDemo, writeDemo } from "../../lib/demo-store";

function datesBetween(start: string, end: string) {
  if (!start || !end || end < start) return [];
  const first = new Date(`${start}T12:00:00Z`).getTime();
  const last = new Date(`${end}T12:00:00Z`).getTime();
  const count = Math.floor((last - first) / 86400000) + 1;
  if (count > 31) return [];
  return Array.from({ length: count }, (_, index) => new Date(first + index * 86400000).toISOString().slice(0, 10));
}

export default function Calendario() {
  const { state, ready, current } = useDemo();
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(localDate());
  const [endDate, setEndDate] = useState(localDate());
  const [days, setDays] = useState<DemoCalendarDay[]>(() => datesBetween(localDate(), localDate()).map((date) => ({ date, title: "", message: "" })));
  const [finalTitle, setFinalTitle] = useState("La sorpresa final");
  const [finalMessage, setFinalMessage] = useState("");
  const [scope, setScope] = useState<"private" | "shared">("private");
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const calendarDates = useMemo(() => datesBetween(startDate, endDate), [startDate, endDate]);

  function updateRange(start: string, end: string) {
    setStartDate(start); setEndDate(end);
    const next = datesBetween(start, end);
    if (next.length) setDays(next.map((date) => days.find((day) => day.date === date) ?? { date, title: "", message: "" }));
    else setDays([]);
  }

  function updateDay(index: number, key: "title" | "message", value: string) {
    setDays((previous) => previous.map((day, i) => i === index ? { ...day, [key]: value } : day));
  }

  function createCalendar(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!current) { setError("Primero creá un perfil de prueba desde Perfil."); return; }
    if (!title.trim() || !calendarDates.length || days.length !== calendarDates.length || days.some((day) => !day.title.trim() || !day.message.trim()) || !finalMessage.trim()) {
      setError("Completá el nombre, el rango (hasta 31 días) y el mensaje de cada puerta y de la sorpresa final."); return;
    }
    if (scope === "shared" && !state.couple?.memberIds.includes(current.id)) { setError("Creá un espacio de pareja o aceptá una invitación desde Perfil antes de compartir un calendario."); return; }
    const calendar: DemoCalendar = { id: makeId(), title: title.trim(), startDate, endDate, days: days.map((day) => ({ ...day, title: day.title.trim(), message: day.message.trim() })), finalTitle: finalTitle.trim() || "Sorpresa final", finalMessage: finalMessage.trim(), ownerId: current.id, scope, coupleId: scope === "shared" ? state.couple?.id : undefined, createdAt: new Date().toISOString() };
    writeDemo({ ...state, calendars: [calendar, ...state.calendars], activity: addActivity(state, current.id, "creó un calendario", calendar.title) });
    setTitle(""); setFinalMessage(""); setDays(calendarDates.map((date) => ({ date, title: "", message: "" }))); setPreview(false);
  }

  function deleteCalendar(calendar: DemoCalendar) {
    if (!current || calendar.ownerId !== current.id || !window.confirm(`¿Eliminar el calendario “${calendar.title}”?`)) return;
    writeDemo({ ...state, calendars: state.calendars.filter((item) => item.id !== calendar.id), activity: addActivity(state, current.id, "eliminó un calendario", calendar.title) });
  }

  const isCoupleMember = Boolean(current && state.couple?.memberIds.includes(current.id));
  const calendars = state.calendars.filter((calendar) => calendar.scope === "private" ? calendar.ownerId === current?.id : isCoupleMember && calendar.coupleId === state.couple?.id);
  const today = localDate();
  return <AppShell><main className="page-wrap app-page">
    <PageIntro eyebrow="SORPRESAS A SU TIEMPO" title="Nuestro calendario" description="Cada día puede esconder un mensaje para abrir justo cuando llegue el momento." icon="🎁" />
    <DemoNotice>Este calendario se guarda en este navegador. Las fechas compartidas entre dos dispositivos estarán disponibles al conectar Supabase.</DemoNotice>

    <section className="panel editor-panel"><div className="panel-heading"><div><p className="eyebrow">DISEÑÁ CADA PUERTA</p><h2>Crear un calendario sorpresa</h2></div><span className="heading-flower">✿</span></div>
      <form onSubmit={createCalendar} className="form-stack">
        <label className="field-label">Nombre del calendario<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ej.: 7 días de pequeñas sorpresas" /></label>
        <div className="field-grid"><label className="field-label">Comienza<input type="date" min={today} value={startDate} onChange={(event) => updateRange(event.target.value, endDate)} /></label><label className="field-label">Termina<input type="date" min={startDate || today} value={endDate} onChange={(event) => updateRange(startDate, event.target.value)} /></label></div>
        {!calendarDates.length && <p className="field-help error-text">Elegí fechas válidas; cada calendario puede tener hasta 31 días.</p>}
        <label className="field-label">¿Dónde querés guardarlo?<select value={scope} onChange={(event) => setScope(event.target.value as "private" | "shared")}><option value="private">Mi espacio privado</option><option value="shared" disabled={!state.couple}>Espacio compartido {!state.couple ? "(primero creá uno en Perfil)" : ""}</option></select></label>
        {days.length > 0 && <div className="door-editor"><div><p className="eyebrow">UNA SORPRESA POR DÍA</p><p className="field-help">Agregá el título y el mensaje que aparecerán cuando se abra cada puerta.</p></div>{days.map((day, index) => <article className="door-edit-card" key={day.date}><div className="door-number">{String(index + 1).padStart(2, "0")}</div><div className="door-edit-fields"><strong>{formatDate(day.date)}</strong><input aria-label={`Título de la puerta ${index + 1}`} value={day.title} onChange={(event) => updateDay(index, "title", event.target.value)} placeholder="Título de la sorpresa" /><textarea aria-label={`Mensaje de la puerta ${index + 1}`} value={day.message} onChange={(event) => updateDay(index, "message", event.target.value)} placeholder="Escribí el mensaje que se descubrirá..." rows={2} /></div></article>)}
          <article className="door-edit-card final-door"><div className="door-number">✦</div><div className="door-edit-fields"><strong>Puerta especial · {formatDate(endDate)}</strong><input value={finalTitle} onChange={(event) => setFinalTitle(event.target.value)} placeholder="Título de la sorpresa final" /><textarea value={finalMessage} onChange={(event) => setFinalMessage(event.target.value)} placeholder="Un mensaje especial para cerrar el calendario..." rows={2} /></div></article>
        </div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><button className="button button-primary" type="submit">Guardar calendario <span>♡</span></button><button className="button button-quiet" type="button" onClick={() => setPreview((value) => !value)} disabled={!calendarDates.length}> {preview ? "Cerrar vista previa" : "Vista previa"}</button></div>
      </form>
      {preview && <div className="preview-box"><p className="eyebrow">VISTA PREVIA</p><h3>{title || "Tu calendario sorpresa"}</h3><p>{formatDate(startDate)} — {formatDate(endDate)}</p><div className="door-grid">{calendarDates.map((date, index) => <div className="door-tile preview-door" key={date}><span>{String(index + 1).padStart(2, "0")}</span><strong>{days[index]?.title || "Puerta"}</strong><small>{formatDate(date)}</small></div>)}<div className="door-tile special-door preview-door"><span>✦</span><strong>{finalTitle || "Sorpresa final"}</strong><small>Puerta especial</small></div></div></div>}
    </section>

    <section className="content-section"><div className="section-heading"><div><p className="eyebrow">GUARDADOS EN ESTE NAVEGADOR</p><h2>Calendarios creados</h2></div><span className="count-pill">{calendars.length}</span></div>
      {!ready ? <p>Cargando calendarios...</p> : calendars.length === 0 ? <EmptyState icon="♡" title="Todavía no hay calendarios">Creá el primero y prepará un mensaje para cada fecha.</EmptyState> : <div className="calendar-list">{calendars.map((calendar) => <article className="calendar-card panel" key={calendar.id}><div className="calendar-card-top"><div><span className={`scope-pill ${calendar.scope}`}>{calendar.scope === "private" ? "🔒 Privado" : "♡ Compartido · DEMO"}</span><h3>{calendar.title}</h3><p>{formatDate(calendar.startDate)} — {formatDate(calendar.endDate)}</p></div>{calendar.ownerId === current?.id && <button className="icon-button danger" onClick={() => deleteCalendar(calendar)} aria-label={`Eliminar ${calendar.title}`} title="Eliminar">×</button>}</div><div className="door-grid">{calendar.days.map((day, index) => { const unlocked = day.date <= today; return <article className={`door-tile ${unlocked ? "unlocked" : "locked"}`} key={day.date}><span>{unlocked ? "♡" : "🔒"} {String(index + 1).padStart(2, "0")}</span><strong>{unlocked ? day.title : "Sorpresa cerrada"}</strong><small>{formatDate(day.date)}</small>{unlocked && <p>{day.message}</p>}</article>; })}<article className={`door-tile special-door ${calendar.endDate <= today ? "unlocked" : "locked"}`}><span>✦ Final</span><strong>{calendar.endDate <= today ? calendar.finalTitle : "La sorpresa final"}</strong><small>{formatDate(calendar.endDate)}</small>{calendar.endDate <= today ? <p>{calendar.finalMessage}</p> : <p>Se abre al llegar la última fecha.</p>}</article></div><p className="calendar-author">Creado por {state.accounts.find((account) => account.id === calendar.ownerId)?.name ?? "Perfil de prueba"} · DEMO</p></article>)}</div>}
    </section>
  </main></AppShell>;
}
