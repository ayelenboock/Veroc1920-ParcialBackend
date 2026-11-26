import express from "express";
import { checkSchema } from "express-validator";
import ciudadesControllers from "../controllers/ciudadesControllers.js";
import { ciudadValidation,patchCiudadValidation } from "../utils/ciudadValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import validarId from "../middlewares/validarId.js";
import { autorizar } from "../helpers/autenticacion.js";
import { TODOS, GESTION, SOLO_ADMIN} from "../utils/permisos.js";


const router = express.Router();

//Métodos GET
router.get('/', autorizar(...TODOS), ciudadesControllers.consultar)
//Método POST
router.post('/', autorizar(...GESTION), checkSchema(ciudadValidation),validarCampos, ciudadesControllers.ingresar) 

//GET categorías por nombre
router.get('/buscar/:texto', autorizar(...TODOS), ciudadesControllers.buscar)
//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), ciudadesControllers.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId) //valida el id para PUT, GET, PATCH Y DELETE
 .put(autorizar(...GESTION), checkSchema(ciudadValidation),validarCampos,ciudadesControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...TODOS), ciudadesControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...GESTION), checkSchema(patchCiudadValidation),validarCampos,ciudadesControllers.actualizarParcial )

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), ciudadesControllers.eliminar)

export default router;