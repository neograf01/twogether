"use client";

import { useEffect, useState } from "react";

export type DemoAccount = { id: string; name: string; city: string; avatar: string; photo?: DemoMedia };
export type DemoInvite = { code: string; expiresAt: string; used: boolean };
export type DemoCouple = { id: string; name: string; memberIds: string[]; invite: DemoInvite | null };
export type DemoMedia = { id: string; name: string; type: string; size: number };
export type DemoMemory = {
  id: string; title: string; description: string; date: string; scope: "private" | "shared";
  ownerId: string; coupleId?: string; createdAt: string; updatedAt: string; media: DemoMedia[];
};
export type DemoCalendarDay = { date: string; title: string; message: string };
export type DemoCalendar = {
  id: string; title: string; startDate: string; endDate: string; days: DemoCalendarDay[];
  finalTitle: string; finalMessage: string; ownerId: string; scope: "private" | "shared";
  coupleId?: string; createdAt: string;
};
export type DemoActivity = { id: string; userId: string; action: string; target: string; at: string };
export type DemoState = {
  activeUserId: string | null; accounts: DemoAccount[]; couple: DemoCouple | null;
  memories: DemoMemory[]; calendars: DemoCalendar[]; activity: DemoActivity[];
};

const KEY = "twogether-demo-v2";
const EVENT = "twogether-demo-change";
const EMPTY: DemoState = { activeUserId: null, accounts: [], couple: null, memories: [], calendars: [], activity: [] };

export function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function readDemo(): DemoState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const value = localStorage.getItem(KEY);
    if (!value) {
      const oldProfile = JSON.parse(localStorage.getItem("twogether-perfil") ?? "null");
      const oldMemories = JSON.parse(localStorage.getItem("twogether-recuerdos") ?? "[]");
      const oldSurprises = JSON.parse(localStorage.getItem("twogether-calendario") ?? "[]");
      if (!oldProfile && !(Array.isArray(oldMemories) && oldMemories.length) && !(Array.isArray(oldSurprises) && oldSurprises.length)) return EMPTY;
      const account: DemoAccount = { id: "legacy-local-profile", name: oldProfile?.nombre || "Mi perfil", city: oldProfile?.ciudad || "", avatar: oldProfile?.avatar || "💗" };
      const memories: DemoMemory[] = Array.isArray(oldMemories) ? oldMemories.map((item) => ({
        id: String(item.id ?? makeId()), title: String(item.titulo ?? "Recuerdo"), description: String(item.mensaje ?? ""),
        date: parseLegacyDate(item.fecha), scope: "private", ownerId: account.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), media: [],
      })) : [];
      const calendars: DemoCalendar[] = Array.isArray(oldSurprises) ? oldSurprises.map((item) => {
        const date = String(item.fecha ?? localDate());
        return { id: String(item.id ?? makeId()), title: String(item.titulo ?? "Sorpresa"), startDate: date, endDate: date,
          days: [{ date, title: String(item.titulo ?? "Sorpresa"), message: String(item.mensaje ?? "") }], finalTitle: "Sorpresa final", finalMessage: "",
          ownerId: account.id, scope: "private", createdAt: new Date().toISOString() };
      }) : [];
      const migrated = { ...EMPTY, activeUserId: account.id, accounts: [account], memories, calendars };
      localStorage.setItem(KEY, JSON.stringify(migrated));
      return migrated;
    }
    const parsed = JSON.parse(value) as Partial<DemoState>;
    return { ...EMPTY, ...parsed };
  } catch { return EMPTY; }
}

function parseLegacyDate(value: string | undefined) {
  if (!value) return localDate();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parts = value.split("/");
  if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  return localDate();
}

export function writeDemo(next: DemoState) {
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function useDemo() {
  const [state, setState] = useState<DemoState>(EMPTY);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setState(readDemo()); setReady(true); };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return { state, ready, current: state.accounts.find((user) => user.id === state.activeUserId) ?? null };
}

export function addActivity(state: DemoState, userId: string, action: string, target: string): DemoActivity[] {
  return [{ id: makeId(), userId, action, target, at: new Date().toISOString() }, ...state.activity].slice(0, 30);
}

const DB_NAME = "twogether-demo-files";
const STORE = "media";
function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDemoFile(id: string, file: File) {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getDemoFile(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  const file = await new Promise<Blob | null>((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(id);
    request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return file;
}

export async function deleteDemoFile(id: string) {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function formatDate(value: string) {
  if (!value) return "";
  return new Date(`${value}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}
