-- Esquema de la base del tablero de ganancias.
-- Los datos se copian desde Pangea (solo lectura) a partir del 2026-01-01.
-- No se guardan vendedores ni usuarios. Las notas de gastos y compras sí (isa lo pidió el 2026-12-11 para ver el detalle).
-- Se puede correr varias veces sin romper nada (IF NOT EXISTS).

create table if not exists ventas (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  hora         timestamp,
  comprobante  text          not null,
  punto_venta  text          not null,           -- '0005' factura B, '0205' facturación
  tipo_afip    integer,                          -- 6 = Factura B, 8 = Nota de crédito B
  importe      numeric(14,2) not null            -- notas de crédito vienen en negativo
);
create index if not exists ventas_fecha_idx on ventas (fecha);

create table if not exists compras (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  hora         timestamp,
  comprobante  text          not null,
  concepto     text          not null,
  importe      numeric(14,2) not null
);
create index if not exists compras_fecha_idx on compras (fecha);

create table if not exists gastos (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  hora         timestamp,
  comprobante  text          not null,
  concepto     text          not null,
  importe      numeric(14,2) not null
);
create index if not exists gastos_fecha_idx on gastos (fecha);

-- A qué grupo del estado de resultados va cada concepto.
-- Movimientos de caja de Pangea: un total por día y medio de pago (Pesos, MEPA, Dólares...).
-- No están ligados a cada factura; sirven para ver la proporción de cada medio de cobro.
create table if not exists caja_movimientos (
  id      bigint generated always as identity primary key,
  fecha   date not null,
  medio   text not null,
  importe numeric(14,2) not null
);
create index if not exists caja_movimientos_fecha_idx on caja_movimientos (fecha);

create table if not exists grupos_gastos (
  concepto text primary key,
  grupo    text not null check (grupo in
             ('Mercadería', 'Personal', 'Estructura', 'Comisiones', 'Impuestos', 'No cuenta'))
);

-- Registro de cada sincronización con Pangea.
create table if not exists sincronizaciones (
  id      bigint generated always as identity primary key,
  inicio  timestamptz not null default now(),
  fin     timestamptz,
  desde   date not null,
  hasta   date not null,
  ok      boolean,
  filas   jsonb,          -- ej. {"ventas": 300, "compras": 5, "gastos": 20}
  error   text
);

-- Seguridad: con RLS activo y sin políticas, nadie puede leer ni escribir
-- desde la API pública de Supabase. Nuestro servidor se conecta directo y no se ve afectado.
alter table ventas           enable row level security;
alter table compras          enable row level security;
alter table gastos           enable row level security;
alter table grupos_gastos    enable row level security;
alter table caja_movimientos enable row level security;
alter table sincronizaciones enable row level security;

-- Detalle de cada gasto o compra (campo "Notas" de Pangea).
alter table compras add column if not exists notas text;
alter table gastos add column if not exists notas text;

-- Comisiones de vendedores (cubo API.Comision). No se guarda el nombre del vendedor.
create table if not exists comisiones_vendedores (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  comprobante  text          not null,
  base         numeric(14,2) not null,
  porcentaje   numeric(6,2)  not null,
  comision     numeric(14,2) not null
);
create index if not exists comisiones_vendedores_fecha on comisiones_vendedores (fecha);
alter table comisiones_vendedores enable row level security;

-- Ajustes de stock (cubo API.Ajustes): salidas en negativo (degustaciones, roturas), entradas en positivo.
create table if not exists ajustes_stock (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  comprobante  text          not null,
  sku          text          not null,
  producto     text          not null,
  cantidad     numeric(12,2) not null
);
create index if not exists ajustes_stock_fecha on ajustes_stock (fecha);
alter table ajustes_stock enable row level security;

-- Renglones de cada factura de compra (cubo API.ComprasItem): de acá sale el costo de cada vino.
create table if not exists compras_items (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  comprobante  text          not null,
  proveedor    text          not null,
  codigo       text          not null,
  descripcion  text          not null,
  cantidad     numeric(12,2) not null,
  precio       numeric(14,2) not null
);
create index if not exists compras_items_codigo_fecha on compras_items (codigo, fecha);
alter table compras_items enable row level security;

-- Renglones de cada venta (cubo API.VentasItem): qué productos se vendieron en cada comprobante.
-- El precio es el de lista; el descuento de la venta se prorratea al calcular (ver ventasPorProducto).
create table if not exists ventas_items (
  id           bigint generated always as identity primary key,
  fecha        date          not null,
  comprobante  text          not null,
  codigo       text          not null,
  descripcion  text          not null,
  cantidad     numeric(12,2) not null,
  precio       numeric(14,2) not null
);
create index if not exists ventas_items_fecha on ventas_items (fecha);
create index if not exists ventas_items_comprobante on ventas_items (comprobante);
alter table ventas_items enable row level security;
