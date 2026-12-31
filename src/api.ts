import { useEffect, useSyncExternalStore } from "react";
import type { Catalog, Profile, Saved, TestRow } from "./types";

const KEY = "wayo-token";
export const getToken = () => localStorage.getItem(KEY) ?? "";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      headers: {
        ...(getToken() && { authorization: `Bearer ${getToken()}` }),
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("인터넷 연결을 확인하고 다시 시도해 주세요", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401 && state.token) signOut();
  if (!res.ok)
    throw new ApiError(data.error ?? "잠시 뒤 다시 시도해 주세요", res.status);
  return data;
}

export type Me = {
  profile: Profile;
  saved: Saved;
  tests: TestRow[];
  inProgress: boolean;
  /** 최근에 본 것. 활동 기록이 없는 백엔드에서는 오지 않는다. */
  recent?: { type: keyof Saved; id: string }[];
};
type State = {
  token: string;
  data: (Catalog & Me) | null;
  error: string;
  toast: string;
  exit: string;
};

let state: State = {
  token: getToken(),
  data: null,
  error: "",
  toast: "",
  exit: "/login",
};
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((f) => f());
};
export const useStore = () =>
  useSyncExternalStore(
    (f) => (listeners.add(f), () => listeners.delete(f)),
    () => state,
  );

let timer = 0;
export function toast(message: string) {
  clearTimeout(timer);
  set({ toast: message });
  timer = window.setTimeout(() => set({ toast: "" }), 2600);
}

export async function load() {
  set({ error: "" });
  try {
    const [catalog, me] = await Promise.all([
      api<Catalog>("/catalog"),
      api<Me>("/me"),
    ]);
    set({ data: { ...catalog, ...me } });
  } catch (e) {
    if ((e as ApiError).status !== 401) set({ error: (e as Error).message });
  }
}

export function signIn(token: string) {
  localStorage.setItem(KEY, token);
  set({ token, data: null });
}
/** exit: 로그인이 풀린 뒤 보여줄 화면 */
export function signOut(exit = "/login") {
  localStorage.removeItem(KEY);
  set({ token: "", data: null, error: "", exit });
}

export async function toggleSaved(type: keyof Saved, id: string) {
  const data = state.data!;
  const on = data.saved[type].includes(id);
  const apply = (saved: boolean) => {
    const cur = state.data!;
    const rest = cur.saved[type].filter((x) => x !== id);
    set({
      data: {
        ...cur,
        saved: { ...cur.saved, [type]: saved ? [id, ...rest] : rest },
      },
    });
  };
  apply(!on);
  try {
    await api(`/me/saved/${type}/${id}`, on ? "DELETE" : "PUT");
    toast(on ? "저장을 취소했어요" : "저장했어요");
  } catch (e) {
    apply(on);
    toast((e as Error).message);
  }
}

/** 활동 기록은 실패해도 화면을 막지 않는다. */
export function track(action: "view" | "apply_click", type: keyof Saved, id: string) {
  const data = state.data;
  if (!data?.recent) return;
  if (action === "view") {
    const rest = data.recent.filter((x) => x.type !== type || x.id !== id);
    set({ data: { ...data, recent: [{ type, id }, ...rest].slice(0, 5) } });
  }
  api("/me/activities", "POST", { action, type, id }).catch(() => {});
}
export function useView(type: keyof Saved, id?: string) {
  useEffect(() => {
    if (id) track("view", type, id);
  }, [type, id]);
}
