export function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export const values = (form: FormData, name: string) => form.getAll(name).filter((value) => typeof value === "string");
