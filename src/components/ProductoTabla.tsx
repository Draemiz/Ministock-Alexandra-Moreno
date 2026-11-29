
import type { ProductoGuardado } from '../services/ProductoServices'

interface Props {
  productos: ProductoGuardado[]
  eliminando: boolean
  onEditar: (producto: ProductoGuardado) => void
  onEliminar: (producto: ProductoGuardado) => void
}

export default function ProductoTabla({
  productos,
  eliminando,
  onEditar,
  onEliminar,
}: Props) {

  if (productos.length === 0) {
    return <p>No hay productos para mostrar.</p>
  }

  return (
    <div className="tabla-productos">
      <table aria-labelledby="lista-titulo">

        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Categoría</th>
            <th scope="col">Precio</th>
            <th scope="col">Stock</th>
            <th scope="col">Proveedor</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {productos.map((producto) => (
            <tr key={producto.id}>

              <td>{producto.nombre}</td>

              <td>{producto.categoria}</td>

              <td>${producto.precio.toFixed(2)}</td>

              <td>{producto.stock}</td>

              <td>
                {producto.proveedor?.nombre || 'Sin proveedor'}
                <small>
                  {producto.proveedor?.ciudad}
                </small>
              </td>

              <td>
                <div className="acciones-producto">

                  <button
                    type="button"
                    onClick={() => onEditar(producto)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    disabled={eliminando}
                    onClick={() => onEliminar(producto)}
                  >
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
}
