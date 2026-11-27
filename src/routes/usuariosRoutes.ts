import express from "express";
import { checkSchema } from "express-validator";
import usuariosControllers from "../controllers/usuariosControllers.js"
import validarId from "../middlewares/validarId.js";
import { validarCampos } from "../utils/validarCampos.js";
import { verificarToken, autorizar } from "../helpers/autenticacion.js";
import { SOLO_ADMIN } from "../utils/permisos.js";
import {  registroValidation, loginValidation, usuarioValidation, patchUsuarioValidation } from "../utils/usuarioValidationSchema.js";
import limitarLogin from "../middlewares/limitarLogin.js";

const router = express.Router();

// Pública: es la única ruta de toda la API que no pide token
router.post('/login', limitarLogin, checkSchema(loginValidation), validarCampos, usuariosControllers.login);

// Desde acá, todo exige token y rol ADMIN
router.use(verificarToken, autorizar(...SOLO_ADMIN));

// Crear el usuario de un empleado (el rol sale de su puesto)
router.post('/register', checkSchema(registroValidation), validarCampos, usuariosControllers.register);

// Métodos GET
router.get('/', usuariosControllers.consultar);

// Métodos con /:id
router.route('/:id')
  .all(validarId)
  .get(usuariosControllers.consultarDetalle)
  .put(checkSchema(usuarioValidation), validarCampos, usuariosControllers.actualizar)
  .patch(checkSchema(patchUsuarioValidation), validarCampos, usuariosControllers.actualizarParcial)
  .delete(usuariosControllers.eliminar);

export default router;