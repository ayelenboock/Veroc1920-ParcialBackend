import { Rol } from "../generated/prisma/enums.js"

//Grupos de roles que se repiten en las rutas.
//Si cambia un permiso, se cambia acá y no en cada archivo.

export const TODOS: Rol[] = Object.values(Rol); //cualquier usuario logueado
export const SOLO_ADMIN: Rol[] = [Rol.ADMIN];
export const GESTION: Rol[] = [Rol.ADMIN, Rol.ADMINISTRATIVO]; //admnistración
export const VENTAS: Rol[] = [Rol.ADMIN, Rol.VENDEDOR, Rol.CAJERO]// quienes toman pedidos
export const ATENCION_CLIENTES: Rol[] = [Rol.ADMIN, Rol.ADMINISTRATIVO, Rol.VENDEDOR, Rol.CAJERO];
export const LOGISTICA: Rol[] = [Rol.ADMIN, Rol.ADMINISTRATIVO, Rol.DEPOSITO, Rol.REPARTIDOR]; //cambian el estado del pedido.