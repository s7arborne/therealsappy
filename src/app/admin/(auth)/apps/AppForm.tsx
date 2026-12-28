"use client";
import { useState } from "react";
import { toast } from "sonner";
import type { AppItem } from "@prisma/client";
import { FieldWrap, Input, SaveBar, ToggleField } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { lookUpSite, saveApp } from "@/lib/actions/apps";
import { DEVICES } from "@/lib/apps";
import { stillImage, uploadImage } from "@/lib/upload-client";

interface Props { app: AppItem | null; categories: string[]; onSaved: () => void; }

export function AppForm({ app, categories, onSaved }: Props) {
  const [url, setUrl] = useState(app?.url ?? "");
  const [name, setName] = useState(app?.name ?? "");
  const [found, setFound] = useState<{ file: File; src: string } | null>(null); // uploaded on save, so closing leaves nothing behind
  const [busy, setBusy] = useState("");

  const lookUp = async () => {
    setBusy("Reading the site…");
    try {
      const info = await lookUpSite(url);
      if ("error" in info) { toast.error(info.error); return; }
      if (!name.trim()) setName(info.name);
      const file = info.icon ? await stillImage(await (await fetch(info.icon)).blob()).catch(() => null) : null;
      if (file) setFound({ file, src: info.icon });
      else toast("No usable icon on that page. You can upload one.");
    } catch { toast.error("The lookup failed. Fill in the details by hand."); }
    finally { setBusy(""); }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const devices = DEVICES.map(d => d.key).filter(k => fd.get(k) === "on");
    if (!devices.length) { toast.error("Pick at least one device."); return; }
    setBusy("Saving…");
    try {
      const iconUrl = found ? (await uploadImage(found.file)).thumbUrl : String(fd.get("iconUrl") ?? "");
      const { error } = await saveApp(app?.id ?? null, {
        name, url, iconUrl, devices,
        category: String(fd.get("category")), reason: String(fd.get("reason")),
        dailyDriver: fd.get("dailyDriver") === "on", visible: fd.get("visible") === "on",
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to save"); }
    finally { setBusy(""); }
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Link to the app's site or store page">
        <div className="admin-find">
          <Input aria-label="Link" type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" />
          <button type="button" className="admin-btn-primary" onClick={lookUp} disabled={!!busy || !url.trim()}>Autofill</button>
        </div>
      </FieldWrap>
      <FieldWrap label="Name" half><Input aria-label="Name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} /></FieldWrap>
      <FieldWrap label="Icon" half>
        {found ? (
          <div className="admin-find" style={{ alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={found.src} alt="Icon from the site" className="admin-thumb square" />
            <button type="button" className="admin-icon-btn" onClick={() => setFound(null)}>Use another icon</button>
          </div>
        ) : <ImageUpload name="iconUrl" defaultValue={app?.iconUrl} />}
      </FieldWrap>
      <FieldWrap label="Why I use it" half><Input name="reason" aria-label="Why I use it" defaultValue={app?.reason} maxLength={300} placeholder="One line" /></FieldWrap>
      <FieldWrap label="Category" half><Input name="category" aria-label="Category" list="app-categories" defaultValue={app?.category} maxLength={60} /></FieldWrap>
      <datalist id="app-categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
      <FieldWrap label="On">
        <div className="admin-options" style={{ margin: 0 }}>
          {DEVICES.map(d => (
            <label key={d.key}><input type="checkbox" name={d.key} defaultChecked={app ? app.devices.includes(d.key) : d.key === "desktop"} /> {d.label}</label>
          ))}
        </div>
      </FieldWrap>
      <ToggleField name="dailyDriver" label="Daily driver" defaultChecked={app?.dailyDriver} />
      {busy && <p className="admin-note" role="status" style={{ marginBottom: 10 }}>{busy}</p>}
      <SaveBar loading={!!busy}><ToggleField name="visible" label="Published" defaultChecked={app?.visible ?? true} /></SaveBar>
    </form>
  );
}
