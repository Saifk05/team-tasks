import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";

export type Task = {
  id?: string;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "blocked" | "done";
  priority: "low" | "medium" | "high";
  assigneeName?: string | null;
  timeslot?: "9-12" | "12-3" | "3-6" | "6-9";
  etaMinutes?: number | null;
  createdBy: string;
  createdAt?: any;
  updatedAt?: any;
};

export function useTasks(filters: {
  search?: string;
  status?: string[];
  timeslot?: string[];
  assignee?: string;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const base = collection(db, "tasks");
    const q = query(base, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Task) })));
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = (filters.search || "").toLowerCase();
    return tasks.filter((t) => {
      const okSearch =
        !q ||
        [t.title, t.description, t.assigneeName]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      const okStatus = !filters.status?.length || filters.status.includes(t.status);
      const okSlot =
        !filters.timeslot?.length || (t.timeslot && filters.timeslot.includes(t.timeslot));
      const okAssignee = !filters.assignee || t.assigneeName === filters.assignee;
      return okSearch && okStatus && okSlot && okAssignee;
    });
  }, [tasks, filters]);

  return {
    tasks: filtered,
    create: async (task: Omit<Task, "id" | "createdAt" | "updatedAt">) =>
      addDoc(collection(db, "tasks"), {
        ...task,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    update: async (id: string, patch: Partial<Task>) =>
      updateDoc(doc(db, "tasks", id), { ...patch, updatedAt: serverTimestamp() }),
    remove: async (id: string) => deleteDoc(doc(db, "tasks", id)),
  };
}
