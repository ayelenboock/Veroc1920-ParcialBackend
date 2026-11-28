import { prisma } from "../config/prisma.js";
import type { Prisma, PedidoEstado } from "../generated/prisma/client.js";
import { crearError } from "../utils/crearError.js";
import { TRANSICIONES, ESTADOS_INICIALES, ESTADOS_EN_DEPOSITO, nombreEstado } from "../utils/estadosPedido.js";

//Tipos auxiliares para crear un pedido con sus detalles:
type ItemPedido = { id_producto: number; cantidad: number };
//La cabecera acepta todos los campos del pedido menos el total, que lo calcula el servidor
type CabeceraPedido = Omit<Prisma.PedidoUncheckedCreateInput, 'total' | 'detalles' | 'seguimiento'>;
type Tx = Prisma.TransactionClient;

//No se pueden registrar envíos con una compañía dada de baja
async function verificarCompaniaActiva(tx: Tx, id_compania: number) {
    const compania = await tx.companiaEnvio.findUnique({ where: { id_compania } });
    if (!compania) throw crearError(400, 'La compañía de envío no existe');
    if (!compania.activo) throw crearError(400, `La compañía "${compania.nombre}" fue dada de baja: elija otra`);
}

//Devuelve al depósito las unidades de cada producto del pedido
async function devolverStock(tx: Tx, detalles: { id_producto: number; cantidad: number }[]) {
    for (const detalle of detalles) {
        await tx.producto.update({
            where: { id_producto: detalle.id_producto },
            data: { stock: { increment: detalle.cantidad } }
        });
    }
}

class PedidosModel {
    // Trae los pedidos con los datos del cliente, empleado y compañía (JOIN)
    async obtenerTodos() {
        return await prisma.pedido.findMany({
            include: {
                cliente: true,
                empleado: true,
                compania_envio: true
            }
        });
    }

    async crear(datos: Prisma.PedidoUncheckedCreateInput) {
        return await prisma.pedido.create({
            data: datos
        });
    }

    //Crea el pedido completo (cabecera y detalles) en una transacción:
    async crearConDetalle(cabecera: CabeceraPedido, items: ItemPedido[], id_usuario: number) {
        return await prisma.$transaction(async (tx) => {
            const estadoInicial = cabecera.estado ?? 'Pendiente';
            if (!ESTADOS_INICIALES.includes(estadoInicial)) {
                throw crearError(400, 'Un pedido nuevo solo puede empezar en Pendiente o En prepacion');                
            }
            await verificarCompaniaActiva(tx, cabecera.id_compania);


            const empleado = await tx.empleado.findUnique({
                where: { id_empleado: cabecera.id_empleado }
            }); //para que no se pueda asignar un pedido a un empleado inexistente o no activo:
            if (!empleado || !empleado.activo) {
                throw crearError(400, 'El empleado no existe o fue dado de baja');
            }

            let total = 0;
            const detalles = [];

            for (const item of items) {
                const producto = await tx.producto.findUnique({
                    where: { id_producto: item.id_producto }
                });
                if (!producto) throw crearError(404, `El producto ${item.id_producto} no existe` );
                if (producto.stock < item.cantidad) {
                    throw crearError(400, `Stock insuficiente para "${producto.nombre_producto}" (disponible: ${producto.stock})`);
                }

                //Descontar el stock:
                await tx.producto.update({
                    where: { id_producto: item.id_producto },
                    data: { stock: { decrement: item.cantidad } }
                });

                //El precio lo toma el servidor, no el cliente, para evitar mandar precios falsos:
                total += Number(producto.precio) * item.cantidad;
                detalles.push({
                    id_producto: item.id_producto,
                    cantidad: item.cantidad,
                    precio_unitario: producto.precio
                });
            }

            return await tx.pedido.create({
                data: {
                    ...cabecera,
                    total: Math.round(total * 100) / 100,
                    detalles: { create: detalles }, //crea los detalles junto con el pedido
                    //primer registro del seguimiento: quién lo creó y en qué estado:
                    seguimiento: {  create: { estado: estadoInicial, observacion: 'Pedido creado', id_usuario } }
                },
                include: { detalles: {include: { producto: true } } }
            });
        });
    }

    //Agrega un producto a un pedido existente y recalcula el total:
    async agregarDetalle(id_pedido: number, item: ItemPedido) {
        return await prisma.$transaction(async (tx) => {
            const pedido = await tx.pedido.findUnique({ where: { id_pedido } });
            if (!pedido) throw crearError(404, 'Pedido no encontrado');
            if (pedido.estado !== 'Pendiente') {
                throw crearError(400, 'Solo se pueden agregar productos a pedidos en estado Pendiente');
            }

            const producto = await tx.producto.findUnique({ where: { id_producto: item.id_producto } });
            if (!producto) throw crearError(404, 'Producto no encontrado');
            if (producto.stock < item.cantidad) {
                throw crearError(400, `Stock insuficiente (disponible: ${producto.stock})`);
            }

            await tx.producto.update({
                where: { id_producto: item.id_producto },
                data: { stock: {decrement: item.cantidad }}
            });
            
            const detalle = await tx.detallePedido.create({
                data:{
                    id_pedido,
                    id_producto: item.id_producto,
                    cantidad: item.cantidad,
                    precio_unitario: producto.precio
                }
            });

            await tx.pedido.update({
                where: { id_pedido },
                data: { total: { increment: Number(producto.precio) * item.cantidad } }
            });
            
            return detalle;
        })
    }

    // Filtro para obtener pedidos por estado
    async obtenerPorEstado(estado: PedidoEstado) {
        return await prisma.pedido.findMany({
            where: {
                estado: estado
            }
        });
    }

    // Agregación: cantidad de pedidos y total facturado por estado
    async obtenerEstadisticas() {
        return await prisma.pedido.groupBy({
            by: ['estado'],
            _count: {
                id_pedido: true
            },
            _sum: {
                total: true
            }
        });
    }

    // Trae el pedido con sus detalles y los productos de cada detalle (JOIN)
    async obtenerPorId(id: number) {
        return await prisma.pedido.findUnique({
            where: { id_pedido: id },
            include: {
                detalles: {
                    include: {
                        producto: true
                    }
                }
            }
        });
    }

    //Elimina el pedido. Si la mercadería todavía estaba en el depósito, el stock vuelve a los productos
    //(si estaba Cancelado, el stock ya se devolvió al cancelar; si se despachó, ya salió del depósito)
    async eliminar(id: number) {
        return await prisma.$transaction(async (tx) => {
            const pedido = await tx.pedido.findUnique({ where: { id_pedido: id }, include: { detalles: true } });
            if (!pedido) throw crearError(404, 'Pedido no encontrado');

            const stockDevuelto = ESTADOS_EN_DEPOSITO.includes(pedido.estado);
            if (stockDevuelto) await devolverStock(tx, pedido.detalles);

            await tx.pedido.delete({ where: { id_pedido: id } }); // el seguimiento se borra en cascada
            return { stockDevuelto };
        });
    }

    //Actualiza el pedido respetando el orden de los estados y registra el cambio en el seguimiento
    async actualizarConSeguimiento(id: number, datos: Prisma.PedidoUncheckedUpdateInput, id_usuario: number, observacion?: string) {
        return await prisma.$transaction(async (tx) => {
            const pedido = await tx.pedido.findUnique({ where: { id_pedido: id }, include: { detalles: true } });
            if (!pedido) throw crearError(404, 'Pedido no encontrado');

            //Si cambian la compañía, tiene que estar activa
            if (typeof datos.id_compania === 'number' && datos.id_compania !== pedido.id_compania) {
                await verificarCompaniaActiva(tx, datos.id_compania);
            }

            const nuevoEstado = datos.estado as PedidoEstado | undefined;
            if (nuevoEstado && nuevoEstado !== pedido.estado) {
                //1) ¿El cambio respeta el orden de los estados?
                if (!TRANSICIONES[pedido.estado].includes(nuevoEstado)) {
                    const posibles = TRANSICIONES[pedido.estado].map(nombreEstado).join(' o ');
                    throw crearError(400, `No se puede pasar un pedido de ${nombreEstado(pedido.estado)} a ${nombreEstado(nuevoEstado)}` +
                        (posibles ? ` (puede pasar a: ${posibles})` : ' (es un estado final)'));
                }
                //2) Al despachar, si no informan la fecha de envío, se usa la de hoy
                if (nuevoEstado === 'Despachado' && datos.fecha_envio === undefined && !pedido.fecha_envio) {
                    datos.fecha_envio = new Date();
                }
                //3) Al cancelar, la mercadería vuelve al depósito
                if (nuevoEstado === 'Cancelado') {
                    await devolverStock(tx, pedido.detalles);
                }
                //4) Se registra el cambio en el seguimiento
                await tx.seguimientoPedido.create({
                    data: { id_pedido: id, estado: nuevoEstado, observacion: observacion ?? null, id_usuario }
                });
            }

            return await tx.pedido.update({ where: { id_pedido: id }, data: datos });
        });
    }

    //Seguimiento: estado actual del pedido, datos del envío y todos sus cambios de estado
    async obtenerSeguimiento(id: number) {
        return await prisma.pedido.findUnique({
            where: { id_pedido: id },
            select: {
                id_pedido: true,
                fecha: true,
                estado: true,
                nro_factura: true,
                fecha_envio: true,
                peso_kg: true,
                costo_envio: true,
                cliente: { select: { id_cliente: true, nombre: true, apellido: true, razon_social: true, direccion: true } },
                compania_envio: { select: { id_compania: true, nombre: true, telefono: true, email: true } },
                seguimiento: {
                    orderBy: [{ fecha: 'asc' }, { id_seguimiento: 'asc' }],
                    select: {
                        estado: true,
                        fecha: true,
                        observacion: true,
                        usuario: { select: { email: true, rol: true, empleado: { select: { nombre: true, apellido: true } } } }
                    }
                }
            }
        });
    }
}

export default new PedidosModel()
