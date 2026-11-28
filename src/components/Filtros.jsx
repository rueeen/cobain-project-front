import { useId } from 'react'

export const filtrosDemograficos = [
  { nombre: 'anio', etiqueta: 'Año', opciones: Array.from(
    { length: new Date().getFullYear() - 1999 }, (_, indice) => new Date().getFullYear() - indice
  ) },
  { nombre: 'sexo', etiqueta: 'Sexo', opciones: ['Masculino', 'Femenino', 'Sin información'] },
  { nombre: 'tramo', etiqueta: 'Tramo etario', opciones: ['0–14', '15–19', '20–29', '30–44', '45–59', '60 o más', 'Sin información'] },
]

export default function Filtros({ campos, valores, onChange }) {
  const id = useId()
  return <div className="panel filtros" role="group" aria-label="Filtros">
    {campos.map(({ nombre, etiqueta, opciones }) => <div className="campo-filtro" key={nombre}>
      <label htmlFor={`${id}-${nombre}`}>{etiqueta}</label>
      <select id={`${id}-${nombre}`} value={valores[nombre] ?? ''} onChange={e => onChange({ ...valores, [nombre]: e.target.value })}>
        <option value="">Todos</option>
        {opciones.map(opcion => <option key={opcion} value={opcion}>{opcion}</option>)}
      </select>
    </div>)}
    <button type="button" className="secundario" onClick={() => onChange({})}>Limpiar filtros</button>
  </div>
}

export function parametros(valores) {
  return Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor !== ''))
}

// Se admite únicamente el formato de alias acordado con la API.
export function aliasCategoria(valor) {
  return typeof valor === 'string' && /^Categoría [A-Z]{1,2}$/u.test(valor) ? valor : '—'
}
