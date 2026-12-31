import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { api, load, toast, useStore } from "../api";
import { FIELDS, GRADES } from "../types";
import { Back, H2, Notice, Row, Screen, SearchBox, status } from "../ui";

type Stale = { days: number; items: { type: "program" | "country"; id: string; name: string; checkedAt: string }[]; careers: { count: number; oldest: string | null } };
type Form = {
  name: string; category: string; summary: string; country: string; organizer: string; eligibility: string; participation: string;
  place: string; language: string; cost: string; benefits: string; period: string; guardianConsent: string; url: string;
  applyFrom: string | null; applyTo: string; field: string; gradeFrom: string; gradeTo: string;
  interests: string[]; careers: string[]; envTags: string[];
};
const EMPTY: Form = {
  name: "", category: "", summary: "", country: "대한민국", organizer: "", eligibility: "", participation: "", place: "", language: "한국어", cost: "",
  benefits: "", period: "", guardianConsent: "확인 필요", url: "", applyFrom: null, applyTo: "", field: "", gradeFrom: "중1", gradeTo: "고3", interests: [], careers: [], envTags: [],
};
type TextKey = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];
const TOP: [TextKey, string, string][] = [
  ["name", "이름", ""], ["category", "종류", "예: 공모전, 캠프, 교육"], ["organizer", "주최 기관", ""], ["summary", "한 줄 소개", ""], ["url", "공식 링크", "https:// 로 시작하는 주소"],
];
const REST: [TextKey, string, string][] = [
  ["period", "활동 기간", "예: 2027년 2월 중 3일"], ["eligibility", "지원 자격", ""], ["participation", "참가 방식", "예: 개인, 팀"], ["country", "국가", ""],
  ["place", "장소", "온라인이면 ‘온라인’이라고만 적어요"], ["language", "사용 언어", ""], ["cost", "비용", "‘무료’ 또는 ‘90,000원’처럼 적어요"], ["benefits", "혜택", ""], ["guardianConsent", "보호자 동의", "예: 필요, 확인 필요"],
];
const LONG: TextKey[] = ["summary", "eligibility", "benefits"];
const INTERESTS = ["만들기", "탐구하기", "표현하기", "돕기", "이끌기", "정리하기"];
const ENV = ["혼자", "함께", "개념", "실습", "안내", "자율", "다양하게", "깊게"];
const inputClass = "card min-h-12 w-full px-3 text-base";

/** 버튼을 숨기는 것일 뿐이고, 실제 권한은 백엔드가 확인한다. */
const useIsAdmin = () => useStore().data!.role === "admin";

export function AdminHome() {
  const isAdmin = useIsAdmin();
  const { programs, today } = useStore().data!;
  const [stale, setStale] = useState<Stale>();
  const [error, setError] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState("");
  const refresh = () => api<Stale>("/admin/stale-items").then(s => { setStale(s); setError(""); }, e => setError(e.message));
  useEffect(() => { if (isAdmin) void refresh(); }, [isAdmin]);
  if (!isAdmin) return <Navigate to="/my" replace />;

  async function confirm(id: string) {
    setBusy(id);
    try {
      await api(`/admin/programs/${id}`, "PATCH", {});
      await Promise.all([refresh(), load()]);
      toast("오늘 확인한 것으로 바꿨어요");
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy("");
  }
  const list = programs.filter(p => `${p.name} ${p.org}`.toLowerCase().includes(word.trim().toLowerCase()));

  return (
    <Screen tab="/my">
      <Back title="관리자" />
      <Link to="/admin/programs/new" className="btn btn-yellow">새 프로그램 등록하기</Link>
      <H2 aside="30일 넘게 확인하지 않은 것">다시 확인할 자료</H2>
      {error && <p role="alert" className="card p-4 text-sm">{error} <button type="button" className="min-h-11 underline" onClick={refresh}>다시 시도</button></p>}
      {!stale && !error && <p role="status" className="card p-4 text-sm">불러오는 중…</p>}
      {stale && !stale.items.length && !stale.careers.count && <p className="card p-4 text-sm">모두 최근에 확인했어요.</p>}
      {stale?.items.map(x => (
        <article key={x.type + x.id} className="card flex flex-col gap-2 p-3">
          <h3 className="jua text-[15px]">{x.name}</h3>
          <p className="text-xs">{x.checkedAt.replaceAll("-", ".")} 확인{x.type === "country" && " · 나라 비교 자료는 데이터 담당이 고쳐요"}</p>
          {x.type === "program" && (
            <div className="grid grid-cols-2 gap-2">
              <Link to={`/admin/programs/${x.id}`} className="pick jua justify-center">고치기</Link>
              <button type="button" className="pick jua justify-center" disabled={busy === x.id} onClick={() => confirm(x.id)}>바뀐 것 없음</button>
            </div>
          )}
        </article>
      ))}
      {!!stale?.careers.count && <p className="card p-4 text-sm">직업·전공 {stale.careers.count}개도 오래됐어요. 커리어넷에서 자료를 다시 받아 주세요.</p>}

      <H2 aside={`${list.length}개`}>프로그램 고치기</H2>
      <SearchBox value={word} onChange={setWord} label="고칠 프로그램 검색" placeholder="프로그램이나 기관 이름" />
      {list.map(p => <Row key={p.id} to={`/admin/programs/${p.id}`} icon={p.icon} title={p.name} sub={`${status(p, today) === "closed" ? "마감" : `${p.applyTo} 마감`} · ${p.checkedAt} 확인`} />)}
      {!list.length && <p className="card p-4 text-sm">찾는 프로그램이 없어요.</p>}
    </Screen>
  );
}

export function AdminProgram() {
  const isAdmin = useIsAdmin();
  const { id } = useParams();
  const [form, setForm] = useState<Form | null>(id ? null : EMPTY);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    setError("");
    setForm(id ? null : EMPTY);
    if (id) api<Form>(`/admin/programs/${id}`).then(f => alive && setForm(f), e => alive && setError(e.message));
    return () => { alive = false; };
  }, [id, isAdmin]);
  if (!isAdmin) return <Navigate to="/my" replace />;
  return (
    <Screen tab="/my">
      <Back title={id ? "프로그램 고치기" : "새 프로그램"} />
      {error ? <Notice title="불러오지 못했어요"><p className="text-sm">{error}</p><Link to="/admin" className="btn btn-yellow">관리자 화면으로</Link></Notice>
        : form ? <ProgramForm key={id ?? "new"} id={id} start={form} /> : <p role="status" className="jua mt-24 text-center">불러오는 중…</p>}
    </Screen>
  );
}

function ProgramForm({ id, start }: { id?: string; start: Form }) {
  const navigate = useNavigate();
  const { careers } = useStore().data!;
  const [form, setForm] = useState(start);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState({ field: "", message: "" });
  const change = (next: Partial<Form>) => { setForm(f => ({ ...f, ...next })); setWrong({ field: "", message: "" }); };
  const toggle = (key: "interests" | "careers" | "envTags", v: string) => change({ [key]: form[key].includes(v) ? form[key].filter(x => x !== v) : [...form[key], v] });
  const found = word.trim() ? careers.filter(c => c.name.includes(word.trim()) && !form.careers.includes(c.id)).slice(0, 6) : [];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ id: string }>(`/admin/programs${id ? `/${id}` : ""}`, id ? "PATCH" : "POST", form);
      await load();
      toast(id ? "고친 내용을 저장했어요" : "프로그램을 등록했어요");
      navigate(`/programs/${r.id}`, { replace: true });
    } catch (e) {
      const { message, field = "" } = e as Error & { field?: string };
      setWrong({ field, message });
      if (field) document.getElementById(`f-${field}`)?.scrollIntoView({ block: "center" });
      else toast(message);
      setBusy(false);
    }
  }
  const Wrong = (key: string) => wrong.field === key && <p id={`e-${key}`} role="alert" className="text-[13px] text-[#b3164f]">{wrong.message}</p>;
  const described = (key: string) => ({ id: `f-${key}`, "aria-invalid": wrong.field === key || undefined, "aria-describedby": wrong.field === key ? `e-${key}` : undefined });
  const field = ([key, label, hint]: [TextKey, string, string]) => (
    <div key={key} className="flex flex-col gap-1.5">
      <label htmlFor={`f-${key}`} className="jua text-sm">{label} *</label>
      {LONG.includes(key)
        ? <textarea {...described(key)} rows={3} value={form[key]} placeholder={hint} onChange={e => change({ [key]: e.target.value })} className={`${inputClass} py-2.5 leading-7`} />
        : <input {...described(key)} value={form[key]} placeholder={hint} inputMode={key === "url" ? "url" : undefined} onChange={e => change({ [key]: e.target.value })} className={inputClass} />}
      {Wrong(key)}
    </div>
  );
  const select = (key: "field" | "gradeFrom" | "gradeTo", label: string, options: string[]) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`f-${key}`} className="jua text-sm">{label} *</label>
      <select {...described(key)} value={form[key]} onChange={e => change({ [key]: e.target.value })} className={inputClass}>
        {!form[key] && <option value="">골라 주세요</option>}
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
      {Wrong(key)}
    </div>
  );
  const date = (key: "applyFrom" | "applyTo", label: string) => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={`f-${key}`} className="jua text-sm">{label}</label>
      <input {...described(key)} type="date" value={form[key] ?? ""} onChange={e => change({ [key]: e.target.value || (key === "applyFrom" ? null : "") })} className={`${inputClass} min-w-0 !px-2`} />
      {Wrong(key)}
    </div>
  );
  const chips = (key: "interests" | "envTags", label: string, options: string[]) => (
    <fieldset id={`f-${key}`}>
      <legend className="jua mb-1.5 text-sm">{label}</legend>
      <div className="flex flex-wrap gap-2">{options.map(o => <button key={o} type="button" aria-pressed={form[key].includes(o)} className="chip" onClick={() => toggle(key, o)}>{o}</button>)}</div>
      {Wrong(key)}
    </fieldset>
  );

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <p className="card !bg-[#fff5bd] p-3 text-[13px] leading-6">공식 페이지를 보고 적어 주세요. 모르는 칸은 ‘확인 필요’라고 적어요. 저장하면 확인 날짜가 오늘로 바뀌어요.</p>
      {TOP.map(field)}
      <div className="grid grid-cols-2 gap-2">{date("applyFrom", "신청 시작일")}{date("applyTo", "신청 마감일 *")}</div>
      <p className="-mt-2 text-xs">시작일을 모르면 비워 두세요.</p>
      {select("field", "분야", [...FIELDS.slice(0, -1), "여러 분야"])}
      <div className="grid grid-cols-2 gap-2">{select("gradeFrom", "대상 학년 (부터)", GRADES)}{select("gradeTo", "대상 학년 (까지)", GRADES)}</div>
      {chips("interests", "어떤 활동인가요? *", INTERESTS)}
      {REST.map(field)}
      {chips("envTags", "학습 환경 (알 수 있는 것만)", ENV)}
      <div id="f-careers" className="flex flex-col gap-2">
        <h2 className="jua text-sm">이어지는 진로</h2>
        {form.careers.length > 0 && <div className="flex flex-wrap gap-2">{form.careers.map(c => { const name = careers.find(x => x.id === c)?.name ?? c; return <button key={c} type="button" className="chip" aria-label={`${name} 빼기`} onClick={() => toggle("careers", c)}>{name} ✕</button>; })}</div>}
        <SearchBox value={word} onChange={setWord} label="이어지는 진로 검색" placeholder="직업이나 전공 이름" />
        {found.map(c => <button key={c.id} type="button" className="pick" onClick={() => { toggle("careers", c.id); setWord(""); }}>{c.name} <span className="text-xs">({c.kind === "job" ? "직업" : "전공"}) 더하기</span></button>)}
        {word.trim() && !found.length && <p className="text-xs">더할 진로를 찾지 못했어요.</p>}
        {Wrong("careers")}
      </div>
      <button type="submit" className="btn btn-yellow" disabled={busy}>{id ? "고친 내용 저장" : "등록하기"}</button>
    </form>
  );
}
