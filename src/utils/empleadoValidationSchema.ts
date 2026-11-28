import type { Schema } from 'express-validator';

const EDAD_MINIMA = 18;
const EDAD_MAXIMA = 79; // "menor de 80"

//Años cumplidos entre la fecha de nacimiento y otra fecha (por defecto, hoy)
const edadEn = (nacimiento: Date, fecha: Date = new Date()) => {
  let edad = fecha.getUTCFullYear() - nacimiento.getUTCFullYear();
  const aunNoCumplio =
    fecha.getUTCMonth() < nacimiento.getUTCMonth() ||
    (fecha.getUTCMonth() === nacimiento.getUTCMonth() && fecha.getUTCDate() < nacimiento.getUTCDate());
  return aunNoCumplio ? edad - 1 : edad;
};

//  ESQUEMA BASe que se usa (POST y PUT)  Todos los campos requeridos
export const empleadoValidation: Schema = {
  nombre: {
    trim: true,
    notEmpty: { errorMessage: 'El nombre es obligatorio' },
    isLength: { options: { min: 2, max: 50 }, errorMessage: 'El nombre debe tener entre 2 y 50 caracteres' }
  },
  apellido: {
    trim: true,
    notEmpty: { errorMessage: 'El apellido es obligatorio' },
    isLength: { options: { min: 2, max: 50 }, errorMessage: 'El apellido debe tener entre 2 y 50 caracteres' }
  },
  fecha_de_nac: {
    isISO8601: { errorMessage: 'La fecha de nacimiento debe tener un formato de fecha válido (AAAA-MM-DD)' },
    custom: {
      options: (valor: string) => {
        const edad = edadEn(new Date(valor));
        if (edad < EDAD_MINIMA || edad > EDAD_MAXIMA) {
          throw new Error(`El empleado debe tener entre ${EDAD_MINIMA} y ${EDAD_MAXIMA} años (según la fecha de nacimiento tiene ${edad})`);
        }
        return true;
      }
    },
    toDate: true // Lo convierte automáticamente a objeto Date de JS
  },
  fecha_de_ingreso: {
    isISO8601: { errorMessage: 'La fecha de ingreso debe tener un formato de fecha válido (AAAA-MM-DD)' },
    custom: {
      options: (valor: string, { req }) => {
        const ingreso = new Date(valor);
        if (ingreso > new Date()) {
          throw new Error('La fecha de ingreso no puede ser futura');
        }
        //Si también mandan la fecha de nacimiento, al ingresar tenía que ser mayor de edad
        const nacimiento = req.body?.fecha_de_nac;
        if (nacimiento && edadEn(new Date(nacimiento), ingreso) < EDAD_MINIMA) {
          throw new Error(`Al momento del ingreso el empleado debía tener al menos ${EDAD_MINIMA} años`);
        }
        return true;
      }
    },
    toDate: true // Lo convierte automáticamente a objeto Date de JS
  },
  dni: {
    trim: true,
    notEmpty: { errorMessage: 'El DNI es obligatorio' },
    isNumeric: { errorMessage: 'El DNI debe contener solo números' }
  },
  cuil: {
    trim: true,
    notEmpty: { errorMessage: 'El CUIL es obligatorio' },
    isNumeric: { errorMessage: 'El CUIL debe contener solo números' },
    isLength: { options: { min: 11, max: 11 }, errorMessage: 'El CUIL debe tener exactamente 11 dígitos' }
  },
  email: {
    trim: true,
    isEmail: { errorMessage: 'Debe proporcionar un correo electrónico válido' }
  },
  puesto: {
    trim: true,
    notEmpty: { errorMessage: 'El puesto es obligatorio' }
  }
};

// 2. ESQUEMA DINÁMICO PARA PATCH
export const patchEmpleadoValidation: Schema = Object.fromEntries(
  Object.entries(empleadoValidation).map(([key, value]) => [
    key,
    { ...value, optional: true }
  ])
);
