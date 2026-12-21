-- Makes `id like 'gt\_%'` (store-prefix lookups in lx-catalog retire, and lx_catalog_health) use an index
-- instead of scanning all ~1 lakh rows (~4.5 s, close to the 8 s API timeout). Safe to run any time;
-- CONCURRENTLY does not lock the table. Run once in the SQL editor (not inside a transaction).
create index concurrently if not exists lx_catalog_id_prefix on public.lx_catalog (id text_pattern_ops);
