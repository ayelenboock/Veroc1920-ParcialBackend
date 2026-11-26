import type { Schema } from "express-validator";
import { Rol } from '../generated/prisma/enums.js';

// POST /register
export const registroValidation: Schema = {
  email: {
    trim: true,
    isEmail: { errorMessage: 'Debe proporcionar un correo electrónico válido' }
  },
  password: {
    isLength: { options: { min: 8 }, errorMessage: 'La contraseña debe tener al menos 8 caracteres' }
  },
  id_empleado: {
    isInt: { options: { min: 1 }, errorMessage: 'El id_empleado debe ser un número entero' },
    toInt: true
  }
};

// POST /login
export const loginValidation: Schema = {
  email: {
    trim: true,
    isEmail: { errorMessage: 'Debe proporcionar un correo electrónico válido' }
  },
  password: {
    notEmpty: { errorMessage: 'La contraseña es obligatoria' }
  }
};

// PUT /:id (todos los campos)
export const usuarioValidation: Schema = {
  email: {
    trim: true,
    isEmail: { errorMessage: 'Debe proporcionar un correo electrónico válido' }
  },
  password: {
    optional: true, // si no viene, se conserva la contraseña actual
    isLength: { options: { min: 8 }, errorMessage: 'La contraseña debe tener al menos 8 caracteres' }
  },
  rol: {
    isIn: { options: [Object.values(Rol)], errorMessage: 'El rol provisto no es válido' }
  },
  activo: {
    isBoolean: { errorMessage: 'El campo activo debe ser true o false' },
    toBoolean: true
  }
};

// PATCH /:id: los mismos campos, todos opcionales
export const patchUsuarioValidation: Schema = Object.fromEntries(
  Object.entries(usuarioValidation).map(([key, value]) => [key, { ...value, optional: true }])
);
