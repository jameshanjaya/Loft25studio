alter table staff_shifts add column if not exists full_name text;
alter table staff_shifts add column if not exists jam_pulang text;

delete from staff_shifts;

insert into staff_shifts
  (name, full_name, shift_label, jam_masuk, jam_pulang, notes, date_label, week_label, sort_order)
values
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Senin', 'Jadwal Mingguan', 1),
  ('Tia', 'Mutiara Ramadhani', 'Closing', '11:30', '21:30', null, 'Selasa', 'Jadwal Mingguan', 2),
  ('Tia', 'Mutiara Ramadhani', 'OFF', 'OFF', null, 'Hari libur', 'Rabu', 'Jadwal Mingguan', 3),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Kamis', 'Jadwal Mingguan', 4),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Jumat', 'Jadwal Mingguan', 5),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Sabtu', 'Jadwal Mingguan', 6),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Minggu', 'Jadwal Mingguan', 7),
  ('Saski', 'Saski Anggita Putri', 'OFF', 'OFF', null, 'Hari libur', 'Senin', 'Jadwal Mingguan', 8),
  ('Saski', 'Saski Anggita Putri', 'Opening', '08:30', '18:30', null, 'Selasa', 'Jadwal Mingguan', 9),
  ('Saski', 'Saski Anggita Putri', 'Opening', '08:30', '18:30', null, 'Rabu', 'Jadwal Mingguan', 10),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Kamis', 'Jadwal Mingguan', 11),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Jumat', 'Jadwal Mingguan', 12),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Sabtu', 'Jadwal Mingguan', 13),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Minggu', 'Jadwal Mingguan', 14),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Senin', 'Jadwal Mingguan', 15),
  ('Tara', 'Tara', 'OFF', 'OFF', null, 'Hari libur', 'Selasa', 'Jadwal Mingguan', 16),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Rabu', 'Jadwal Mingguan', 17),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Kamis', 'Jadwal Mingguan', 18),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Jumat', 'Jadwal Mingguan', 19),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Sabtu', 'Jadwal Mingguan', 20),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Minggu', 'Jadwal Mingguan', 21);
