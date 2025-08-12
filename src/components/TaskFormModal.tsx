import { useState, useEffect } from "react";
import type { Task } from "../hooks/useTasks";

type Props = {
  open: boolean;
  initial?: Partial<Task>;
  onClose: () => void;
  onSave: (data: Omit<Task, "id" | "createdAt" | "updatedAt">) => Promise<any>;
};

export default function TaskFormModal({ open, initial, onClose, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [status, setStatus] = useState<Task["status"]>("todo");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [assigneeName, setAssigneeName] = useState<string>("");
  const [timeslot, setTimeslot] = useState<Task["timeslot"]>("9-12");

  useEffect(() => {
    if (initial) {
      setTitle(initial.title ?? "");
      setDesc(initial.description ?? "");
      setStatus((initial.status as any) ?? "todo");
      setPriority((initial.priority as any) ?? "medium");
      setAssigneeName(initial.assigneeName ?? "");
      setTimeslot((initial.timeslot as any) ?? "9-12");
    }
  }, [initial]);

  if (!open) return null;

  const submit = async (e: any) => {
    e.preventDefault();
    await onSave({
      title,
      description: desc,
      status,
      priority,
      assigneeName: assigneeName || null,
      timeslot,
      etaMinutes: null,
      createdBy: "ui",
    });
    onClose();
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)" }}>
      <form
        onSubmit={submit}
        style={{
          margin: "10% auto",
          padding: 16,
          background: "#111",
          border: "1px solid #333",
          width: 380,
          display: "grid",
          gap: 8,
        }}
      >
        <h3>{initial?.id ? "Edit task" : "New task"}</h3>
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
        <label>
          Status:
          <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="todo">todo</option>
            <option value="in_progress">in_progress</option>
            <option value="blocked">blocked</option>
            <option value="done">done</option>
          </select>
        </label>
        <label>
          Priority:
          <select value={priority} onChange={(e) => setPriority(e.target.value as any)}>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </label>
        <input
          placeholder="Assignee (optional)"
          value={assigneeName}
          onChange={(e) => setAssigneeName(e.target.value)}
        />
        <label>
          Timeslot:
          <select value={timeslot} onChange={(e) => setTimeslot(e.target.value as any)}>
            <option>9-12</option>
            <option>12-3</option>
            <option>3-6</option>
            <option>6-9</option>
          </select>
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">{initial?.id ? "Save" : "Create"}</button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
