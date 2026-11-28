import type { PedidoEstado } from '../generated/prisma/enums.js';

//Orden lógico de los estados: a qué estado puede pasar un pedido desde cada uno
//Entregado y Cancelado son finales: desde ahí no se puede cambiar más
export const TRANSICIONES: Record<PedidoEstado, PedidoEstado[]> = {
  Pendiente: ['En_preparacion', 'Cancelado'],
  En_preparacion: ['Despachado', 'Cancelado'],
  Despachado: ['Entregado'],
  Entregado: [],
  Cancelado: []
};

//Un pedido nuevo solo puede empezar en estos estados
export const ESTADOS_INICIALES: PedidoEstado[] = ['Pendiente', 'En_preparacion'];

//Estados en los que la mercadería sigue en el depósito (si se elimina el pedido, el stock vuelve)
export const ESTADOS_EN_DEPOSITO: PedidoEstado[] = ['Pendiente', 'En_preparacion'];

//"En_preparacion" -> "En preparacion", para los mensajes
export const nombreEstado = (estado: string) => estado.replace(/_/g, ' ');