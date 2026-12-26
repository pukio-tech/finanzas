// Acepta "1800", "1,800.50" o "1800,50" (coma decimal).
// Va aparte de validacion.ts para usarlo en el navegador sin cargar zod.
export function parseMonto(raw: unknown): number {
  let s = String(raw ?? "").replace(/\s|S\/|s\//g, "");
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  return s === "" ? NaN : Number(s);
}
