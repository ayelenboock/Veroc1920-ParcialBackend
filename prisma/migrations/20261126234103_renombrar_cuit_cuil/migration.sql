/*
  Warnings:

  - You are about to drop the column `cuit` on the `clientes` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[cuit_cuil]` on the table `clientes` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `cuit_cuil` to the `clientes` table without a default value. This is not possible if the table is not empty.

*/

-- Renombra la columna conservando los datos
ALTER TABLE `clientes` CHANGE `cuit` `cuit_cuil` VARCHAR(11) NOT NULL;
ALTER TABLE `clientes` DROP INDEX `cuit`;
CREATE UNIQUE INDEX `cuit_cuil` ON `clientes`(`cuit_cuil`);