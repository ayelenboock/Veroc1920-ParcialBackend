import type { Request, Response, NextFunction } from 'express';
import { matchedData } from 'express-validator';
import PedidosModel from '../models/pedidosModels.js';
import type { PedidoEstado } from '../generated/prisma/enums.js';
import { normalizarEnum } from '../utils/normalizarEnum.js';
import { GESTION } from '../utils/permisos.js';

//Campos que DEPOSITO Y REPARTIDOR pueden modificar en el PATCH (seguimiento del envío)
const CAMPOS_LOGISTICA = ['estado', 'fecha_envio', 'peso_kg', 'observacion'];

class PedidosController {
    constructor (){}

//GET
    async consultar(req:Request, res:Response, next: NextFunction) {
        try {
            // El model trae cada pedido con su cliente, empleado y compañía (JOIN)
            const pedidos = await PedidosModel.obtenerTodos();

            return res.status(200).json({
                total: pedidos.length,
                pedidos: pedidos
            });
       } catch (err) {
           next(err); // lo maneja el middleware global de errores
       }
    }
// POST
  async ingresar(req: Request, res: Response, next: NextFunction) {
    try {
      const data = matchedData(req); // Contiene id_cliente, id_empleado, id_compania, estado y el array detalles

      //Se separan los detalles y el empleado, "cabecera" se queda con todo lo demás
      //(id_cliente, id_compania, estado, iva, nro_factura, forma_pago, costo_envio, peso_lg, fecha_envio)
      //"observacion" no es una columna del pedido (va al seguimiento en los cambios de estado)
      const { detalles, id_empleado, observacion, ...cabecera } = data;

      //ADMIN puede indicar el empleado, los demás queda registrados como ellos mismos
      const empleadoPedido = req.usuario!.rol === 'ADMIN' ? id_empleado : req.usuario!.id_empleado;

      if (!empleadoPedido) {
        return res.status(400).json({ error: 'Debe indicar el empleado que registra el pedido' });
      }

      const pedido = await PedidosModel.crearConDetalle({
        ...cabecera,
        id_cliente: cabecera.id_cliente,
        id_compania: cabecera.id_compania,
        id_empleado: empleadoPedido, 
      }, detalles, req.usuario!.id); //quien lo crea queda en el seguimiento

      return res.status(201).json({ mensaje: 'Pedido creado con éxito', pedido });
    } catch (err) {
      next(err);
    }
  }
// POST: agrega un producto a un pedido existente
  async agregarDetalle(req: Request, res: Response, next: NextFunction) {
    try {
      const id_pedido = Number(req.params.id);
      const data = matchedData(req); // Trae únicamente id_producto y cantidad normalizados

      const detalle = await PedidosModel.agregarDetalle(id_pedido, { 
        id_producto: data.id_producto, 
        cantidad: data.cantidad 
      });
      
      return res.status(201).json({ mensaje: 'Producto agregado al pedido', detalle });
    } catch (err) {
      next(err); 
    }
  }

// GET estado
    async consultarPorEstado(req:Request, res:Response, next: NextFunction) {
        try {
            const { estado } = req.params;

            const pedidos = await PedidosModel.obtenerPorEstado(normalizarEnum (estado) as PedidoEstado);

            return res.status(200).json({
                total: pedidos.length,
                pedidos: pedidos
            });
            }catch(err){
                next(err); // lo maneja el middleware global de errores
            }
    }

//GET estadisticas
    async estadisticas(req:Request, res:Response, next: NextFunction) {
        try{
            const agrupadoPorEstado = await PedidosModel.obtenerEstadisticas();

            const estadisticasFormateadas = agrupadoPorEstado.map((grupo:any) => ({
                estado: grupo.estado,
                cantidad_pedidos: grupo._count.id_pedido,
                total_facturado: Number(grupo._sum.total || 0)
            }));
             return res.status(200).json({ estadisticas: estadisticasFormateadas });
        } catch (err) {
            next(err); // lo maneja el middleware global de errores
        }
    }
 //GET id
    async consultarDetalle(req:Request, res:Response, next: NextFunction) {
        try{
            const {id}=req.params;
            // El model trae el pedido con sus detalles y la info de cada producto
            const pedido = await PedidosModel.obtenerPorId(Number(id));

            if (!pedido) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }

            return res.status(200).json(pedido);
        }catch(err){
            next(err); // lo maneja el middleware global de errores
        }
    }

// PUT
  async actualizar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      //"observacion" se separa, no es una columna del pedido, va al seguimiento
      const { observacion, ...data } = matchedData(req); // Filtra y extrae solo la info correspondiente a la cabecera

      //El modelo controla el orden de los estados y registra el cambio en el seguimiento (404 si no existe)
      const pedidoActualizado = await PedidosModel.actualizarConSeguimiento(id, data, req.usuario!.id, observacion);

      return res.status(200).json({
        mensaje: 'Pedido actualizado con éxito',
        pedido: pedidoActualizado
      });
    } catch (err) {
      next(err);
    }
  }
/// PATCH
  async actualizarParcial(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const data = matchedData(req);

      //Depósito y reparto solo pueden cambiar el estado:
      if (!GESTION.includes(req.usuario!.rol) && Object.keys(data).some(campo => !CAMPOS_LOGISTICA.includes(campo))) {
        return res.status(403).json({ error: "Su rol solo puede modificar el estado del pedido, la fecha de envío y el peso del pedido." });
      }

      const { observacion, ...campos } = data; //"observacion" no es un cambio del pedido
      if (Object.keys(campos).length === 0) {
        return res.status(400).json({ error: 'No se proporcionaron campos válidos para actualizar' });
      }

      //El modelo controla el orden de los estados y registra el cambio en el seguimiento

      const pedidoActualizado = await PedidosModel.actualizarConSeguimiento(id, campos, req.usuario!.id, observacion);
      return res.status(200).json({
        mensaje: 'Pedido actualizado con éxito',
        pedido: pedidoActualizado
      });
    } catch (err) {
      next(err);
    }
  }

  //GET seguimiento: estado actual, datos del envío e historial de cambios de estado
  async seguimiento(req: Request, res: Response, next: NextFunction) {
    try {
      const pedido = await PedidosModel.obtenerSeguimiento(Number(req.params.id));

      if (!pedido) {
        return res.status(404).json({ error: 'Pedido no encontrado' });
      }

      const { seguimiento, ...datosPedido } = pedido;
      return res.status(200).json({
        pedido: datosPedido,
        historial: seguimiento.map((paso) => ({
          estado: paso.estado,
          fecha: paso.fecha,
          observacion: paso.observacion,
          //quién hizo el cambio (null en los registros cargados por la migración)
          usuario: paso.usuario && {
            email: paso.usuario.email,
            rol: paso.usuario.rol,
            nombre: paso.usuario.empleado ? `${paso.usuario.empleado.nombre} ${paso.usuario.empleado.apellido}` : null
          }
        }))
      });
    } catch (err) {
      next(err);
    }
  }

   // DELETE
    async eliminar(req:Request, res:Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);

            //El modelo verifica que exista (404) y devuelve el stock si la mercadería no salió del depósito
            const { stockDevuelto } = await PedidosModel.eliminar(id);
            
            return res.status(200).json({ 
              mensaje: 'Pedido eliminado con éxito',
              stock_devuelto: stockDevuelto
             });

           }catch(err){
               next(err); // lo maneja el middleware global de errores
           }
    }
}
export default new PedidosController();
