import type { Task } from "../hooks/useTasks";
import { toCsv } from "../lib/csv";

export default function ExportCsvButton({ tasks }: { tasks: Task[] }) {
  const onExport = () => {
    const rows = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      assigneeName: t.assigneeName ?? "",
      timeslot: t.timeslot ?? "",
      etaMinutes: t.etaMinutes ?? "",
    }));
    const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tasks.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return <button onClick={onExport}>Export CSV</button>;
}
