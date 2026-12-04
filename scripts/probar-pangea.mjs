// Prueba de conexión con Pangea (solo lectura).
// Uso: node --env-file=.env.local scripts/probar-pangea.mjs [CUBO] [DESDE] [HASTA]
// Ejemplo: node --env-file=.env.local scripts/probar-pangea.mjs API.Ventas 2026-12-01 2026-12-01
// Muestra cuántas filas llegaron y qué columnas trae, sin imprimir el token.

const BASE = "https://vinotecaflorio.pangea.ar/adlw/reporte_export_v1";

const [cubo = "API.Ventas", desde = "2026-12-01", hasta = desde] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
// Si hay varios tokens (PANGEA_TOKEN, PANGEA_TOKEN_1, PANGEA_TOKEN_2...), elegí cuál con
// la variable USAR_TOKEN (ej. USAR_TOKEN=PANGEA_TOKEN_2). Con --todos prueba cada uno y
// solo dice cuál responde bien.
const nombres = Object.keys(process.env)
  .filter((k) => /^PANGEA_TOKEN(_\d+)?$/.test(k) && process.env[k]?.trim())
  .sort();

if (nombres.length === 0) {
  console.error("No hay ningún PANGEA_TOKEN cargado en .env.local");
  process.exit(1);
}

if (process.argv.includes("--todos")) {
  for (const n of nombres) {
    const u = new URL(BASE);
    u.searchParams.set("cmd", "export_jsont");
    u.searchParams.set("cubo_id", cubo);
    u.searchParams.set("p_d", desde);
    u.searchParams.set("p_h", hasta);
    try {
      const r = await fetch(u, { headers: { Authorization: `Bearer api1:${process.env[n].trim()}` } });
      const t = await r.text();
      let ok = r.ok;
      try { JSON.parse(t); } catch { ok = false; }
      console.log(`${n}: ${r.status} ${ok ? "FUNCIONA" : "no funciona"}`);
    } catch (e) {
      console.log(`${n}: error de red (${e.message})`);
    }
  }
  process.exit(0);
}

const elegido = process.env.USAR_TOKEN || nombres[0];
const token = process.env[elegido]?.trim();
if (!token) {
  console.error(`No encuentro ${elegido} en .env.local`);
  process.exit(1);
}
console.log(`Usando ${elegido}`);

const url = new URL(BASE);
url.searchParams.set("cmd", "export_jsont");
url.searchParams.set("cubo_id", cubo);
url.searchParams.set("p_d", desde);
url.searchParams.set("p_h", hasta);

console.log(`Pidiendo ${cubo} del ${desde} al ${hasta}...`);

const res = await fetch(url, {
  headers: { Authorization: `Bearer api1:${token}`, "Accept-Encoding": "gzip, deflate, br" },
});

console.log(`Respuesta: ${res.status} ${res.statusText}`);
console.log(`Tipo: ${res.headers.get("content-type")}`);

const texto = await res.text();
if (!res.ok) {
  console.log("Cuerpo (primeros 300 caracteres):", texto.slice(0, 300));
  process.exit(1);
}

let datos;
try {
  datos = JSON.parse(texto);
} catch {
  console.log("No es JSON. Primeros 300 caracteres:", texto.slice(0, 300));
  process.exit(1);
}

// Describe la forma de la respuesta sin volcar todos los datos.
function describir(valor, prefijo = "", nivel = 0) {
  if (nivel > 3) return;
  if (Array.isArray(valor)) {
    console.log(`${prefijo || "(raíz)"}: lista con ${valor.length} elementos`);
    if (valor.length > 0) describir(valor[0], `${prefijo}[0]`, nivel + 1);
  } else if (valor && typeof valor === "object") {
    const claves = Object.keys(valor);
    console.log(`${prefijo || "(raíz)"}: objeto con claves -> ${claves.join(", ")}`);
    for (const k of claves) {
      const v = valor[k];
      if (v && typeof v === "object") describir(v, prefijo ? `${prefijo}.${k}` : k, nivel + 1);
      else console.log(`   ${k}: ${typeof v}`);
    }
  } else {
    console.log(`${prefijo}: ${typeof valor}`);
  }
}

describir(datos);
