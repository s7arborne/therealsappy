"use client";
import { Fragment, useMemo, useState } from "react";
import { Trash2, Pencil, Eye, EyeOff, GripVertical, ArrowUp, ArrowDown, Search, Check, X, Ellipsis } from "lucide-react";
import { toast } from "sonner";
import { useShowMore } from "./ShowMore";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  /** On phones this moves to a small line under the first named column. */
  wide?: boolean;
}

interface AdminTableProps<T extends { id: string; visible?: boolean }> {
  data: T[];
  columns: Column<T>[];
  onEdit?: (row: T) => void;
  /** May return a message to show instead of "Deleted". */
  onDelete?: (id: string) => Promise<void | string>;
  /** May return a message saying why it couldn't be shown. */
  onToggleVisible?: (id: string, visible: boolean) => Promise<void | string>;
  /** Enables drag-to-reorder. Receives the full ordered list of ids. */
  onReorder?: (ids: string[]) => Promise<void>;
  /** Keys whose values are matched against the live search box. */
  searchKeys?: string[];
  /** More text to search, for values that aren't plain columns. */
  searchText?: (row: T) => string;
  /** Adds a checkbox to each row. */
  selected?: string[];
  onSelect?: (ids: string[]) => void;
}

export function AdminTable<T extends { id: string; visible?: boolean }>({
  data, columns, onEdit, onDelete, onToggleVisible, onReorder, searchKeys, searchText, selected = [], onSelect,
}: AdminTableProps<T>) {
  const [rows, setRows] = useState(data);
  const [prevData, setPrevData] = useState(data);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tools, setTools] = useState<string | null>(null); // the row whose buttons are open on a phone
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  // Adjust local rows when the server sends fresh data (React's recommended
  // "store info from prior render" pattern, no effect needed).
  if (data !== prevData) { setPrevData(data); setRows(data); }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchKeys?.length) return rows;
    return rows.filter(r =>
      searchKeys.some(k => String((r as Record<string, unknown>)[k] ?? "").toLowerCase().includes(q))
      || searchText?.(r).toLowerCase().includes(q)
    );
  }, [rows, query, searchKeys, searchText]);

  const [shown, more] = useShowMore(filtered, 40);
  const main = columns.find(c => c.header)?.key;
  const cell = (c: Column<T>, row: T) => (c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? ""));

  const allSelected = filtered.length > 0 && filtered.every(r => selected.includes(r.id));

  const dragEnabled = !!onReorder && !query.trim();

  const move = async (from: number, to: number) => {
    if (from < 0 || to < 0 || to >= rows.length || from === to) return;
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setRows(next);
    try { await onReorder!(next.map(r => r.id)); toast.success("Order updated"); }
    catch { toast.error("Failed to reorder"); setRows(data); }
  };

  const handleDrop = () => {
    const from = rows.findIndex(r => r.id === dragId);
    const to = rows.findIndex(r => r.id === overId);
    setDragId(null); setOverId(null);
    void move(from, to);
  };

  return (
    <div>
      {searchKeys?.length ? (
        <div style={{ marginBottom: 14 }}>
          <span className="admin-search-wrap">
            <Search size={15} />
            <input className="admin-search" placeholder="Search…" aria-label="Search" value={query}
              onChange={e => setQuery(e.target.value)} />
          </span>
        </div>
      ) : null}

      <div hidden={!filtered.length}>
        <table className="admin-table">
          <thead>
            <tr>
              {dragEnabled && <th style={{ width: 28 }}><span className="sr-only">Drag</span></th>}
              {onSelect && (
                <th style={{ width: 28 }}>
                  <input type="checkbox" className="admin-check" aria-label="Select all" checked={allSelected}
                    onChange={() => onSelect(allSelected ? [] : filtered.map(r => r.id))} />
                </th>
              )}
              {columns.map(c => <th key={c.key} className={c.wide ? "admin-wide" : undefined}>{c.header || <span className="sr-only">{c.key}</span>}</th>)}
              <th style={{ textAlign: "right" }}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={row.id}
                className={`admin-row${tools === row.id || confirmId === row.id ? " tools" : ""}${onEdit ? " editable" : ""}${dragId === row.id ? " is-dragging" : ""}${overId === row.id && dragId !== row.id ? " is-drag-over" : ""}`}
                style={{ opacity: row.visible === false ? 0.55 : 1 }}
                onClick={onEdit ? e => { if (!(e.target as HTMLElement).closest("button,a,input,label,.admin-drag-handle") && !window.getSelection()?.toString()) onEdit(row); } : undefined}
                onDragOver={dragEnabled ? e => { e.preventDefault(); setOverId(row.id); } : undefined}
                onDrop={dragEnabled ? handleDrop : undefined}>
                {dragEnabled && (
                  <td style={{ width: 28 }}>
                    <span className="admin-drag-handle" draggable
                      onDragStart={() => setDragId(row.id)}
                      onDragEnd={() => { setDragId(null); setOverId(null); }}
                      aria-hidden title="Drag to reorder">
                      <GripVertical size={16} />
                    </span>
                  </td>
                )}
                {onSelect && (
                  <td style={{ width: 28 }}>
                    <input type="checkbox" className="admin-check" aria-label="Select" checked={selected.includes(row.id)}
                      onChange={() => onSelect(selected.includes(row.id) ? selected.filter(x => x !== row.id) : [...selected, row.id])} />
                  </td>
                )}
                {columns.map(c => (
                  <td key={c.key} className={c.wide ? "admin-wide" : c.key === main ? "admin-cell-main" : undefined}>
                    {cell(c, row)}
                    {c.key === main && (
                      <span className="admin-sub">
                        {columns.filter(w => w.wide && w.header).map(w => <Fragment key={w.key}><span>{cell(w, row)}</span></Fragment>)}
                      </span>
                    )}
                  </td>
                ))}
                <td className="admin-cell-tools">
                  <button type="button" className="admin-icon-btn admin-tools-btn" aria-label="More actions" aria-expanded={tools === row.id}
                    onClick={() => setTools(t => (t === row.id ? null : row.id))}><Ellipsis size={18} /></button>
                  <div className="admin-tools">
                    {confirmId === row.id ? (
                      <>
                        <span style={{ fontSize: 12, color: "var(--muted)", alignSelf: "center", marginRight: 4 }}>Delete?</span>
                        <button className="admin-icon-btn danger" aria-label="Confirm delete"
                          disabled={deleting === row.id}
                          onClick={async () => {
                            setDeleting(row.id);
                            try { toast.success(await onDelete!(row.id) || "Deleted"); }
                            catch { toast.error("Failed to delete"); }
                            finally { setDeleting(null); setConfirmId(null); }
                          }}>
                          <Check size={16} />
                        </button>
                        <button className="admin-icon-btn" aria-label="Cancel" onClick={() => setConfirmId(null)}>
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        {dragEnabled && (
                          <span className="admin-move">
                            <button className="admin-icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={16} /></button>
                            <button className="admin-icon-btn" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={16} /></button>
                          </span>
                        )}
                        {onToggleVisible && (
                          <button className="admin-icon-btn" aria-label={row.visible ? "Hide" : "Show"}
                            onClick={async () => {
                              try {
                                const problem = await onToggleVisible(row.id, !row.visible);
                                if (problem) toast.error(problem); else toast.success(row.visible ? "Hidden" : "Visible");
                              }
                              catch { toast.error("Failed to save"); }
                            }}>
                            {row.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                          </button>
                        )}
                        {onEdit && (
                          <button className="admin-icon-btn" aria-label="Edit" onClick={() => onEdit(row)}>
                            <Pencil size={16} />
                          </button>
                        )}
                        {onDelete && (
                          <button className="admin-icon-btn danger" aria-label="Delete" onClick={() => setConfirmId(row.id)}>
                            <Trash2 size={16} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more}
      {filtered.length === 0 && (
        <div className="admin-empty">{query.trim() ? "No matches." : "No items yet."}</div>
      )}
    </div>
  );
}
