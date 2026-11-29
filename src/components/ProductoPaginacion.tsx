import { useEffect, useState } from 'react'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import { consultarPaginaProductos, TAMANO_PAGINA } from '../services/ProductoServices'

type Resultado = Awaited<ReturnType<typeof consultarPaginaProductos>>

export default function ProductoPaginacion() {
  const [cursores, setCursores] = useState<(QueryDocumentSnapshot | undefined)[]>([undefined])
  const [resultado, setResultado] = useState<Resultado>()
  const [error, setError] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [intento, setIntento] = useState(0)

  const pagina = cursores.length
  const totalPaginas = Math.max(pagina, Math.ceil((resultado?.total ?? 0) / TAMANO_PAGINA))
  const siguiente = resultado?.cursorSiguiente

  useEffect(() => {
    let activa = true
    consultarPaginaProductos(cursores.at(-1)).then(
      (datos) => {
        if (!activa) return
        setResultado(datos)
        setCargando(false)
      },
      () => {
        if (!activa) return
        setError(true)
        setCargando(false)
      },
    )
    return () => { activa = false }
  }, [cursores, intento])

  function prepararConsulta() {
    setCargando(true)
    setError(false)
  }

  return (
    <section className="lista-productos inventario-paginado" aria-labelledby="paginacion-titulo">
      <h2 id="paginacion-titulo">Inventario paginado</h2>
      <p>Máximo {TAMANO_PAGINA} productos por página</p>
      {cargando && <p role="status">Cargando página…</p>}
      {error && (
        <p role="alert">
          No se pudo consultar la página.{' '}
          <button type="button" onClick={() => {
            prepararConsulta()
            setIntento(intento + 1)
          }}>Reintentar</button>
        </p>
      )}
      {!cargando && !error && resultado && (
        resultado.productos.length === 0 ? <p>No hay productos en esta página.</p> : (
          <div className="tabla-productos">
            <table aria-labelledby="paginacion-titulo">
              <thead>
                <tr><th scope="col">N.º</th><th scope="col">Nombre del producto</th></tr>
              </thead>
              <tbody>
                {resultado.productos.map((producto, indice) => (
                  <tr key={producto.id}>
                    <td>{(pagina - 1) * TAMANO_PAGINA + indice + 1}</td>
                    <td>{producto.nombre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
      <nav className="controles-paginacion" aria-label="Páginas del inventario">
        <button type="button" disabled={cargando || pagina === 1} onClick={() => {
          prepararConsulta()
          setCursores(cursores.slice(0, -1))
        }}>Anterior</button>
        <span aria-live="polite">
          Página {pagina}{!cargando && !error && resultado ? ' de ' + totalPaginas : ''}
        </span>
        <button
          type="button"
          disabled={cargando || error || !siguiente || pagina >= totalPaginas}
          onClick={() => {
            prepararConsulta()
            setCursores([...cursores, siguiente])
          }}
        >Siguiente</button>
      </nav>
    </section>
  )
}
