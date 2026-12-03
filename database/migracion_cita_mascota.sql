ALTER TABLE `cita`
  ADD COLUMN `id_mascota` varchar(25) DEFAULT NULL AFTER `hora`,
  ADD KEY `cita_mascota_FK` (`id_mascota`),
  ADD CONSTRAINT `cita_mascota_FK` FOREIGN KEY (`id_mascota`) REFERENCES `mascota` (`id_mascota`) ON DELETE SET NULL ON UPDATE CASCADE;
