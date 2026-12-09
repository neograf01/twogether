"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AppShell, DemoNotice, EmptyState, PageIntro } from "../components";
import { addActivity, deleteDemoFile, DemoMedia, DemoMemory, formatDate, getDemoFile, localDate, makeId, saveDemoFile, useDemo, writeDemo } from "../../lib/demo-store";

function MediaPreview({ media }: { media: DemoMedia }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let objectUrl = ""; let active = true; void getDemoFile(media.id).then((blob) => { if (blob && active) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(() => undefined); return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); }; }, [media.id]);
  if (!url) return <span className="media-placeholder">{media.type.startsWith("image/") ? "▧" : media.type.startsWith("video/") ? "▷" : "♫"} {media.name}</span>;
  if (media.type.startsWith("image/")) return <img src={url} alt={media.name} className="memory-image" />;
  if (media.type.startsWith("video/")) return <video src={url} controls className="memory-video" aria-label={media.name} />;
  return <audio src={url} controls className="memory-audio" aria-label={media.name} />;
}

export default function Recuerdos() {
  const { state, ready, current } = useDemo();
  const [scope, setScope] = useState<"private" | "shared">("private");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(localDate());
  const [files, setFiles] = useState<File[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const isCoupleMember = Boolean(current && state.couple?.memberIds.includes(current.id));
  const memories = state.memories.filter((memory) => memory.scope === "private" ? memory.ownerId === current?.id : isCoupleMember && memory.coupleId === state.couple?.id);

  function startEdit(memory: DemoMemory) {
    setEditingId(memory.id); setScope(memory.scope); setTitle(memory.title); setDescription(memory.description); setDate(memory.date); setFiles([]); setError(""); setNotice("");
    document.querySelector(".memory-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetForm() { setEditingId(null); setTitle(""); setDescription(""); setDate(localDate()); setFiles([]); setError(""); if (fileInput.current) fileInput.current.value = ""; }

  async function saveMemory(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if (!current) { setError("Primero creá un perfil de prueba desde Perfil."); return; }
    if (!title.trim()) { setError("Agregá un título para el recuerdo."); return; }
    if (scope === "shared" && !state.couple?.memberIds.includes(current.id)) { setError("Creá o aceptá una invitación a un espacio de pareja antes de compartir recuerdos."); return; }
    const existing = state.memories.find((memory) => memory.id === editingId);
    if (existing && existing.ownerId !== current.id) { setError("En esta demo solo podés editar los recuerdos que creaste."); return; }
    if (files.length + (existing?.media.length ?? 0) > 4) { setError("Cada recuerdo admite hasta cuatro archivos en total. Quitá algunos archivos en una futura versión o creá otro recuerdo."); return; }
    const tooLarge = files.find((file) => file.size > 20 * 1024 * 1024);
    if (tooLarge) { setError(`${tooLarge.name} supera el límite de 20 MB por archivo en la demo.`); return; }
    const newMedia: DemoMedia[] = [];
    try {
      for (const file of files) { const id = makeId(); await saveDemoFile(id, file); newMedia.push({ id, name: file.name, type: file.type, size: file.size }); }
    } catch { setError("El navegador no pudo guardar los archivos. Probá con un archivo más pequeño o liberá espacio."); return; }
    const memory: DemoMemory = { id: existing?.id ?? makeId(), title: title.trim(), description: description.trim(), date, scope, ownerId: existing?.ownerId ?? current.id, coupleId: scope === "shared" ? state.couple?.id : undefined, createdAt: existing?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString(), media: [...(existing?.media ?? []), ...newMedia] };
    const action = existing ? "editó un recuerdo" : scope === "shared" ? "compartió un recuerdo" : "guardó un recuerdo privado";
    writeDemo({ ...state, memories: existing ? state.memories.map((item) => item.id === existing.id ? memory : item) : [memory, ...state.memories], activity: scope === "shared" ? addActivity(state, current.id, action, memory.title) : state.activity });
    resetForm(); setNotice(existing ? "Recuerdo actualizado en este navegador." : "Recuerdo guardado en este navegador.");
  }

  async function removeMemory(memory: DemoMemory) {
    if (!current || memory.ownerId !== current.id || !window.confirm(`¿Eliminar “${memory.title}” y sus archivos?`)) return;
    await Promise.all(memory.media.map((media) => deleteDemoFile(media.id).catch(() => undefined)));
    writeDemo({ ...state, memories: state.memories.filter((item) => item.id !== memory.id), activity: memory.scope === "shared" ? addActivity(state, current.id, "eliminó un recuerdo", memory.title) : state.activity });
  }

  return <AppShell><main className="page-wrap app-page">
    <PageIntro eyebrow="MOMENTOS QUE QUEREMOS GUARDAR" title="Nuestra caja de recuerdos" description="Escribí una historia, sumale una foto, un video o un audio y elegí si es solo tuyo o de los dos." icon="📸" />
    <DemoNotice>La DEMO guarda los archivos en el almacenamiento local de este navegador (hasta 20 MB cada uno). No los sube a internet ni los sincroniza con otro dispositivo.</DemoNotice>
    <div className="memory-tabs" role="tablist" aria-label="Tipo de recuerdos"><button role="tab" aria-selected={scope === "private"} className={scope === "private" ? "active" : ""} disabled={Boolean(editingId)} onClick={() => { setScope("private"); setError(""); }}>🔒 Mi espacio privado</button><button role="tab" aria-selected={scope === "shared"} className={scope === "shared" ? "active" : ""} disabled={Boolean(editingId)} onClick={() => { setScope("shared"); setError(""); }}>♡ Espacio compartido</button></div>
    {scope === "shared" && !state.couple && <div className="notice notice-warm"><span>♡</span><div>Para guardar recuerdos compartidos, primero creá un espacio de pareja desde <a href="/perfil">Perfil</a>.</div></div>}
    <section className="panel editor-panel memory-editor"><div className="panel-heading"><div><p className="eyebrow">{scope === "private" ? "SOLO PARA VOS" : "PARA COMPARTIR"}</p><h2>{editingId ? "Editar recuerdo" : "Guardar un recuerdo"}</h2></div><span className="heading-flower">✿</span></div>
      <form className="form-stack" onSubmit={saveMemory}><label className="field-label">Título<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Un día para recordar" required /></label><label className="field-label">Descripción <span className="optional-label">(opcional)</span><textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Contá qué hizo especial este momento..." /></label><label className="field-label">Fecha<input type="date" max={localDate()} value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="field-label upload-field">Fotos, videos o audios <span className="optional-label">(hasta 4 archivos nuevos, 20 MB cada uno)</span><input ref={fileInput} type="file" accept="image/*,video/*,audio/*" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /><small>En esta DEMO, los archivos se guardan solo en tu navegador. Para compartirlos entre dispositivos hace falta conectar Supabase Storage.</small></label>{files.length > 0 && <p className="field-help">{files.map((file) => file.name).join(" · ")}</p>}{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="button button-primary" type="submit">{editingId ? "Guardar cambios" : "Guardar recuerdo"} <span>♡</span></button>{editingId && <button className="button button-quiet" type="button" onClick={resetForm}>Cancelar edición</button>}</div></form>
      {notice && <p className="inline-message" role="status">{notice}</p>}
    </section>

    <section className="content-section"><div className="section-heading"><div><p className="eyebrow">{scope === "private" ? "ESTE PERFIL" : "ESTE ESPACIO DE PAREJA"}</p><h2>{scope === "private" ? "Mis recuerdos" : "Recuerdos compartidos"}</h2></div><span className="count-pill">{memories.length}</span></div>
      {!ready ? <p>Cargando recuerdos…</p> : memories.length === 0 ? <EmptyState icon="♡" title={scope === "private" ? "Todavía no guardaste recuerdos" : "Todavía no hay recuerdos compartidos"}>Un momento especial puede empezar con unas pocas palabras.</EmptyState> : <div className="memory-grid">{memories.map((memory) => <article className="panel memory-card" key={memory.id}><div className="memory-card-top"><span className={`scope-pill ${memory.scope}`}>{memory.scope === "private" ? "🔒 Privado" : "♡ Compartido · DEMO"}</span><span className="memory-date">{formatDate(memory.date)}</span></div><h3>{memory.title}</h3>{memory.description && <p className="memory-description">{memory.description}</p>}{memory.media.length > 0 && <div className="memory-media">{memory.media.map((media) => <div className="memory-media-item" key={media.id}><MediaPreview media={media} /></div>)}</div>}<div className="memory-byline"><span className="avatar-small">{state.accounts.find((account) => account.id === memory.ownerId)?.avatar ?? "♡"}</span><span>Guardado por <strong>{state.accounts.find((account) => account.id === memory.ownerId)?.name ?? "Perfil de prueba"}</strong>{memory.updatedAt !== memory.createdAt && <small> · editado</small>}</span></div>{memory.ownerId === current?.id && <div className="memory-actions"><button className="text-link" onClick={() => startEdit(memory)}>Editar</button><button className="text-link danger-text" onClick={() => void removeMemory(memory)}>Eliminar</button></div>}</article>)}</div>}
    </section>
  </main></AppShell>;
}
