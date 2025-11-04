# Scripts del Proyecto

## Crear Usuario Admin

Este directorio contiene scripts administrativos completamente independientes del código principal.

### create-admin.ts

Script para crear el usuario administrador por defecto. Completamente aislado y sin dependencias en el código de negocio.

#### Uso:

```bash
# Con yarn (recomendado)
yarn create-admin

# Con npm
npm run create-admin

# Directamente con ts-node
ts-node scripts/create-admin.ts
```

#### Variables de entorno requeridas:

- `ADMIN_EMAIL`: Email del usuario administrador
- `ADMIN_PASSWORD`: Contraseña del usuario administrador

#### Características:

- ✅ **Completamente independiente**: No depende de ningún service
- ✅ **Script ejecutable**: Solo se ejecuta cuando lo necesitas
- ✅ **Lógica aislada**: Toda la lógica administrativa separada del negocio
- ✅ **Arquitectura limpia**: Separación clara entre scripts y código de aplicación
- ✅ **Fácil mantenimiento**: Un solo lugar para lógica de administración
- ✅ **Profesional**: Sigue principios de responsabilidad única

#### Ejemplo de salida:

```
Initializing NestJS application...
Getting UsersService...
Creating admin user...
Default admin user created: admin@example.com
Admin user initialization completed successfully!
Closing application...
```

Si el usuario ya existe:

```
Initializing NestJS application...
Getting UsersService...
Creating admin user...
Admin user already exists: admin@example.com
Admin user initialization completed successfully!
Closing application...
```
