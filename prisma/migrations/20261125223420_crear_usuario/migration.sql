-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(150) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `rol` ENUM('ADMIN', 'ADMINISTRATIVO', 'VENDEDOR', 'DEPOSITO', 'REPARTIDOR') NOT NULL DEFAULT 'VENDEDOR',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `id_empleado` INTEGER NULL,
    `creado_en` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `actualizado_en` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `usuarios_email_key`(`email`),
    UNIQUE INDEX `usuarios_id_empleado_key`(`id_empleado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_id_empleado_fkey` FOREIGN KEY (`id_empleado`) REFERENCES `empleados`(`id_empleado`) ON DELETE SET NULL ON UPDATE CASCADE;
