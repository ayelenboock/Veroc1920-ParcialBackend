import express from "express";
import { checkSchema } from "express-validator";
import categoriasControllers from "../controllers/categoriasControllers.js";
import { categoriaValidation,patchCategoriaValidation } from "../utils/categoriaValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import validarId from "../middlewares/validarId.js";
import { autorizar } from "../helpers/autenticacion.js";
import { TODOS, GESTION, SOLO_ADMIN} from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...TODOS), categoriasControllers.consultar)
//Método POST
router.post('/', autorizar(...SOLO_ADMIN), checkSchema(categoriaValidation),validarCampos,categoriasControllers.ingresar) 

//GET categorías por nombre
router.get('/buscar/:texto', autorizar(...TODOS), categoriasControllers.buscar)
//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION), categoriasControllers.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId)   // valida el id para PUT, GET, PATCH y DELETE
 .put(autorizar(...SOLO_ADMIN), checkSchema(categoriaValidation),validarCampos,categoriasControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...TODOS), categoriasControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar(...SOLO_ADMIN), checkSchema(patchCategoriaValidation),validarCampos,categoriasControllers.actualizarParcial )

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), categoriasControllers.eliminar)

export default router;