import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "./lib/firebase";
import { useTasks } from "./hooks/useTasks";
import type { Task } from "./hooks/useTasks";
import TaskTable from "./components/TaskTable";
import TaskFormModal from "./components/TaskFormModal";
import ExportCsvButton from "./components/ExportCsvButton";

export default function App() {
  const [user, setUser] = useState<any>(null);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (!user) return <Login />;
  return <Dashboard email={user.email} />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const login = async (e: any) => {
    e.preventDefault();
    await signInWithEmailAndPassword(auth, email, pass);
  };
  return (
    <form onSubmit={login} style={{ padding: 20, display: "grid", gap: 8, maxWidth: 320 }}>
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input placeholder="Password" type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
      <button type="submit">Sign in</button>
    </form>
  );
}

function Dashboard({ email }: { email: string }) {
  const [filters, setFilters] = useState({
    search: "",
    status: [] as string[],
    timeslot: [] as string[],
    assignee: "",
  });
  const { tasks, create, update, remove } = useTasks(filters);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Task | undefined>(undefined);

  const onSave = async (data: any) => {
    if (edit?.id) await update(edit.id, data);
    else await create(data);
  };

  const seed = async () => {
    if (tasks.length) return;
    const sample = [
      {
        title: "Kickoff meeting",
        description: "Align on goals",
        status: "todo",
        priority: "high",
        assigneeName: null,
        timeslot: "9-12",
        etaMinutes: null,
        createdBy: "seed",
      },
      {
        title: "Build auth flow",
        description: "Email/pass",
        status: "in_progress",
        priority: "medium",
        assigneeName: "Alex",
        timeslot: "12-3",
        etaMinutes: 45,
        createdBy: "seed",
      },
      {
        title: "Table polish",
        description: "Sort & filter",
        status: "blocked",
        priority: "high",
        assigneeName: "Sam",
        timeslot: "3-6",
        etaMinutes: null,
        createdBy: "seed",
      },
      {
        title: "CSV export",
        description: "Include ETA",
        status: "done",
        priority: "low",
        assigneeName: null,
        timeslot: "6-9",
        etaMinutes: 10,
        createdBy: "seed",
      },
    ] as Task[];
    await Promise.all(sample.map((s) => create(s)));
  };

  const statuses = ["todo", "in_progress", "blocked", "done"];
  const slots = ["9-12", "12-3", "3-6", "6-9"];

  const uniqueAssignees = useMemo(() => {
    return Array.from(new Set(tasks.map((t) => t.assigneeName).filter(Boolean))) as string[];
  }, [tasks]);

  return (
    <div style={{ padding: 20, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Team Tasks & ETA</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={() => {
              setEdit(undefined);
              setOpen(true);
            }}
          >
            + New task
          </button>
          <ExportCsvButton tasks={tasks} />
          <button onClick={() => signOut(auth)}>Sign out ({email})</button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          placeholder="Search…"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          multiple
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: Array.from(e.target.selectedOptions).map((o) => o.value) })}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          multiple
          value={filters.timeslot}
          onChange={(e) =>
            setFilters({ ...filters, timeslot: Array.from(e.target.selectedOptions).map((o) => o.value) })
          }
        >
          {slots.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={filters.assignee} onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}>
          <option value="">All assignees</option>
          {uniqueAssignees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <button onClick={seed}>Seed demo data</button>
      </div>

      <TaskTable
        tasks={tasks}
        onInlineUpdate={(id, patch) => update(id, patch)}
        onDelete={(id) => remove(id)}
        onEditClick={(t) => {
          setEdit(t);
          setOpen(true);
        }}
      />

      <TaskFormModal open={open} initial={edit} onClose={() => setOpen(false)} onSave={onSave} />
    </div>
  );
}
