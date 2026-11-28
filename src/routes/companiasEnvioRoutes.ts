import express from "express";
import { checkSchema } from "express-validator";
import companiasEnvioControllers from "../controllers/companiasEnvioControllers.js";
import { companiaEnvioValidation,patchCompaniaEnvioValidation } from "../utils/companiaEnvioValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import validarId from "../middlewares/validarId.js";
import { autorizar } from "../helpers/autenticacion.js";
import { TODOS, GESTION, SOLO_ADMIN, LOGISTICA } from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...TODOS), companiasEnvioControllers.consultar)
//Método POST
router.post('/', autorizar(...GESTION), checkSchema(companiaEnvioValidation),validarCampos, companiasEnvioControllers.ingresar) 

//GET compañías por nombre
router.get('/buscar/:texto', autorizar(...TODOS), companiasEnvioControllers.buscar)

//GET historial de envíos de una compañía
router.get('/:id/pedidos', autorizar(...LOGISTICA), validarId, companiasEnvioControllers.historialPedidos)

//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), companiasEnvioControllers.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId)
 .put(autorizar(...GESTION), checkSchema(companiaEnvioValidation),validarCampos,companiasEnvioControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...TODOS), companiasEnvioControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...GESTION), checkSchema(patchCompaniaEnvioValidation),validarCampos,companiasEnvioControllers.actualizarParcial )

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), companiasEnvioControllers.eliminar)

export default router;
