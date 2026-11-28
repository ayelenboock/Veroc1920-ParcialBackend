import express from "express";
import { checkSchema } from "express-validator";
import productosControllers from "../controllers/productosControllers.js";
import validarId from "../middlewares/validarId.js";
import { productoValidation,patchProductoValidation } from "../utils/productoValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import { autorizar } from "../helpers/autenticacion.js";
import { TODOS, GESTION, SOLO_ADMIN} from "../utils/permisos.js";

const router = express.Router();

//Métodos GET
router.get('/', autorizar(...TODOS), productosControllers.consultar)
//Método POST
router.post('/', autorizar(...SOLO_ADMIN), checkSchema(productoValidation),validarCampos,productosControllers.ingresar) 

//GET productos por categoría
router.get('/categoria/:id', autorizar(...TODOS), validarId, productosControllers.consultarPorCategoria)

//GET productos que hay que reponer (stock igual o menor al mínimo)
router.get('/stock-bajo', autorizar(...GESTION, 'DEPOSITO'), productosControllers.stockBajo)

//GET estadísticas
router.get('/estadisticas', autorizar(...GESTION, 'DEPOSITO'),  productosControllers.estadisticas)

//Métodos con /:id 
router.route('/:id')
 .all(validarId)
 .put(autorizar(...SOLO_ADMIN), checkSchema(productoValidation),validarCampos,productosControllers.actualizar)  //Método  PUT

//Método Get id
 .get(autorizar(...TODOS), productosControllers.consultarDetalle)

//Método PATCH
 .patch(autorizar('ADMIN', 'DEPOSITO'), checkSchema(patchProductoValidation),validarCampos,productosControllers.actualizarParcial)

//Método DELETE
 .delete(autorizar(...SOLO_ADMIN), productosControllers.eliminar)

export default router;