import express from "express";
import { checkSchema } from 'express-validator';
import informesControllers from "../controllers/informesControllers.js";
import { informesValidation } from "../utils/informeValidationSchema.js";
import { validarCampos } from "../utils/validarCampos.js";
import { autorizar } from "../helpers/autenticacion.js";
import { GESTION } from "../utils/permisos.js";

const router = express.Router();

router.get('/ventas', autorizar(...GESTION), checkSchema(informesValidation), validarCampos, informesControllers.ventasPorCategoria);

export default router;
