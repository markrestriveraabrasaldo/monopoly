import { useEffect, useRef, useState } from "react";
import type { ServerError, ServerMessage } from "@mte/engine";
import { RoomConnection, type ConnectionStatus, type Hello, type RoomSnapshot, type SocketFactory } from "./net";

export interface RoomHandle {
  conn: RoomConnection | null;
  snap: RoomSnapshot | null;
  status: ConnectionStatus;
  role: "joiner" | "board" | "seat" | null;
  seat: string | null;
  fatal: ServerError | null;
  lastError: ServerError | null;
  messages: ServerMessage[];
}

/** Opens (and owns) one room connection for the lifetime of the component. */
export function useRoom(roomId: string, hello: Hello | null, factory?: SocketFactory): RoomHandle {
  const [snap, setSnap] = useState<RoomSnapshot | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [role, setRole] = useState<RoomHandle["role"]>(null);
  const [seat, setSeat] = useState<string | null>(null);
  const [fatal, setFatal] = useState<ServerError | null>(null);
  const [lastError, setLastError] = useState<ServerError | null>(null);
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [conn, setConn] = useState<RoomConnection | null>(null);
  const helloRef = useRef(hello);

  useEffect(() => {
    if (!helloRef.current) return;
    const c = new RoomConnection(roomId, helloRef.current, factory);
    const off = c.subscribe({
      state: setSnap,
      status: setStatus,
      fatal: setFatal,
      message: (m) => {
        if (m.t === "welcome") {
          setRole(m.role);
          setSeat(m.seat ?? null);
        }
        if (m.t === "error" && !m.fatal) setLastError(m.reason);
        if (m.t === "seated" || m.t === "transferCode") setMessages((xs) => [...xs, m]);
      },
    });
    setConn(c);
    return () => {
      off();
      c.close();
    };
  }, [roomId, factory]);

  return { conn, snap, status, role, seat, fatal, lastError, messages };
}
