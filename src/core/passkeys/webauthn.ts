import { field } from "../api/pending.ts";

export async function createPasskey(options: unknown): Promise<Record<string, unknown>> {
  const json: PublicKeyCredentialCreationOptionsJSON = publicKey(options);
  const discoverable = { ...json.authenticatorSelection, residentKey: "required" as const, requireResidentKey: true };
  const credential = await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON({ ...json, authenticatorSelection: discoverable }),
  });
  return { ...credentialOf(credential).toJSON() };
}

export async function getPasskey(options: unknown): Promise<Record<string, unknown>> {
  const json: PublicKeyCredentialRequestOptionsJSON = publicKey(options);
  const credential = await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(json),
  });
  return { ...credentialOf(credential).toJSON() };
}

export const passkeysSupported = (): boolean =>
  typeof PublicKeyCredential !== "undefined" && "parseRequestOptionsFromJSON" in PublicKeyCredential;

function publicKey<T>(options: unknown): T {
  const value = field(options, "publicKey");
  if (typeof value !== "object" || value === null) {
    throw new Error("Unexpected passkey options");
  }
  return value as T;
}

function credentialOf(credential: Credential | null): PublicKeyCredential {
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("No passkey selected");
  }
  return credential;
}
