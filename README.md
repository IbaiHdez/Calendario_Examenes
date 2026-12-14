# Calendario de exámenes

Calendario de clase con una interfaz liquid glass: superficies translúcidas, contraste legible y controles adaptados a móvil. Next.js + MongoDB Atlas + Better Auth, preparado para Vercel.

- Cada usuario crea su propia cuenta con nombre, correo y contraseña. No hay roles ni cuentas compartidas.
- Cada clase genera un código aleatorio de 12 caracteres.
- Los usuarios se unen a una clase con su código. Todos sus miembros pueden publicar, editar y eliminar exámenes.
- Cada examen muestra el nombre de la persona que lo publicó.
- Las asignaturas son libres: sirve para ESO, Bachillerato, DAW y otros cursos.
- Vista mensual, lista, filtro de asignatura y formulario de examen con fecha, hora y tema.
- Resumen del mes y acceso directo al próximo examen. Los colores de las asignaturas se mantienen aunque cambien los exámenes.
- Acceso por teclado, foco visible, movimiento reducido y alternativa visual para navegadores sin desenfoque. La vista mensual se desplaza horizontalmente en pantallas pequeñas; la lista evita ese desplazamiento.

## Ejecutar en local

Requiere Node.js 22 o superior.

```sh
npm ci
```

Copia `.env.example` a `.env.local` y completa:

```dotenv
MONGODB_URI=mongodb+srv://USUARIO:CONTRASEÑA@HOST/
MONGODB_DB=calendario_examenes
BETTER_AUTH_SECRET=SECRETO_ALEATORIO_DE_AL_MENOS_32_CARACTERES
BETTER_AUTH_URL=http://localhost:3000
```

Genera el secreto con:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

No subas `.env.local`, contraseñas ni cadenas de conexión al repositorio. Si una contraseña de Atlas contiene caracteres especiales, codifícala para usarla en la URI.

También puedes configurar la conexión por campos: `MONGODB_HOST` (solo el dominio del clúster), `MONGODB_USER=calendario_app` y `MONGODB_PASSWORD` (la contraseña tal cual, como secreto). La aplicación construye la conexión y codifica los caracteres especiales. Si existe `MONGODB_PASSWORD`, estos campos tienen prioridad y `MONGODB_URI` no se utiliza.

```sh
npm run dev
```

Abre http://localhost:3000. Sin las variables configuradas, el login muestra «Acceso todavía no disponible» y no simula un acceso.

## MongoDB Atlas

1. Crea un proyecto y un clúster gratuito M0.
2. Crea un usuario de base de datos con acceso `readWrite` únicamente a `calendario_examenes`.
3. Autoriza la IP de desarrollo y las IP de salida del alojamiento en Network Access. Si tu alojamiento requiere una lista más amplia, decide esa configuración conscientemente: no desactives la autenticación ni TLS.
4. En **Connect → Drivers**, copia la conexión y guárdala como `MONGODB_URI`.

La aplicación crea sus colecciones e índices al usarse. MongoDB Atlas ofrece las transacciones que utiliza Better Auth. No hay SQL ni migraciones de Supabase.

## Cuentas y colaboración

Cada persona se registra desde la pantalla de acceso con su nombre, correo y contraseña (mínimo 12 caracteres). No hay roles ni aprobación docente. El nombre se guarda junto al examen al publicarlo y se mantiene aunque otra persona lo edite.

Todos los usuarios pueden crear clases y unirse a otras con su código. Cualquier miembro puede publicar, modificar o eliminar exámenes de las clases a las que pertenece. No se necesita un proveedor de correo; el registro no envía emails automáticamente.

Las clases y membresías existentes se conservan. Quienes ya pertenecían a una clase mantienen el acceso; las demás personas pueden unirse con el código. Las clases antiguas creadas por la cuenta compartida siguen accesibles a esa cuenta como usuario normal y a sus miembros.

## Desplegar en Vercel

1. Sube los archivos de este proyecto a `IbaiHdez/Calendario_Examenes`.
2. Importa el repositorio en Vercel. Framework: **Next.js**. Root Directory: la raíz del repositorio. Build: `npm run build`.
3. Añade las cuatro variables de `.env.example` a Vercel. Las credenciales y el secreto son variables del servidor, sin prefijo `NEXT_PUBLIC_`.
4. Para el proyecto actual, usa `BETTER_AUTH_URL=https://calendario-six-peach.vercel.app` si ese sigue siendo el dominio asignado. Cambia el valor si eliges otro dominio. Sin barra final.
5. Despliega. Al modificar variables después, vuelve a desplegar para aplicarlas.
6. Registra una cuenta desde la web, crea una clase y prueba el acceso colaborativo desde otra cuenta usando su código.

Los despliegues Preview necesitan su propia URL autorizada y, preferiblemente, una base de datos de prueba. No expongas las credenciales de producción a ramas no confiables.

## Seguridad y comprobaciones

```sh
npm run typecheck
npm test
npm run build
npm audit --omit=dev
```

Las pruebas levantan un MongoDB temporal local y comprueban registro, contraseñas cifradas mediante hash, sesiones, cierre de sesión, múltiples clases, códigos únicos, lectura por pertenencia, edición colaborativa, atribución del autor y fechas válidas. No acceden a Atlas.

Better Auth administra las sesiones y limita los intentos de acceso y registro. Los intentos de código de clase se limitan por usuario a 10 por minuto. No se guardan notas de los usuarios.

## Datos de la versión anterior

Este proyecto es independiente del prototipo publicado en Sites. Sus datos no se copian automáticamente desde la base D1 anterior. No se han borrado las clases del prototipo.

## Referencias

- [Better Auth con MongoDB](https://better-auth.com/docs/adapters/mongo)
- [Better Auth con Next.js](https://better-auth.com/docs/integrations/next)
- [MongoDB Atlas](https://www.mongodb.com/docs/atlas/)
- [Next.js en Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
