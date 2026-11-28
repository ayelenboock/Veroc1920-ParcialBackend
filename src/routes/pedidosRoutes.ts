import express from "express";
import { checkSchema } from "express-validator";
import pedidosControllers from "../controllers/pedidosControllers.js";
import { pedidoValidation, putPedidoValidation, patchPedidoValidation, agregarDetalleValidation } from "../utils/pedidoValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import validarId from "../middlewares/validarId.js";
import { autorizar } from "../helpers/autenticacion.js";
import { TODOS, GESTION, VENTAS, LOGISTICA, SOLO_ADMIN } from "../utils/permisos.js";


const router = express.Router();

//Métodos GET
router.get('/', autorizar(...TODOS), pedidosControllers.consultar)
//Método POST
router.post('/', autorizar(...VENTAS),  checkSchema(pedidoValidation),validarCampos,pedidosControllers.ingresar)
router.post('/:id/detalles', autorizar(...VENTAS), checkSchema(agregarDetalleValidation), validarCampos, validarId, pedidosControllers.agregarDetalle)

//GET seguimiento de un pedido (historial de estados)
router.get('/:id/seguimiento', autorizar(...TODOS), validarId, pedidosControllers.seguimiento)

//Métodos GET por estado
router.get('/estado/:estado', autorizar(...TODOS), pedidosControllers.consultarPorEstado)

//Métodos GET estadisticas
router.get('/estadisticas', autorizar(...GESTION), pedidosControllers.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId)
 .put(autorizar(...GESTION), checkSchema(putPedidoValidation),validarCampos,pedidosControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...TODOS), pedidosControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...LOGISTICA), checkSchema(patchPedidoValidation),validarCampos,pedidosControllers.actualizarParcial )

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), pedidosControllers.eliminar)

export default router;