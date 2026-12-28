"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Skill } from "@prisma/client";
import { toast } from "sonner";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, SaveBar } from "@/components/admin/FormField";
import { addSkills, deleteSkill, reorderSkills, toggleSkillVisible, updateSkill } from "@/lib/actions/portfolio";

export function Skills({ skills }: { skills: Skill[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<Skill | "new" | null>(null);
  const [saving, setSaving] = useState(false);
  const close = () => setOpen(null);
  const groups = [...new Set(skills.map(s => s.group).filter(Boolean))];

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const [names, group] = [String(fd.get("names")), String(fd.get("group"))];
    setSaving(true);
    try {
      if (open && open !== "new") { await updateSkill(open.id, names, group); toast.success("Saved"); }
      else {
        const { added } = await addSkills(names.split(",").map(n => n.trim()).filter(Boolean), group);
        toast.success(added ? `Added ${added}` : "Those are already in the list");
      }
      close(); router.refresh();
    } catch { toast.error("Failed to save. Keep each skill under 60 characters."); }
    finally { setSaving(false); }
  };

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <h2>Skills</h2>
        <button type="button" className="admin-btn-primary" onClick={() => setOpen("new")}>+ Add Skills</button>
      </div>
      <AdminTable data={skills}
        columns={[
          { key: "name", header: "Skill", render: s => <span style={{ fontWeight: 600 }}>{s.name}</span> },
          { key: "group", header: "Group", wide: true, render: s => s.group || "General" },
        ]}
        searchKeys={skills.length > 5 ? ["name", "group"] : undefined}
        onEdit={setOpen}
        onDelete={async id => { await deleteSkill(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleSkillVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderSkills(ids); router.refresh(); }} />
      <AdminDialog title={open === "new" ? "Add Skills" : "Edit Skill"} open={!!open} onClose={close}>
        {open && (
          <form onSubmit={submit}>
            <FieldWrap label={open === "new" ? "Skills, separated by commas" : "Skill"}>
              <Input name="names" aria-label="Skills" required defaultValue={open === "new" ? "" : open.name} />
            </FieldWrap>
            <FieldWrap label="Group (optional)"><Input name="group" aria-label="Group" list="skill-groups" maxLength={60} defaultValue={open === "new" ? "" : open.group} placeholder="Design, Code…" /></FieldWrap>
            <datalist id="skill-groups">{groups.map(g => <option key={g} value={g} />)}</datalist>
            <SaveBar loading={saving} />
          </form>
        )}
      </AdminDialog>
    </section>
  );
}
