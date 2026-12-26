# El equipo desde Yeasy — diseño

**Para qué:** que la sección «El equipo» muestre los barberos y sus fotos tal como están en Yeasy, sin tocar código ni desplegar cuando cambien.

**Qué se hace**
- `GET /api/reservas/equipo?sede=` devuelve `{ equipo: [{ id, nombre, foto }] }`: sin administradores, con la misma caché que `servicios`.
- La sección pinta esos datos por sede. Mientras carga, si falla o si llega vacío, muestra la lista escrita en `brand.ts`. Sin foto (o si la foto no carga), la inicial.

**Fuera de alcance:** el texto de otras secciones, el panel de reserva y el orden manual de barberos.

**Alternativas**
- Consultar en cada visita a través de la función (elegida): siempre al día; la caché limita las llamadas a Yeasy.
- Descargar al compilar: sin llamadas en la visita, pero obliga a desplegar con cada cambio.

**Ojo:** un barbero con puesto de administrador en Yeasy no sale; los nombres salen como estén escritos allí.
