import express from "express";
import clientesControllers from "../controllers/clientesControllers.js";
import validarId from "../middlewares/validarId.js";
import { checkSchema } from "express-validator";
import { clienteValidation, patchClienteValidation } from "../utils/clienteValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import { autorizar } from "../helpers/autenticacion.js";
import { ATENCION_CLIENTES, GESTION } from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...ATENCION_CLIENTES, 'REPARTIDOR'), clientesControllers.consultar);
//GET clientes por condición de IVA
router.get('/condicion/:condicion', autorizar(...ATENCION_CLIENTES), clientesControllers.consultarPorCondicion);
//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), clientesControllers.estadisticas);

//Método POST
router.post('/', autorizar(...ATENCION_CLIENTES), checkSchema(clienteValidation),validarCampos,clientesControllers.ingresar);

//Métodos con /:id 
router.route('/:id')
 .all(validarId) //valida id
 .put(autorizar(...ATENCION_CLIENTES), checkSchema(clienteValidation),validarCampos,clientesControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...ATENCION_CLIENTES, 'REPARTIDOR'), clientesControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...ATENCION_CLIENTES), checkSchema(patchClienteValidation),validarCampos,clientesControllers.actualizarParcial)

//Método DELETE
 .delete(autorizar(...GESTION), clientesControllers.eliminar)

export default router;