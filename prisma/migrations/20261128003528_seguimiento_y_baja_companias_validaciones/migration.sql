-- AlterTable
ALTER TABLE `compania_envio` ADD COLUMN `activo` BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE `productos` ADD COLUMN `stock_minimo` INTEGER NOT NULL DEFAULT 5;

-- CreateTable
CREATE TABLE `seguimiento_pedidos` (
    `id_seguimiento` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pedido` INTEGER NOT NULL,
    `estado` ENUM('Pendiente', 'En preparacion', 'Despachado', 'Entregado', 'Cancelado') NOT NULL,
    `observacion` VARCHAR(255) NULL,
    `id_usuario` INTEGER NULL,
    `fecha` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `seguimiento_pedidos_id_pedido_idx`(`id_pedido`),
    INDEX `seguimiento_pedidos_id_usuario_idx`(`id_usuario`),
    PRIMARY KEY (`id_seguimiento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `seguimiento_pedidos` ADD CONSTRAINT `seguimiento_pedidos_id_pedido_fkey` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos`(`id_pedido`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `seguimiento_pedidos` ADD CONSTRAINT `seguimiento_pedidos_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Relleno: un registro inicial por cada pedido que ya existía
INSERT INTO seguimiento_pedidos (id_pedido, estado, observacion, fecha)
SELECT id_pedido, estado, 'Estado al momento de crear el seguimiento', fecha FROM pedidos;
