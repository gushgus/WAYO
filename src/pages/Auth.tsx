import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api, load, signIn, toast, useStore } from "../api";
import { Friend } from "../art";
import { FIELDS, GRADES, WORRIES } from "../types";
import { Back, Screen, Sheet } from "../ui";

const DOCS = { terms: "서비스 이용약관", privacy: "개인정보 수집과 이용" };
const TERMS = [
  ["1. WAYO가 하는 일", "나를 알아보는 테스트를 하고, 이어지는 진로와 프로그램을 살펴볼 수 있어요."],
  ["2. 가입할 수 있는 사람", "만 14세 이상이면 구글 계정으로 가입할 수 있어요."],
  ["3. 테스트 결과", "결과는 판정이 아니라 지금의 나를 보는 참고자료예요."],
  ["4. 다른 사이트로 가는 링크", "프로그램 신청은 각 기관의 공식 사이트에서 진행돼요."],
  ["5. 그만 쓰고 싶을 때", "마이에서 언제든지 탈퇴할 수 있어요."],
];
const PRIVACY = [
  ["모으는 정보", "구글 계정의 이름과 이메일\n학년, 관심 분야, 진로 고민\n테스트 답과 결과, 저장한 것\n활동 기록(본 항목, 신청 페이지 클릭)"],
  ["쓰는 곳", "로그인, 결과 보여주기,\n진로와 프로그램 추천"],
  ["보관 기간", "탈퇴할 때까지"],
  ["동의하지 않으면", "WAYO에 가입할 수 없어요"],
];
declare const google: any;

export function Login() {
  const navigate = useNavigate();
  const [checks, setChecks] = useState([false, false, false]);
  const [doc, setDoc] = useState<keyof typeof DOCS | "">("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLDivElement>(null);
  const agreed = checks.every(Boolean);
  const { token } = useStore();

  useEffect(() => { api<{ googleClientId: string }>("/config").then(c => setClientId(c.googleClientId)).catch(e => toast(e.message)); }, []);
  useEffect(() => { if (token && !busy) navigate("/home", { replace: true }); }, [token, busy, navigate]);

  async function finish(path: string, body: object) {
    setBusy(true);
    try {
      const r = await api<{ token: string; needsProfile: boolean }>(path, "POST", body);
      signIn(r.token);
      await load();
      navigate(r.needsProfile ? "/profile" : "/home", { replace: true });
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!clientId) return;
    const render = () => {
      google.accounts.id.initialize({ client_id: clientId, callback: (r: { credential: string }) => finish("/auth/google", { credential: r.credential, agreed: true }) });
      google.accounts.id.renderButton(button.current, { theme: "outline", size: "large", shape: "pill", width: Math.min(400, button.current!.offsetWidth), text: "signin_with", locale: "ko" });
    };
    if (typeof google !== "undefined") return render();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = render;
    s.onerror = () => toast("구글 로그인을 불러오지 못했어요");
    document.head.appendChild(s);
  }, [clientId]);

  const rows = [
    { label: "만 14세 이상이에요 (필수)" },
    { label: "서비스 이용약관 동의 (필수)", doc: "terms" as const },
    { label: "개인정보 수집과 이용 동의 (필수)", doc: "privacy" as const },
  ];

  return (
    <Screen plain>
      <Back />
      <div className="flex flex-col items-center gap-3 text-center">
        <Friend name="friends" height={140} />
        <h1 className="title text-[44px]">같이 길을<br />찾아볼까요?</h1>
        <p className="text-sm">결과와 저장한 진로를 모아 둘 계정을 만들어요.</p>
      </div>
      {clientId
        ? <div className="relative w-full">
            <div ref={button} inert={!agreed} className="flex min-h-14 w-full justify-center" />
            {!agreed && <button type="button" aria-label="구글로 로그인하기" className="absolute inset-0 w-full cursor-pointer" onClick={() => toast("필수 항목에 모두 동의해 주세요")} />}
          </div>
        : <button type="button" className="btn btn-yellow !bg-white !bg-none" disabled={busy || clientId === null}
            onClick={() => (!agreed ? toast("필수 항목에 모두 동의해 주세요") : finish("/auth/demo", { agreed: true }))}>
            <b className="text-[#4285f4]">G</b>{clientId === "" ? "체험 계정으로 시작하기" : "구글로 로그인하기"}
          </button>}
      {clientId === "" && <p className="-mt-2 text-center text-xs">구글 로그인을 연결하기 전이라 체험 계정으로 들어가요.</p>}
      <section className="win">
        <div className="win-bar bar-yellow"><h2 className="jua text-sm">시작하기 전에 확인해요</h2></div>
        <ul className="px-4 py-2">
          {rows.map((r, i) => (
            <li key={r.label} className="flex items-center">
              <label className="flex min-h-12 flex-1 items-center gap-3 text-sm">
                <input type="checkbox" className="size-6 accent-[#2c4a9e]" checked={checks[i]} onChange={e => setChecks(checks.map((c, j) => (j === i ? e.target.checked : c)))} />
                {r.label}
              </label>
              {r.doc && <button type="button" className="min-h-11 px-2 text-xs underline" onClick={() => setDoc(r.doc)}>보기</button>}
            </li>
          ))}
        </ul>
      </section>
      {doc && (
        <Sheet title={DOCS[doc]} onClose={() => setDoc("")}>
          <p className="rounded-xl bg-[#fff5bd] px-4 py-3 text-[13px] leading-6">지금은 자리를 보여주는 예시 글이에요. 실제 내용으로 바꿔야 해요.</p>
          {doc === "terms"
            ? TERMS.map(([h, p]) => <section key={h} className="mt-2"><h3 className="jua">{h}</h3><p className="text-sm leading-7">{p}</p></section>)
            : <dl>{PRIVACY.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[92px_1fr] gap-2 border-b-2 border-dashed border-[#a9d0f5] py-3 text-sm last:border-0">
                  <dt className="jua">{k}</dt>
                  <dd className="leading-7 whitespace-pre-line">{v}{k === "보관 기간" && <span className="tag tag-pink ml-2">확인 필요</span>}</dd>
                </div>))}</dl>}
          <button type="button" className="btn btn-yellow mt-3" onClick={() => setDoc("")}>다 읽었어요</button>
        </Sheet>
      )}
    </Screen>
  );
}

export function Profile() {
  const navigate = useNavigate();
  const profile = useStore().data!.profile;
  const [grade, setGrade] = useState(profile.grade);
  const [fields, setFields] = useState(profile.fields);
  const [worry, setWorry] = useState(profile.worry);
  const [busy, setBusy] = useState(false);
  const unsure = "아직 모르겠어요";
  const toggle = (f: string) => setFields(cur => cur.includes(f) ? cur.filter(x => x !== f) : f === unsure ? [f] : [...cur.filter(x => x !== unsure), f]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!grade) return toast("학년을 골라 주세요");
    setBusy(true);
    try {
      await api("/me/profile", "PUT", { grade, fields, worry });
      await load();
      navigate(profile.grade ? "/my" : "/home", { replace: true });
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen plain>
      <Back title="기본 정보" />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex items-center justify-between"><h1 className="title text-[42px]">나를 조금만<br />알려 주세요</h1><Friend name="flower" height={96} /></div>
        <fieldset>
          <legend className="jua mb-2 text-lg">학년</legend>
          <div className="grid grid-cols-3 gap-2">
            {GRADES.map(g => <button key={g} type="button" aria-pressed={g === grade} onClick={() => setGrade(g)} className="pick jua justify-center">{g}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="jua mb-2 flex w-full justify-between text-lg">관심 분야<span className="font-sans text-xs">여러 개 골라도 돼요</span></legend>
          <div className="flex flex-wrap gap-2">
            {FIELDS.map(f => <button key={f} type="button" aria-pressed={fields.includes(f)} onClick={() => toggle(f)} className="chip">{f}</button>)}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="jua mb-2 text-lg">지금의 진로 고민</legend>
          {WORRIES.map(w => <button key={w} type="button" aria-pressed={w === worry} onClick={() => setWorry(w === worry ? "" : w)} className="pick">{w}</button>)}
        </fieldset>
        <button className="btn btn-yellow" disabled={busy}>{profile.grade ? "저장하기" : "다음"}</button>
        {!profile.grade && <p className="text-center text-xs">나중에 마이에서 바꿀 수 있어요</p>}
      </form>
    </Screen>
  );
}
