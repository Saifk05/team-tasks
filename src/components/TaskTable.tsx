import type { Task } from "../hooks/useTasks";

type Props = {
  tasks: Task[];
  onInlineUpdate: (id: string, patch: Partial<Task>) => void | Promise<void>;
  onDelete?: (id: string) => void;           // optional
  onEditClick?: (t: Task) => void;           // optional
};

export default function TaskTable({ tasks, onInlineUpdate, onDelete, onEditClick }: Props) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <th style={th}>Title</th>
          <th style={th}>Status</th>
          <th style={th}>Priority</th>
          <th style={th}>Assignee</th>
          <th style={th}>Timeslot</th>
          <th style={th}>ETA</th>
          <th style={th}></th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((t) => (
          <tr key={t.id}>
            <td style={td}>
              <button
                onClick={() => onEditClick?.(t)}
                style={{
                  padding: 0,
                  background: "none",
                  border: "none",
                  color: "#7db4ff",
                  cursor: onEditClick ? "pointer" : "default",
                  textDecoration: onEditClick ? "underline" : "none",
                }}
                disabled={!onEditClick}
                title={onEditClick ? "Edit task" : "View only"}
              >
                {t.title}
              </button>
            </td>

            <td style={td}>
              <select
                value={t.status}
                onChange={(e) => onInlineUpdate(t.id!, { status: e.target.value as Task["status"] })}
              >
                <option value="todo">todo</option>
                <option value="in_progress">in_progress</option>
                <option value="blocked">blocked</option>
                <option value="done">done</option>
              </select>
            </td>

            <td style={td}>
              <select
                value={t.priority}
                onChange={(e) => onInlineUpdate(t.id!, { priority: e.target.value as Task["priority"] })}
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </td>

            <td style={td}>{t.assigneeName ?? "-"}</td>
            <td style={td}>{t.timeslot ?? "-"}</td>
            <td style={td}>{t.etaMinutes ?? "-"}</td>

            <td style={td}>
              <button
                onClick={() => onDelete?.(t.id!)}
                style={{ color: onDelete ? "#ff8b8b" : "#777", cursor: onDelete ? "pointer" : "not-allowed" }}
                disabled={!onDelete}
                title={onDelete ? "Delete" : "No permission"}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}

        {!tasks.length && (
          <tr>
            <td style={td} colSpan={7}>
              No tasks found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

const th: React.CSSProperties = { textAlign: "left", borderBottom: "1px solid #333", padding: "8px 6px" };
const td: React.CSSProperties = { borderBottom: "1px solid #222", padding: "6px" };
