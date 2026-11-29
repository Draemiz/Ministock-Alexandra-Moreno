import { useEffect, useState } from 'react'
import ProductoForm from './components/ProductoForm'
import {
  eliminarProducto,
  observarProductos,
  type ProductoGuardado,
} from './services/ProductoServices'
import './App.css'

export default function App() {
  const [productos, setProductos] = useState<ProductoGuardado[]>([])
  const [editando, setEditando] = useState<ProductoGuardado>()
  const [soloTecnologia, setSoloTecnologia] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [errorConsulta, setErrorConsulta] = useState<Error>()
  const [errorEliminar, setErrorEliminar] = useState('')
  const [eliminando, setEliminando] = useState(false)

  useEffect(() => observarProductos(
    soloTecnologia,
    (resultado) => {
      setProductos(resultado)
      setCargando(false)
    },
    (error) => {
      setErrorConsulta(error)
      setCargando(false)
    },
  ), [soloTecnologia])

  async function borrar(producto: ProductoGuardado) {
    if (eliminando || !window.confirm(`¿Eliminar «${producto.nombre}»?`)) return

    setEliminando(true)
    setErrorEliminar('')
    try {
      await eliminarProducto(producto.id)
      setEditando((actual) => actual?.id === producto.id ? undefined : actual)
    } catch {
      setErrorEliminar('No se pudo eliminar el producto.')
    } finally {
      setEliminando(false)
    }
  }

  return (
    <main className="inventario">
      <header className="inventario-cabecera">
        <h1>MiniStock</h1>
        <p>Sistema de inventario</p>
      </header>
      <ProductoForm
        key={editando?.id ?? 'nuevo'}
        producto={editando}
        cancelar={editando ? () => setEditando(undefined) : undefined}
      />
      <section className="lista-productos" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">Listado de productos</h2>
        <label className="filtro-productos">
          <input
            type="checkbox"
            checked={soloTecnologia}
            onChange={(event) => {
              setCargando(true)
              setErrorConsulta(undefined)
              setSoloTecnologia(event.currentTarget.checked)
            }}
          />
          {' '}Solo Tecnología con stock disponible
        </label>
        {errorEliminar && <p role="alert">{errorEliminar}</p>}
        {errorConsulta && <p role="alert">{errorConsulta.message}</p>}
        {cargando && <p role="status">Cargando productos…</p>}
        {!cargando && !errorConsulta && (
          productos.length === 0 ? <p>No hay productos para mostrar.</p> : (
            <div className="tabla-productos">
              <table aria-labelledby="lista-titulo">
                <thead>
                  <tr>
                    <th scope="col">Nombre</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((producto) => (
                    <tr key={producto.id}>
                      <td>
                        {producto.nombre}
                        <small>{producto.categoria}</small>
                        {producto.proveedor && (
                          <small>{producto.proveedor.nombre} · {producto.proveedor.ciudad}</small>
                        )}
                      </td>
                      <td>{producto.precio}</td>
                      <td>{producto.stock}</td>
                      <td>
                        <div className="acciones-producto">
                          <button type="button" onClick={() => {
                            setEditando(producto)
                            document.getElementById('registro-titulo')?.scrollIntoView()
                          }}>Editar</button>
                          <button type="button" disabled={eliminando} onClick={() => void borrar(producto)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>
    </main>
  )
}
