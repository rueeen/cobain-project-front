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
| `/resumen/` | Objeto con `casos`, `articulos_analizados`, `articulos_descartados`, `consultas_serper_mes` y `ultimo_pipeline` (objeto con `id, inicio, fin, estado, resumen` o nulo). |
| `/estadisticas/` | Listas `por_anio` (`anio, prensa, deis`), `por_tramo` (`tramo, cantidad`), `por_sexo` (`sexo, cantidad`), `por_alias` (`alias, cantidad`), `por_tramo_sexo` (`tramo, sexo, cantidad`) y `por_medio` (`medio, medio_id, notas, evaluadas, cumplen, porcentaje_oms`). |
| `/casos/` | Lista de `codigo, anio, mes, sexo, edad, tramo_etario, sector, alias_categoria, n_fuentes, confianza`. La confianza va de 0 a 1. |
| `/articulos/` | Lista de `id, medio, medio_nombre, url, titulo, fecha_publicacion, estado, es_relevante, tipo_nota, cumple_pautas_oms, incluye_linea_ayuda`. `medio` es un ID. |
| `/medios/` | GET devuelve una lista. POST recibe `nombre, dominio, activo` y devuelve el medio creado con `id`. |
| `/medios/{id}/` | PATCH recibe `activo` y devuelve el medio actualizado. |
| `/pipeline/ejecutar/` | POST devuelve `estado` y los contadores `consultas_serper, articulos_nuevos, descargados, analizados, descartados, casos_creados, casos_fusionados, errores_serper, errores_descarga, errores_analisis`. Si responde 503, devuelve `detail`. |
| `/exportar/excel/` | GET descarga el XLSX con las hojas Casos, Articulos, DEIS, Resumen e Instrucciones. |

Los listados se esperan como arrays completos, sin paginación. Estadísticas y casos aceptan los filtros `anio, sexo, tramo`; casos también acepta `sector`. Artículos acepta `estado` y `medio` (ID). Las opciones de medio provienen del listado de artículos sin filtros.

El backend debe comprobar los permisos de staff para medios y pipeline. Debe entregar datos anonimizados, títulos aptos para mostrar y categorías con alias de una a tres letras, como `Categoría A`, o `Sin dato`. La interfaz valida este formato y omite categorías sin un alias válido. El archivo Excel se descarga directamente, por lo que el backend también debe aplicar la anonimización allí.
