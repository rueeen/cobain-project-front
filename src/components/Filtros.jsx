import { useId } from 'react'

export const opcionesSexo = [
  { valor: 'M', etiqueta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino' },
  { valor: 'Sin dato', etiqueta: 'Sin información' },
]
export const tramos = ['0-14', '15-19', '20-24', '25-29', '30-44', '45-59', '60+', 'Sin dato']

export const filtrosDemograficos = [
  { nombre: 'anio', etiqueta: 'Año', opciones: Array.from(
    { length: new Date().getFullYear() - 1999 }, (_, indice) => new Date().getFullYear() - indice
  ) },
  { nombre: 'sexo', etiqueta: 'Sexo', opciones: opcionesSexo },
  { nombre: 'tramo', etiqueta: 'Tramo etario', opciones: tramos.map(valor => ({
    valor,
    etiqueta: valor === '60+' ? '60 o más' : valor === 'Sin dato' ? 'Sin información' : valor,
  })) },
]

export default function Filtros({ campos, valores, onChange }) {
  const id = useId()
  return <div className="panel filtros" role="group" aria-label="Filtros">
    {campos.map(({ nombre, etiqueta, opciones }) => <div className="campo-filtro" key={nombre}>
      <label htmlFor={`${id}-${nombre}`}>{etiqueta}</label>
      <select id={`${id}-${nombre}`} value={valores[nombre] ?? ''} onChange={e => onChange({ ...valores, [nombre]: e.target.value })}>
        <option value="">Todos</option>
        {opciones.map(opcion => {
          const { valor, etiqueta } = typeof opcion === 'object' ? opcion : { valor: opcion, etiqueta: opcion }
          return <option key={valor} value={valor}>{etiqueta}</option>
        })}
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
  return typeof valor === 'string' && (valor === 'Sin dato' || /^Categoría [A-Z]{1,3}$/u.test(valor)) ? valor : '—'
}
