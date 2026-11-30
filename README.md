# Armonía

App personal para el móvil con dos apartados: **Planificación** (las tareas del día, cada una con su hora, su duración y su prioridad) y **Deporte** (la rutina del gimnasio, lo que se apunta en cada ejercicio y el progreso).

## Dónde se guardan los datos

- Lo que escribes en la app **no está en este código**. El código empieza vacío: no lleva tareas, ejercicios, pesos, zonas ni notas de nadie.
- Los datos se guardan en **Firebase** (de Google), en un espacio que solo se abre con tu correo y tu contraseña. Las reglas de seguridad (`firestore.rules`) impiden que otra cuenta lo lea.
- Se usa el mismo proyecto de Firebase que la app de oposiciones, pero cada app guarda sus datos en un sitio distinto, así que no se mezclan.
- El móvil guarda además una copia para que la app funcione sin internet. Cuando vuelve la conexión, se sincroniza.

## Cómo funciona la contraseña

La contraseña **no está en el código**. Al entrar, la app se la envía a Firebase, que comprueba si es correcta y abre tu espacio. Es la misma cuenta que usas en la app de oposiciones.

## Probarla en el ordenador

```
npm install
npm run dev:pruebas
```

El **modo de pruebas** no pide contraseña y guarda los datos solo en ese navegador. Sirve para probar sin tocar los datos reales.

Con `npm run dev` se abre la versión normal, que sí pide la contraseña.

## Publicarla

Al subir el código a la rama `main` de GitHub, el archivo `.github/workflows/deploy.yml` la publica en GitHub Pages. Antes de subir nada, hay que comprobar que ningún archivo, comentario ni mensaje de commit lleva datos personales.

## Cómo está hecha

React + TypeScript + Vite, como app instalable (PWA). El código está ordenado en capas:

- `src/domain`: la forma de los datos y las fechas.
- `src/application`: las reglas (tareas, rutina, sesiones, progreso).
- `src/infrastructure`: Firebase y el modo de pruebas.
- `src/presentation`: las pantallas.

Los iconos se generan con `npm run icons`.
