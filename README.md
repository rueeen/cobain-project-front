# Observatorio de Prevención — Arica

Frontend en React y Vite para consultar indicadores de prevención del suicidio en Arica, Chile.

## Desarrollo local

Usa Node.js 24 (ver `.nvmrc`). Ejecuta desde la raíz del proyecto.

```sh
npm install
cp .env.example .env
npm run dev
```

Ajusta `VITE_API_URL` en `.env` para apuntar al backend. La URL debe incluir el prefijo `/api` una sola vez. Vuelve a iniciar Vite si cambias la variable. Para reproducir la instalación con el lockfile, usa `npm ci`.

## Netlify

- Comando de compilación `npm run build`.
- Carpeta de publicación `dist`.
- Define `VITE_API_URL` en las variables de entorno de Netlify con la URL HTTPS de PythonAnywhere, incluido `/api`. Vite incorpora el valor durante la compilación.
- En Django, permite por CORS el origen de Netlify y, para desarrollo, el origen de Vite. La regla en `public/_redirects` permite abrir directamente las rutas de React Router.

## Contrato de la API

Estas son las formas que espera el frontend. Confírmalas con los serializers y filtros del backend antes del despliegue.

| Ruta relativa a `/api` | Respuesta o entrada esperada |
| --- | --- |
| `/token/` | POST con `username` y `password`. Devuelve `access` y `refresh`. Los access tokens iniciales y renovados deben incluir `is_staff` booleano. |
| `/token/refresh/` | POST con `refresh`. Devuelve `access` y, si hay rotación, `refresh`. |
| `/resumen/` | Objeto con `casos_registrados`, `articulos_analizados`, `ultimo_pipeline` como cadena o nulo y `consultas_serper_mes`. |
| `/estadisticas/` | Objeto con listas `por_anio` (`anio, prensa, deis`), `por_tramo` (`tramo, masculino, femenino, sin_informacion`), `por_categoria` (`categoria_alias, total`) y `por_medio` (`medio, notas, porcentaje_oms`). El porcentaje va de 0 a 100. |
| `/casos/` | Lista de `codigo, anio, mes, sexo, edad, tramo, sector, categoria_alias, numero_fuentes, confianza`. |
| `/articulos/` | Lista de `id, medio, fecha, titulo, url, tipo_nota, cumple_oms, incluye_linea_ayuda, estado`. Los dos indicadores son booleanos. |
| `/medios/` | GET devuelve una lista. POST recibe `nombre, url, activo` y devuelve el medio creado con `id`. |
| `/medios/{id}/` | PATCH recibe `activo` y devuelve los campos actualizados. |
| `/pipeline/ejecutar/` | POST devuelve los contadores disponibles de `medios_procesados, articulos_encontrados, articulos_analizados, casos_registrados, consultas_serper`. |
| `/exportar/excel/` | GET descarga el archivo XLSX con las hojas Casos, Artículos y Estadísticas. |

Los listados se esperan como arrays completos, sin paginación. Los filtros viajan como parámetros de consulta. Estadísticas y casos usan `anio, sexo, tramo`; casos también usa `sector`. Artículos usa `estado, medio`. Los valores de sexo y tramo se definen en `src/components/Filtros.jsx` y deben coincidir con los aceptados por Django. Las opciones de sector, estado y medio provienen del listado sin filtros.

El backend debe comprobar los permisos de staff para medios y pipeline. Debe entregar datos anonimizados, títulos aptos para mostrar y categorías en formato `Categoría A` o `Categoría AA`. La interfaz valida este formato y omite categorías sin un alias válido. El archivo Excel se descarga directamente, por lo que el backend también debe aplicar la anonimización allí.
