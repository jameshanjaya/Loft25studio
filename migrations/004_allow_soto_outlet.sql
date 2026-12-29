alter table so_submissions drop constraint if exists so_outlet_check;
alter table so_submissions add constraint so_outlet_check check (outlet in ('LOFT25', 'SOTO'));
