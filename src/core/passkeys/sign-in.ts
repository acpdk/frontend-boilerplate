import { api } from "../api/client.ts";
import { ceremony, type SessionStarted, sessionStarted } from "../api/pending.ts";
import { getPasskey } from "./webauthn.ts";

export async function signInWithPasskey(): Promise<SessionStarted> {
  const start = ceremony((await api.POST("/api/v1/auth/passkeys/login/start")).data);
  const credential = await getPasskey(start.options);
  const finish = await api.POST("/api/v1/auth/passkeys/login/finish", {
    body: { ceremony_id: start.id, credential },
  });
  return sessionStarted(finish.data);
}
