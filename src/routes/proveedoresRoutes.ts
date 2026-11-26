import express from "express";
import { checkSchema } from "express-validator";
import ProveedoresController from "../controllers/proveedoresControllers.js";
import { proveedorValidation,patchProveedorValidation } from "../utils/proveedorValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import validarId from "../middlewares/validarId.js";
import { autorizar } from "../helpers/autenticacion.js";
import { GESTION, SOLO_ADMIN } from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...GESTION, 'DEPOSITO'), ProveedoresController.consultar)
//Método POST
router.post('/', autorizar(...GESTION), checkSchema(proveedorValidation),validarCampos, ProveedoresController.ingresar) 

//GET proveedores por condición de IVA
router.get('/condicion/:condicion', autorizar(...GESTION, 'DEPOSITO'), ProveedoresController.consultarPorCondicion)

//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), ProveedoresController.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId)
 .put(autorizar(...GESTION), checkSchema(proveedorValidation),validarCampos,ProveedoresController.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...GESTION, 'DEPOSITO'), ProveedoresController.consultarDetalle)

//Método PATCH
 .patch(autorizar(...GESTION), checkSchema(patchProveedorValidation),validarCampos,ProveedoresController.actualizarParcial)

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), ProveedoresController.eliminar)

export default router;