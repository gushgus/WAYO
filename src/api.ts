import { useEffect, useState, useSyncExternalStore } from "react";
import type { Career, Catalog, Profile, Program, Saved, TestRow } from "./types";

const KEY = "wayo-token";
export const getToken = () => localStorage.getItem(KEY) ?? "";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    /** 잘못 적은 칸 */
    public field?: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const token = getToken();
  let res = await send(path, method, body, token);
  if (res.status === 401 && token && !path.startsWith("/auth/")) {
    const fresh = await renew(token);
    if (fresh) res = await send(path, method, body, fresh);
    if (res.status === 401) signOut();
  }
  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    code?: string;
    field?: string;
    missing?: ConsentType[];
  };
  if (res.status === 403 && data.code === "CONSENT_REQUIRED")
    set({ consent: data.missing ?? [] });
  if (!res.ok)
    throw new ApiError(data.error ?? "잠시 뒤 다시 시도해 주세요", res.status, data.field);
  return data;
}

async function send(path: string, method: string, body: unknown, token: string) {
  try {
    return await fetch(`/api/v1${path}`, {
      method,
      headers: {
        ...(token && { authorization: `Bearer ${token}` }),
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("인터넷 연결을 확인하고 다시 시도해 주세요", 0);
  }
}

/**
 * 1시간이 지난 토큰을 새것으로 바꾼다. 로그인이 완전히 끝났으면 "" 를 준다.
 * 연장용 쿠키는 한 번만 쓸 수 있어서, 여러 요청이나 탭이 겹쳐도 차례로 들어와 먼저 받은 토큰을 함께 쓴다.
 */
async function renew(old: string): Promise<string> {
  const run = async () => {
    if (getToken() !== old) return getToken();
    const res = await send("/auth/refresh", "POST", undefined, "");
    // 잠깐의 서버 오류로 로그아웃시키지 않는다. 404 는 연장 기능이 없는 백엔드다.
    if (!res.ok && res.status !== 401 && res.status !== 404)
      throw new ApiError("잠시 뒤 다시 시도해 주세요", res.status);
    const { token = "" } = res.ok ? ((await res.json()) as { token?: string }) : {};
    // 기다리는 사이 로그아웃했으면 되살리지 않는다.
    if (getToken() !== old) return getToken();
    if (token) {
      localStorage.setItem(KEY, token);
      set({ token });
    }
    return token;
  };
  // 잠금은 https 와 localhost 에서만 된다. 없으면 이 탭 안에서만 차례를 지킨다.
  if (navigator.locks) return navigator.locks.request("wayo-renew", run);
  const turn = renewing.then(run, run);
  renewing = turn.catch(() => {});
  return turn;
}
let renewing: Promise<unknown> = Promise.resolve();

export type ConsentType = "age_14" | "terms" | "privacy";
export type Me = {
  profile: Profile;
  role?: "user" | "admin";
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
  /** 내용이 바뀌어 다시 동의받아야 하는 것 */
  consent: ConsentType[];
};

let state: State = {
  token: getToken(),
  data: null,
  error: "",
  toast: "",
  exit: "/login",
  consent: [],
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
    if ((e as ApiError).status !== 401 && !state.consent.length) set({ error: (e as Error).message });
  }
}

export function signIn(token: string) {
  localStorage.setItem(KEY, token);
  set({ token, data: null, consent: [] });
}
/** exit: 로그인이 풀린 뒤 보여줄 화면 */
export function signOut(exit = "/login") {
  localStorage.removeItem(KEY);
  set({ token: "", data: null, error: "", exit, consent: [] });
}
export async function logout() {
  try {
    await api("/auth/logout", "POST");
  } catch {
    /* 이미 끊긴 로그인도 화면에서는 나간다 */
  }
  signOut("/");
}

export async function agreeAgain(agreed: ConsentType[]) {
  await api("/me/consents", "PUT", { agreed });
  set({ consent: [], data: null });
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

/** 화면을 열 때마다 새로 받는다. path 가 바뀌면 다시 받고, 받는 동안 data 는 비어 있다. */
export function useGet<T>(path: string) {
  const [got, setGot] = useState<{ path: string; data?: T; error?: string }>();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let alive = true;
    setGot(undefined);
    api<T>(path).then(
      (data) => alive && setGot({ path, data }),
      (e) => alive && setGot({ path, error: (e as Error).message }),
    );
    return () => {
      alive = false;
    };
  }, [path, tries]);
  const mine = got?.path === path ? got : undefined;
  return { data: mine?.data, error: mine?.error ?? "", retry: () => setTries((n) => n + 1) };
}

/** 목록에는 진로의 긴 내용이 없을 수 있다. 그럴 때 상세를 따로 받아 온다. */
export function useCareer(career?: Career) {
  const [detail, setDetail] = useState<Career>();
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const id = career?.id;
  const full = !career || career.list.length > 0;
  useEffect(() => {
    if (full || !id) return;
    let alive = true;
    setError("");
    api<Career>(`/careers/${id}`).then(
      (c) => alive && setDetail(c),
      (e) => alive && setError((e as Error).message),
    );
    return () => {
      alive = false;
    };
  }, [id, full, tries]);
  const ready = full ? career : detail?.id === id ? detail : undefined;
  return { career: ready ?? career, ready: !!ready, error, retry: () => setTries((n) => n + 1) };
}

/** 마감된 프로그램 대신 볼 만한 것. 이 기능이 없는 백엔드이거나 실패하면 빈 목록이다. */
export function useSimilar(id: string | undefined, closed: boolean) {
  const [found, setFound] = useState<{ id: string; list: (Program & { reason: string })[] }>();
  useEffect(() => {
    if (!id || !closed) return;
    let alive = true;
    api<{ similar?: (Program & { reason: string })[] }>(`/programs/${id}`).then(
      (p) => alive && setFound({ id, list: p.similar ?? [] }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [id, closed]);
  return found?.id === id ? found!.list : [];
}
