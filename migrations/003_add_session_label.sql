alter table so_submissions add column if not exists session_label text;

update so_submissions
set session_label = case session
  when 'opening' then 'Opening (Pagi)'
  when 'midday' then 'Cek Tengah Hari'
  else 'Closing (Malam)'
end
where session_label is null or session_label = '';
