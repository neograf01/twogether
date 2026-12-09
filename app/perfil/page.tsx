"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell, DemoNotice, EmptyState, PageIntro } from "../components";
import { addActivity, deleteDemoFile, DemoAccount, DemoMedia, getDemoFile, makeId, saveDemoFile, useDemo, writeDemo } from "../../lib/demo-store";

const avatars = ["💗", "🐻", "🌸", "🐱", "🦋", "⭐"];

function ProfilePhoto({ media }: { media?: DemoMedia }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let objectUrl = ""; let active = true; if (!media) { setUrl(""); return; } void getDemoFile(media.id).then((blob) => { if (blob && active) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(() => undefined); return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); }; }, [media?.id]);
  return url ? <img src={url} alt="Foto de perfil de prueba" className="profile-photo-preview" /> : null;
}

export default function Perfil() {
  const { state, ready, current } = useDemo();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [avatar, setAvatar] = useState("💗");
  const [photo, setPhoto] = useState<DemoMedia | undefined>();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [newProfile, setNewProfile] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!current) { setName(""); setCity(""); setAvatar("💗"); setPhoto(undefined); setNewProfile(false); return; }
    setName(current.name); setCity(current.city); setAvatar(current.avatar); setPhoto(current.photo); setPhotoFile(null); setNewProfile(false);
  }, [current?.id]);

  async function createProfile(event: FormEvent) {
    event.preventDefault(); setMessage("");
    if (!name.trim()) { setMessage("Escribí un nombre para continuar."); return; }
    let accountPhoto: DemoMedia | undefined;
    if (photoFile && (photoFile.size > 5 * 1024 * 1024 || !photoFile.type.startsWith("image/"))) { setMessage("Elegí una imagen de hasta 5 MB."); return; }
    if (photoFile) { const id = makeId(); try { await saveDemoFile(id, photoFile); accountPhoto = { id, name: photoFile.name, type: photoFile.type, size: photoFile.size }; } catch { setMessage("No se pudo guardar esa foto. Probá con otra imagen más pequeña."); return; } }
    const account: DemoAccount = { id: makeId(), name: name.trim(), city: city.trim(), avatar, photo: accountPhoto };
    writeDemo({ ...state, accounts: [...state.accounts, account], activeUserId: account.id });
    setName(""); setCity(""); setAvatar("💗"); setPhotoFile(null); setNewProfile(false);
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); setMessage("");
    if (!current) { setMessage("Creá primero un perfil de prueba."); return; }
    if (!name.trim()) { setMessage("El nombre no puede quedar vacío."); return; }
    let accountPhoto = current.photo;
    if (photoFile) {
      if (photoFile.size > 5 * 1024 * 1024 || !photoFile.type.startsWith("image/")) { setMessage("Elegí una imagen de hasta 5 MB."); return; }
      const id = makeId();
      try { await saveDemoFile(id, photoFile); accountPhoto = { id, name: photoFile.name, type: photoFile.type, size: photoFile.size }; }
      catch { setMessage("No se pudo guardar esa foto. Probá con otra imagen más pequeña."); return; }
      if (current.photo) await deleteDemoFile(current.photo.id).catch(() => undefined);
    }
    const account = { ...current, name: name.trim(), city: city.trim(), avatar, photo: accountPhoto };
    writeDemo({ ...state, accounts: state.accounts.map((user) => user.id === current.id ? account : user), activity: state.couple?.memberIds.includes(current.id) ? addActivity(state, current.id, "actualizó su perfil", account.name) : state.activity });
    setPhoto(accountPhoto); setPhotoFile(null);
    setMessage("Perfil actualizado en este navegador.");
  }

  function createCouple() {
    if (!current) { setMessage("Creá tu perfil de prueba antes de armar el espacio."); return; }
    if (state.couple) { setMessage("Este navegador ya tiene un espacio de pareja en la demo."); return; }
    const couple = { id: makeId(), name: `Espacio de ${current.name}`, memberIds: [current.id], invite: null };
    writeDemo({ ...state, couple, activity: addActivity(state, current.id, "creó el espacio de pareja", couple.name) });
    setMessage("Espacio creado. Ahora generá un código de invitación.");
  }

  function createInvite() {
    if (!current || state.couple?.memberIds[0] !== current.id || (state.couple?.memberIds.length ?? 0) >= 2) { setMessage("Solo la persona que creó el espacio puede generar una invitación en esta DEMO."); return; }
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    const code = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    const invite = { code, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), used: false };
    writeDemo({ ...state, couple: { ...state.couple!, invite }, activity: addActivity(state, current.id, "generó una invitación", "Espacio de pareja") });
    setMessage("Código generado. Copialo y luego cambialo al otro perfil de prueba para aceptarlo aquí mismo.");
  }

  function joinCouple(event: FormEvent) {
    event.preventDefault(); setMessage("");
    const invite = state.couple?.invite;
    if (!current) { setMessage("Creá el segundo perfil de prueba antes de aceptar."); return; }
    if (!invite || invite.used || invite.expiresAt < new Date().toISOString() || invite.code !== inviteCode.trim().toUpperCase().replace(/[-\s]/g, "")) { setMessage("El código no es válido, ya se usó o venció."); return; }
    if (state.couple!.memberIds.includes(current.id)) { setMessage("Este perfil ya forma parte del espacio."); return; }
    if (state.couple!.memberIds.length >= 2) { setMessage("El espacio ya tiene sus dos integrantes."); return; }
    const couple = { ...state.couple!, memberIds: [...state.couple!.memberIds, current.id], invite: { ...invite, used: true } };
    writeDemo({ ...state, couple, activity: addActivity(state, current.id, "se unió al espacio de pareja", couple.name) });
    setInviteCode(""); setMessage("¡Listo! Los dos perfiles de prueba comparten este espacio en el navegador.");
  }

  const couple = state.couple;
  const coupleMember = Boolean(current && couple?.memberIds.includes(current.id));
  const inviteActive = Boolean(couple?.invite && !couple.invite.used && couple.invite.expiresAt > new Date().toISOString());
  const visibleActivity = coupleMember ? state.activity : [];

  return <AppShell><main className="page-wrap app-page">
    <PageIntro eyebrow="UN ESPACIO QUE TE REPRESENTA" title="Mi perfil" description="Prepará tu espacio y, si querés, creá una pareja de prueba en este navegador." icon="🌷" />
    <DemoNotice>Los perfiles de esta versión son perfiles de prueba sin contraseña. No son cuentas reales y no protegen los datos. La conexión de Supabase queda preparada para configurar más adelante.</DemoNotice>

    {!ready ? <p>Cargando perfil…</p> : <div className="profile-layout">
      <section className="panel profile-card"><div className="panel-heading"><div><p className="eyebrow">PERFIL DE PRUEBA</p><h2>{current ? "Tu rincón" : "Empezá por acá"}</h2></div><span className="heading-flower">♡</span></div>
        {current && !newProfile ? <form className="form-stack" onSubmit={saveProfile}><div className="avatar-picker"><div className="large-avatar">{photo ? <ProfilePhoto media={photo} /> : avatar}</div><p className="field-label">Elegí un avatar</p><div className="avatar-options">{avatars.map((item) => <button className={`avatar-option ${avatar === item ? "selected" : ""}`} type="button" key={item} onClick={() => setAvatar(item)} aria-label={`Elegir avatar ${item}`} aria-pressed={avatar === item}>{item}</button>)}</div></div><label className="field-label">Foto de perfil <span className="optional-label">(opcional, hasta 5 MB en la DEMO)</span><input type="file" accept="image/*" onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)} /></label><label className="field-label">Tu nombre<input value={name} onChange={(event) => setName(event.target.value)} placeholder="¿Cómo te llamamos?" required /></label><label className="field-label">Tu ciudad <span className="optional-label">(opcional)</span><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Ej.: Buenos Aires" /></label><button className="button button-primary" type="submit">Guardar perfil <span>♡</span></button></form> : <form className="form-stack" onSubmit={createProfile}><label className="field-label">Tu nombre<input value={name} onChange={(event) => setName(event.target.value)} placeholder="¿Cómo te llamamos?" required /></label><label className="field-label">Tu ciudad <span className="optional-label">(opcional)</span><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Ej.: Buenos Aires" /></label><label className="field-label">Foto de perfil <span className="optional-label">(opcional, hasta 5 MB en la DEMO)</span><input type="file" accept="image/*" onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)} /></label><div className="avatar-options">{avatars.map((item) => <button className={`avatar-option ${avatar === item ? "selected" : ""}`} type="button" key={item} onClick={() => setAvatar(item)} aria-label={`Elegir avatar ${item}`} aria-pressed={avatar === item}>{item}</button>)}</div><button className="button button-primary" type="submit">Crear perfil de prueba <span>→</span></button></form>}
        {message && <p className="inline-message" role="status">{message}</p>}
      </section>

      <div className="profile-side"><section className="panel couple-panel"><div className="panel-heading"><div><p className="eyebrow">SU LUGAR COMPARTIDO</p><h2>{coupleMember ? couple?.name : "Espacio de pareja"}</h2></div><span className="heading-flower">♡</span></div>
          {!couple ? <><p>{state.couple ? "Este perfil de prueba no forma parte del espacio existente." : "Un solo espacio para guardar recuerdos y fechas que puedan ver los dos."}</p>{!state.couple && <button className="button button-secondary" onClick={createCouple} disabled={!current}>Crear espacio de pareja <span>♡</span></button>}</> : coupleMember ? <><div className="member-list">{couple.memberIds.map((id, index) => { const member = state.accounts.find((user) => user.id === id); return <div className="member-row" key={id}><span className="avatar-small member-avatar">{member?.avatar ?? "♡"}</span><span><strong>{member?.name ?? "Perfil de prueba"}</strong><small>{index === 0 ? "Creó el espacio" : "Se unió con invitación"}</small></span><span className="member-check">✓</span></div>; })}{couple.memberIds.length < 2 && <div className="member-pending"><span>＋</span><div><strong>Falta una persona</strong><small>Generá un código y aceptalo desde otro perfil de prueba.</small></div></div>}</div>
            {coupleMember && couple.memberIds[0] === current?.id && couple.memberIds.length < 2 && <div className="invite-controls">{!inviteActive ? <button className="button button-secondary" onClick={createInvite}>Generar código de invitación <span>↗</span></button> : <div className="invite-code"><span>CÓDIGO · VENCE EN 48 HORAS</span><strong>{couple.invite?.code.match(/.{1,4}/g)?.join("-")}</strong><button type="button" className="text-link" onClick={() => { void navigator.clipboard?.writeText(couple.invite!.code).then(() => setMessage("Código copiado."), () => setMessage("Seleccioná el código para copiarlo manualmente.")); }}>Copiar código</button></div>}</div>}
            </> : <p>Si tenés el código de invitación, ingresalo abajo para unirte en esta DEMO local.</p>}
            {!coupleMember && current && couple && couple.memberIds.length < 2 && <form className="join-form" onSubmit={joinCouple}><label className="field-label">¿Tenés un código de invitación?<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Pegá el código" autoComplete="off" /></label><button className="button button-primary" type="submit">Aceptar invitación</button></form>}
            {coupleMember && couple && couple.memberIds.length >= 2 && <p className="success-note">Este espacio de prueba tiene sus dos integrantes.</p>}
        </section>

        {state.accounts.length > 0 && <section className="panel switch-panel"><div className="panel-heading"><div><p className="eyebrow">CAMBIAR DE PERFIL</p><h2>Perfiles de prueba</h2></div></div><p className="field-help">Para simular a la segunda persona, creá otro perfil en este mismo navegador y cambialo desde acá.</p><div className="profile-switch-list">{state.accounts.map((account) => <button type="button" className={`profile-switch ${account.id === current?.id ? "active" : ""}`} key={account.id} onClick={() => writeDemo({ ...state, activeUserId: account.id })}><span className="avatar-small">{account.avatar}</span><span><strong>{account.name}</strong><small>{account.id === current?.id ? "Perfil activo" : "Cambiar a este perfil"}</small></span><span>{account.id === current?.id ? "✓" : "→"}</span></button>)}<button className="add-profile" onClick={() => { setNewProfile(true); setName(""); setCity(""); setPhoto(undefined); setPhotoFile(null); setMessage(""); document.querySelector(".profile-card")?.scrollIntoView({ behavior: "smooth" }); }}>＋ Crear otro perfil de prueba</button></div></section>}
      </div>
    </div>}
    <section className="activity-section"><div className="section-heading"><div><p className="eyebrow">LO QUE VA PASANDO</p><h2>Actividad reciente</h2></div></div>{visibleActivity.length === 0 ? <EmptyState icon="✧" title="Todavía no hay actividad">Cuando alguien cree o cambie algo compartido, aparecerá acá.</EmptyState> : <div className="activity-list">{visibleActivity.slice(0, 8).map((item) => <div className="activity-row" key={item.id}><span className="activity-dot">♡</span><p><strong>{state.accounts.find((account) => account.id === item.userId)?.name ?? "Perfil de prueba"}</strong> {item.action} <strong>{item.target}</strong><small>{new Date(item.at).toLocaleString("es-AR")}</small></p></div>)}</div>}</section>
  </main></AppShell>;
}
