import { ArrowDownIcon, ArrowUpIcon, ImageIcon, PlusIcon, SpinnerGapIcon, TrashIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, safeUrl, type GameLink, type Platform } from "@/lib/catalog";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { api } from "./api";
import { useAdmin } from "./admin-context";

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  type = "text",
  className,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  placeholder?: string;
  type?: string;
  className?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="text-jam"> *</span>}
      </label>
      <input id={id} type={type} className="field" value={value} placeholder={placeholder} required={required} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, value, onChange, rows = 4, hint, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: ReactNode; placeholder?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <textarea id={id} rows={rows} className="field resize-y leading-relaxed" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
    </div>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options, className }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-royal-50 p-3">
      <span className="relative mt-0.5 inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-royal-200 transition peer-checked:bg-leaf peer-focus-visible:ring-4 peer-focus-visible:ring-sun" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        {hint && <span className="block text-xs text-ink/55">{hint}</span>}
      </span>
    </label>
  );
}

/** Comma separated list ↔ string[] */
export function ListInput({ label, value, onChange, hint, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; placeholder?: string }) {
  const [text, setText] = useState(value.join(", "));
  const joined = value.join(", ");
  useEffect(() => setText(joined), [joined]);
  return (
    <TextField
      label={label}
      value={text}
      placeholder={placeholder}
      hint={hint ?? "Separate with commas"}
      onChange={(t) => {
        setText(t);
        onChange(t.split(",").map((s) => s.trim()).filter(Boolean));
      }}
    />
  );
}

export function UploadButton({ onUploaded, className, children }: { onUploaded: (url: string) => void; className?: string; children?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useAdmin();
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > 8 * 1024 * 1024) return toast("Images must be under 8 MB.", "error");
          setBusy(true);
          try {
            const { url } = await api.upload(file);
            onUploaded(url);
            toast("Image uploaded", "ok");
          } catch (err) {
            toast((err as Error).message, "error");
          } finally {
            setBusy(false);
          }
        }}
      />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={cn("btn btn-white btn-sm shrink-0", className)}>
        {busy ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <UploadSimpleIcon weight="bold" aria-hidden />}
        {children ?? "Upload"}
      </button>
    </>
  );
}

export function ImageField({ label, value, onChange, hint, aspect = "aspect-video" }: { label: string; value: string; onChange: (v: string) => void; hint?: string; aspect?: string }) {
  const src = safeUrl(value);
  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-3">
        <div className={cn("grid w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-royal-50 ring-2 ring-royal-100", aspect)}>
          {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={24} className="text-royal-300" aria-hidden />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input className="field" value={value} placeholder="https://… or upload" onChange={(e) => onChange(e.target.value)} />
          <div className="flex gap-2">
            <UploadButton onUploaded={onChange} />
            {value && (
              <button type="button" className="btn btn-white btn-sm" onClick={() => onChange("")}>
                <XIcon weight="bold" aria-hidden /> Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </Field>
  );
}

export function ScreenshotsField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <Field label={`Screenshots (${value.length})`} hint="Shown on the game page. Drag order with the arrows.">
      <div className="space-y-2">
        {value.map((url, i) => (
          <div key={i} className="flex items-center gap-2">
            <img src={safeUrl(url)} alt="" className="h-12 w-20 shrink-0 rounded-lg bg-royal-50 object-cover" />
            <input className="field" value={url} onChange={(e) => onChange(value.map((v, k) => (k === i ? e.target.value : v)))} />
            <IconBtn label="Move up" onClick={() => move(i, -1)}>
              <ArrowUpIcon />
            </IconBtn>
            <IconBtn label="Move down" onClick={() => move(i, 1)}>
              <ArrowDownIcon />
            </IconBtn>
            <IconBtn label="Remove" onClick={() => onChange(value.filter((_, k) => k !== i))} danger>
              <TrashIcon />
            </IconBtn>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className="btn btn-white btn-sm" onClick={() => onChange([...value, ""])}>
            <PlusIcon weight="bold" aria-hidden /> Add URL
          </button>
          <UploadButton onUploaded={(url) => onChange([...value, url])}>Upload screenshot</UploadButton>
        </div>
      </div>
    </Field>
  );
}

const PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
  { value: "android", label: "Google Play" },
  { value: "itch", label: "itch.io" },
  { value: "poki", label: "Poki" },
  { value: "web", label: "Browser / website" },
  { value: "ios", label: "App Store" },
  { value: "steam", label: "Steam" },
  { value: "windows", label: "Windows" },
  { value: "other", label: "Other" },
];

export function LinksField({ value, onChange }: { value: GameLink[]; onChange: (v: GameLink[]) => void }) {
  const set = (i: number, patch: Partial<GameLink>) => onChange(value.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  return (
    <Field label="Where to get it" hint="Each link becomes a store badge on the game page.">
      <div className="space-y-2">
        {value.map((l, i) => (
          <div key={i} className="grid grid-cols-[auto_150px_1fr_auto] items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-royal-50 text-royal-600">
              <BrandIcon name={l.platform} size={18} />
            </span>
            <select className="field" value={l.platform} onChange={(e) => set(i, { platform: e.target.value as Platform })} aria-label="Platform">
              {PLATFORM_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input className="field" value={l.url} placeholder="https://…" onChange={(e) => set(i, { url: e.target.value })} aria-label="Link URL" />
            <IconBtn label="Remove link" onClick={() => onChange(value.filter((_, k) => k !== i))} danger>
              <TrashIcon />
            </IconBtn>
          </div>
        ))}
        <button type="button" className="btn btn-white btn-sm" onClick={() => onChange([...value, { platform: "android", url: "", label: "" }])}>
          <PlusIcon weight="bold" aria-hidden /> Add link
        </button>
      </div>
    </Field>
  );
}

export function IconBtn({ label, onClick, children, danger, active, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; active?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg transition disabled:opacity-40",
        danger ? "bg-jam/10 text-jam hover:bg-jam hover:text-white" : active ? "bg-sun text-sun-ink" : "bg-royal-50 text-royal-600 hover:bg-royal-100",
      )}
    >
      {children}
    </button>
  );
}

export function Drawer({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-royal-950/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cn("flex h-full w-full flex-col bg-mist text-ink shadow-2xl", wide ? "max-w-5xl" : "max-w-2xl")}>
        <header className="flex items-center justify-between gap-4 border-b border-royal-100 bg-white px-6 py-4">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl bg-royal-50 text-royal-600" aria-label="Close">
            <XIcon weight="bold" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
        <footer className="flex justify-end gap-3 border-t border-royal-100 bg-white px-6 py-4">{footer}</footer>
      </div>
    </div>
  );
}
