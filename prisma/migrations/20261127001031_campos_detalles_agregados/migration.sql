/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `compania_envio` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[nro_factura]` on the table `pedidos` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `ciudades` ADD COLUMN `localidad` VARCHAR(100) NULL,
    ADD COLUMN `pais` VARCHAR(50) NOT NULL DEFAULT 'Argentina';

-- AlterTable
ALTER TABLE `compania_envio` ADD COLUMN `email` VARCHAR(100) NULL;

-- AlterTable
ALTER TABLE `pedidos` ADD COLUMN `costo_envio` DECIMAL(10, 2) NULL,
    ADD COLUMN `fecha_envio` TIMESTAMP(0) NULL,
    ADD COLUMN `forma_pago` ENUM('Efectivo', 'Transferencia', 'Tarjeta Debito', 'Tarjeta Credito', 'Cuenta Corriente') NOT NULL DEFAULT 'Efectivo',
    ADD COLUMN `iva` DECIMAL(5, 2) NOT NULL DEFAULT 21.00,
    ADD COLUMN `nro_factura` VARCHAR(13) NULL,
    ADD COLUMN `peso_kg` DECIMAL(8, 2) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `email` ON `compania_envio`(`email`);

-- CreateIndex
CREATE UNIQUE INDEX `nro_factura` ON `pedidos`(`nro_factura`);
