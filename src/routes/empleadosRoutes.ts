import express from "express";
import { checkSchema } from "express-validator";
import empleadosControllers from "../controllers/empleadosControllers.js"; 
import { empleadoValidation,patchEmpleadoValidation } from "../utils/empleadoValidationSchema.js";
import validarId from "../middlewares/validarId.js";
import { validarCampos } from "../utils/validarCampos.js";
import { autorizar } from "../helpers/autenticacion.js";
import { GESTION, SOLO_ADMIN} from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...GESTION), empleadosControllers.consultar)
//GET empleados por puesto
router.get('/puesto/:puesto', autorizar(...GESTION),  empleadosControllers.consultarPorPuesto)

//GET historial de pedidos de un empleado
router.get('/:id/pedidos', autorizar(...GESTION), validarId, empleadosControllers.historialPedidos)

//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), empleadosControllers.estadisticas)

//Método POST
router.post('/', autorizar(...SOLO_ADMIN), checkSchema(empleadoValidation),validarCampos, empleadosControllers.ingresar) 


//Métodos con /:id 
router.route('/:id')
 .all(validarId)
 .put(autorizar(...SOLO_ADMIN), checkSchema(empleadoValidation),validarCampos,empleadosControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...GESTION), empleadosControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...SOLO_ADMIN), checkSchema(patchEmpleadoValidation),validarCampos,empleadosControllers.actualizarParcial)

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), empleadosControllers.eliminar)

export default router;