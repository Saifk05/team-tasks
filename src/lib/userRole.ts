// src/lib/userRole.ts
import { db } from "./firebase";
import { doc, getDoc } from "firebase/firestore";

export async function fetchUserRole(uid: string): Promise<"admin" | "member"> {
  const snap = await getDoc(doc(db, "users", uid));
  const role = snap.exists() ? (snap.data() as any).role : undefined;
  return role === "admin" ? "admin" : "member";
}
