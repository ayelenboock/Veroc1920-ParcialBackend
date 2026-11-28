import { rateLimit, ipKeyGenerator } from "express-rate-limit";

//Frena los intentos de adivinar contraseñas. Máximo cinco intentos fallidos cada 15 minutos
const limitarLogin = rateLimit({
    windowMs: 15 * 60 * 1000, //ventana de 15 minutos (en milisegundos)
    limit: 5,  //intentos permitidos dentro de la ventana
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}-${String(req.body?.email ?? "").toLowerCase()}`,
    //Solo cuenta como fallido el 401 (contraseña incorrecta). Un 400 o 403 no es alguien adivinando claves
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
    skipSuccessfulRequests: true,   //los logins correctos no cuentan
    standardHeaders: "draft-8",    // informa en los headers cuántos intentos quedan
    legacyHeaders: false, 
    message: { error: "Demasiados intentos de inicio de sesión. Intente nuevamente en 15 minutos" }
});

export default limitarLogin;