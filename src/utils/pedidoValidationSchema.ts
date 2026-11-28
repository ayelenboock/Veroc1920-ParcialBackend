import type { Schema } from 'express-validator';
import { PedidoEstado, PedidoFormaPago } from '../generated/prisma/enums.js';

//  ESQUEMA BASE uso en POST y PUT
export const pedidoValidation: Schema = {
  id_cliente: {
    isInt: { errorMessage: 'El id_cliente debe ser un número entero' },
    toInt: true
  },
  id_empleado: {
    optional: true, //en el POST, si no es ADMIN, el empleado sale del token
    isInt: { errorMessage: 'El id_empleado debe ser un número entero' },
    toInt: true
  },
  id_compania: {
    isInt: { errorMessage: 'El id_compania debe ser un número entero' },
    toInt: true
  },
  estado: {
    optional: { options: { values: 'falsy' } },
    trim: true,
    isIn: {
      options: [Object.values(PedidoEstado)], 
      errorMessage: 'El estado provisto no es válido'
    }
  },
  // Datos de facturación
  iva: {
    optional: true, // si no viene, la base pone 21
    isIn: { options: [['0', '10.5', '21', '27']], errorMessage: 'El IVA debe ser 0, 10.5, 21 o 27' },
    toFloat: true
  },
  nro_factura: {
    optional: true,
    trim: true,
    matches: { options: [/^\d{4}-\d{8}$/], errorMessage: 'El número de factura debe tener el formato 0001-00000123' }
  },
  forma_pago: {
    optional: true, // si no viene, la base pone Efectivo
    isIn: { options: [Object.values(PedidoFormaPago)], errorMessage: 'La forma de pago no es válida' }
  },
  // Datos del envío (para el seguimiento)
  costo_envio: {
    optional: true,
    isFloat: { options: { min: 0 }, errorMessage: 'El costo de envío debe ser un número mayor o igual a 0' },
    toFloat: true
  },
  peso_kg: {
    optional: true,
    isFloat: { options: { min: 0.01 }, errorMessage: 'El peso debe ser un número mayor a 0' },
    toFloat: true
  },
  observacion: {
    optional: true, // se guarda en el seguimiento cuando cambia el estado
    trim: true,
    isLength: { options: { min: 1, max: 255 }, errorMessage: 'La observación debe tener entre 1 y 255 caracteres' }
  },
  fecha_envio: {
    optional: true,
    isISO8601: { errorMessage: 'La fecha de envío debe tener el formato AAAA-MM-DD' },
    toDate: true
  },

  // Validaciones del contenedor principal "detalles" (Solo requerida en POST)
  detalles: {
    isArray: { options: { min: 1 }, errorMessage: 'El pedido debe tener al menos un producto en "detalles"' },
    custom: {
      options: (value: any[]) => {
        if (!Array.isArray(value)) return false;
        const ids = value.map(item => Number(item?.id_producto));
        if (new Set(ids).size !== ids.length) {
          throw new Error('Hay productos repetidos: suma las cantidades en un solo detalle');
        }
        return true;
      }
    }
  },
  // Validaciones de cada ítem interno dentro del array detalles
  'detalles.*.id_producto': {
    isInt: { errorMessage: 'Cada detalle necesita un id_producto entero' },
    toInt: true
  },
 
  'detalles.*.cantidad': {
    isInt: { options: { min: 1 }, errorMessage: 'Cada detalle necesita una cantidad entera mayor a 0' },
    toInt: true
  }
};

//ESQUEMA PARA PUT: igual al base pero sin los detalles, ya que no se pueden modificar desde el PUT de la cabecera
export const putPedidoValidation: Schema = {
  ...Object.fromEntries(
    Object.entries(pedidoValidation).filter(([key]) => !key.startsWith('detalles'))
  ),
  id_empleado: { ...pedidoValidation.id_empleado, optional: false } //En el PUT sigue siendo obligatorio
}; 

//  ESQUEMA DINÁMICO PARA uso de PATCH
export const patchPedidoValidation: Schema = Object.fromEntries(
  Object.entries(pedidoValidation)
    .filter(([key]) => !key.startsWith('detalles')) // Quitamos los campos de detalles en el PATCH de la cabecera
    .map(([key, value]) => [
      key,
      { ...value, optional: true } // en el PATCH todos los campos son opcionales
    ])
);


//  ESQUEMA PARA AGREGAR UN DETALLE SUELTO (POST /:id/detalles)
export const agregarDetalleValidation: Schema = {
  id_producto: {
    isInt: { errorMessage: 'Se requiere un id_producto entero' },
    toInt: true
  },
  cantidad: {
    isInt: { options: { min: 1 }, errorMessage: 'Se requiere una cantidad entera mayor a 0' },
    toInt: true
  }
};
