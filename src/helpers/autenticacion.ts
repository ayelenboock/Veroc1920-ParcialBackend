import "dotenv/config";
import type { Request, Response, NextFunction } from "express";
import jsonwebtoken from "jsonwebtoken";
import type { Rol } from "../generated/prisma/enums.js";

//Lo que se guarda dentro del token (no va la contraseña ni los datos sensibles)
export type UsuarioToken = { id: number; email: string; rol: Rol};

//Le avisamos a typescript que req puede tener la propiedad "usuario", así no hace falta
//escribir (req as any).usuario
declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioToken;
    }
  }
}

//Si falta la clave secreta, la API no va a funcionar (mejor fallar al inicio que en cada login)
const SECRETO = process.env.JWT_TOKEN_SECRET;
if (!SECRETO) {
  throw new Error("Falta la variable JWT_TOKEN_SECRET en el archivo .env");
}

//Crea un token firmado que vence en una hora:
export function generarToken(id: number, email: string, rol: Rol) {
  return jsonwebtoken.sign({ id, email, rol }, SECRETO!, { expiresIn: "1h" });
}

//Autenticación. Verifica que llegue un token válido
export function verificarToken(req: Request, res: Response, next: NextFunction) {
  const [tipo, token] = (req.header("Authorization") ?? "").split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  try {
    req.usuario = jsonwebtoken.verify(token, SECRETO!) as UsuarioToken;
    next();    
  } catch (err) {
    const mensaje = err instanceof jsonwebtoken.TokenExpiredError ? "Token vencido" : "Token no válido";
    res.status(401).json({ error: mensaje });
  }
}

//Autorización: ¿qué podés hacer? Deja pasar solo a los roles indicados
//Uso: autorizar('ADMIN', 'ADMINISTRATIVO')
export const autorizar = (...rolesPermitidos: Rol[]) => (
  req: Request, res: Response, next: NextFunction) => {
    if (!req.usuario) {
      return res.status(401).json({ error: "Token requerido" });      
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ error: "No tiene permisos para realizar esta acción" });
    }
    next();
  };
