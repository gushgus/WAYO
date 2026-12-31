import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  House,
  Search,
  Star,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { toggleSaved, useStore } from "./api";
import { IconArt } from "./art";
import type { Career, Program, Saved } from "./types";

const tabs = [
  { to: "/home", label: "홈", icon: House },
  { to: "/test", label: "나 알아보기", icon: Star },
  { to: "/careers", label: "진로 탐색", icon: Compass },
  { to: "/programs", label: "경험 찾기", icon: Bell },
  { to: "/my", label: "마이", icon: User },
];

/** 시작 화면을 뺀 모든 화면: 컴퓨터에서도 휴대폰 폭으로 보인다. */
export function Screen({
  children,
  tab,
  plain,
}: {
  children: React.ReactNode;
  tab?: string;
  plain?: boolean;
}) {
  return (
    <div className="min-h-dvh md:bg-[#cfe8ff]">
      <div className="sky mx-auto flex min-h-dvh w-full max-w-[430px] flex-col md:border-x-2 md:border-line">
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
          {children}
        </main>
        {!plain && (
          <nav
            aria-label="주 메뉴"
            className="sticky bottom-0 z-20 grid grid-cols-5 gap-1 border-t-[2.5px] border-line bg-gradient-to-b from-[#e3f2ff] to-[#a5d5fe] px-1.5 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))]"
          >
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={`jua flex flex-col items-center gap-0.5 rounded-lg border-2 py-1 text-[11px] ${tab === t.to ? "border-line bg-sun" : "border-transparent"}`}
              >
                <t.icon size={19} strokeWidth={2.3} aria-hidden="true" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

export function Back({
  title,
  right,
}: {
  title?: string;
  right?: React.ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="flex items-center gap-3">
      <button
        type="button"
        aria-label="뒤로"
        className="card grid size-11 place-items-center"
        onClick={() =>
          window.history.state?.idx > 0 ? navigate(-1) : navigate("/home")
        }
      >
        <ChevronLeft size={22} />
      </button>
      <span className="jua flex-1 text-lg">{title}</span>
      {right}
    </header>
  );
}

export const Dots = () => (
  <span className="flex gap-1.5" aria-hidden="true">
    {["bg-white", "bg-sun", "bg-[#ffb0c9]"].map((c) => (
      <i key={c} className={`size-4 rounded-[5px] border-2 border-line ${c}`} />
    ))}
  </span>
);

export function Win({
  title,
  tone = "yellow",
  children,
  className = "",
}: {
  title: React.ReactNode;
  tone?: "yellow" | "blue";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`win ${className}`}>
      <div className={`win-bar bar-${tone}`}>
        <span className="jua flex items-center gap-2 text-sm">{title}</span>
        <Dots />
      </div>
      {children}
    </section>
  );
}

export const H2 = ({
  children,
  aside,
}: {
  children: React.ReactNode;
  aside?: React.ReactNode;
}) => (
  <div className="mt-2 flex items-end justify-between gap-2">
    <h2 className="jua text-[19px]">{children}</h2>
    {aside && <span className="text-xs opacity-80">{aside}</span>}
  </div>
);

export function Save({
  type,
  id,
  name,
}: {
  type: keyof Saved;
  id: string;
  name: string;
}) {
  const on = !!useStore().data?.saved[type].includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${name} 저장`}
      onClick={() => toggleSaved(type, id)}
      className={`card relative z-10 grid size-11 shrink-0 place-items-center ${on ? "!bg-pink" : ""}`}
    >
      <Heart size={20} fill={on ? "#ff7fab" : "none"} />
    </button>
  );
}

export function Row({
  to,
  icon,
  title,
  sub,
}: {
  to: string;
  icon?: Career["icon"];
  title: string;
  sub: string;
}) {
  return (
    <Link to={to} className="card flex items-center gap-3 p-3">
      {icon && <IconArt name={icon} size={36} />}
      <span className="min-w-0 flex-1">
        <strong className="jua block text-[15px] font-normal">{title}</strong>
        <span className="block text-xs opacity-85">{sub}</span>
      </span>
      <ChevronRight size={18} />
    </Link>
  );
}

export const md = (date: string) => {
  const d = new Date(`${date}T00:00:00`);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${"일월화수목금토"[d.getDay()]})`;
};
export const status = (p: Program, today: string) =>
  today < p.applyFrom ? "soon" : today > p.applyTo ? "closed" : "open";

export const Loading = ({ error, retry }: { error: string; retry: () => void }) =>
  error ? (
    <div role="alert" className="card flex flex-col items-center gap-3 p-4 text-sm">
      <p>{error}</p>
      <button type="button" className="chip" onClick={retry}>다시 시도</button>
    </div>
  ) : (
    <p role="status" className="card p-4 text-sm">불러오는 중…</p>
  );

export function ProgramCard({
  program: p,
  reason,
}: {
  program: Program;
  reason?: string;
}) {
  const today = useStore().data!.today;
  return (
    <article className="card relative p-3">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-sky">
          <IconArt name={p.icon} size={34} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] opacity-80">{p.category}</p>
          <h3 className="jua text-[15px]">
            <Link
              to={`/programs/${p.id}`}
              className="after:absolute after:inset-0"
            >
              {p.name}
            </Link>
          </h3>
          <p className="text-xs opacity-80">{p.org}</p>
        </div>
        <Save type="programs" id={p.id} name={p.name} />
      </div>
      {reason && (
        <p className="mt-3 rounded-lg bg-[#fff5bd] px-3 py-2 text-[13px] leading-6">
          {reason}
        </p>
      )}
      <p className="mt-3 flex flex-wrap gap-1.5">
        <span className="tag">{p.target}</span>
        <span className="tag">{p.cost}</span>
        <span className="tag tag-pink">
          {status(p, today) === "closed"
            ? "신청 마감"
            : status(p, today) === "soon"
              ? `${md(p.applyFrom)} 시작`
              : `${md(p.applyTo)} 마감`}
        </span>
      </p>
    </article>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mx-auto mt-auto max-h-[80dvh] w-full max-w-[430px] rounded-t-2xl border-[2.5px] border-b-0 border-line bg-cream p-0 text-navy backdrop:bg-[#24408e]/45"
    >
      <div className="win-bar bar-blue sticky top-0">
        <h2 className="jua">{title}</h2>
        <button
          type="button"
          className="jua min-h-11 px-2 text-sm"
          onClick={onClose}
        >
          닫기
        </button>
      </div>
      <div className="flex flex-col gap-2 p-4 pb-6">{children}</div>
    </dialog>
  );
}

export function Notice({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="card mt-6 flex flex-col items-center gap-3 !bg-cream px-5 py-8 text-center">
      <img src="/art/cloud.webp" alt="" className="h-24" />
      <h1 className="title text-4xl">{title}</h1>
      {children}
    </div>
  );
}

/** 주소(?q=)는 한 박자 늦게 바뀐다. 그 값을 바로 입력칸에 쓰면 한글 조합이 끊겨서, 치는 동안에는 입력칸이 자기 값을 갖는다. */
export function SearchBox({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value);
  useEffect(() => {
    if (document.activeElement !== ref.current) setText(value);
  }, [value]);
  return (
    <label className="card flex min-h-12 items-center gap-2 px-3">
      <Search size={18} aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value);
        }}
        aria-label={label}
        placeholder={placeholder}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
      />
    </label>
  );
}
