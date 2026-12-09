-- A qué grupo del estado de resultados va cada concepto de Pangea.
-- Acordado con isa el 2026-12-09. Se puede volver a correr: actualiza los grupos.
insert into grupos_gastos (concepto, grupo) values
  ('MATERIA PRIMA',                              'Mercadería'),
  ('COMPRAS KIOSCO',                             'Mercadería'),
  ('INSUMOS PRODUCCION',                         'Mercadería'),

  ('SUELDOS',                                    'Personal'),
  ('CARGAS SOCIALES',                            'Personal'),
  ('VIANDAS Y REFRIGERIOS',                      'Personal'),
  ('INDUMENTARIA',                               'Personal'),
  ('GASTOS MEDICOS Y SEGUROS',                   'Personal'),

  ('ALQUILER',                                   'Estructura'),
  ('SERVICIOS',                                  'Estructura'),
  ('LIMPIEZA',                                   'Estructura'),
  ('LIBRERIA',                                   'Estructura'),
  ('REPARACIONES',                               'Estructura'),
  ('GASTOS FERRETERIA',                          'Estructura'),
  ('GASOIL/NAFTA',                               'Estructura'),
  ('FLETES',                                     'Estructura'),
  ('GASTOS MERCADO LIBRE',                       'Estructura'),
  ('GASTOS VARIOS',                              'Estructura'),

  ('COMISIONES',                                 'Comisiones'),
  ('Comisiones bancarias',                       'Comisiones'),
  ('Comisiones Tarjeta de Crédito',              'Comisiones'),

  ('IVA',                                        'Impuestos'),
  ('Imp. Ley 25.413 Creditos/Debitos',           'Impuestos'),
  ('Impuestos Provinciales',                     'Impuestos'),
  ('INGRESOS BRUTOS - IIBB- Retenciones',        'Impuestos'),
  ('Percepcion Ingresos Brutos Banco Credicoop', 'Impuestos'),

  ('REFUERZO',                                   'No cuenta')
on conflict (concepto) do update set grupo = excluded.grupo;
