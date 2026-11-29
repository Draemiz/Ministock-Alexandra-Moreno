import { useState, type SubmitEvent } from 'react'
import { actualizarProducto, registrarProducto, type ProductoGuardado } from '../services/ProductoServices'

interface Props {
  producto?: ProductoGuardado
  cancelar?: () => void
}

export default function ProductoForm({ producto, cancelar }: Props) {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [confirmacion, setConfirmacion] = useState('')

  async function guardar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (guardando) return

    const formulario = event.currentTarget
    const datos = new FormData(formulario)
    const nombre = String(datos.get('nombre') ?? '').trim()
    const categoria = String(datos.get('categoria') ?? '').trim()
    const precio = formulario.querySelector<HTMLInputElement>
    ('#producto-precio')?.valueAsNumber ?? NaN
    const stock = formulario.querySelector<HTMLInputElement>
    ('#producto-stock')?.valueAsNumber ?? NaN

    setError('')
    setConfirmacion('')
    setGuardando(true)

    try {
      const registro = {
        nombre, categoria, precio, stock,
        proveedor: {
          nombre: String(datos.get('proveedorNombre') ?? ''),
          ciudad: String(datos.get('proveedorCiudad') ?? ''),
        },
      }

      if (producto) {
        await actualizarProducto(producto.id, registro)
        setConfirmacion(`Se actualizó «${nombre}».`)
        return
      }

      await registrarProducto(registro)
      formulario.reset()
      setConfirmacion(`Se registró «${nombre}».`)
    } catch (fallo) {
      setError(
        fallo instanceof Error && fallo.name === 'Error'
          ? fallo.message
          : 'No se pudo guardar el producto. Comprueba la conexión y los permisos de Firestore.',
      )
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="registro" aria-labelledby="registro-titulo">
      <h2 id="registro-titulo">{producto ? 'Editar producto' : 'Registrar producto'}</h2>
      <form onSubmit={guardar}>
        <fieldset disabled={guardando} aria-label="Datos del producto">
          <label>
            Nombre
            <input name="nombre" placeholder="Laptop HP"
            defaultValue={producto?.nombre} required />
          </label>
          <label>
            Categoría
            <select name="categoria" defaultValue={producto?.categoria ?? ''} required>
              <option value="" disabled>Selecciona una categoría</option>
              <option>Tecnología</option>
              <option>Hogar</option>
              <option>Oficina</option>
              {producto && !['Tecnología', 'Hogar', 'Oficina'].includes(producto.categoria) && (
                <option>{producto.categoria}</option>
              )}
            </select>
          </label>
          <label>
            Precio
            <input id="producto-precio" name="precio" placeholder="850"
            defaultValue={producto?.precio} type="number" min="0" step="any" required />
          </label>
          <label>
            Stock
            <input id="producto-stock" name="stock" placeholder="10"
            defaultValue={producto?.stock} type="number" min="0" step="1" required />
          </label>
          <label>
            Nombre del proveedor
            <input name="proveedorNombre" placeholder="Distribuidora ABC"
            defaultValue={producto?.proveedor?.nombre} />
          </label>
          <label>
            Ciudad del proveedor
            <input name="proveedorCiudad" placeholder="Quito"
            defaultValue={producto?.proveedor?.ciudad} />
          </label>
          <small>El proveedor es opcional. Si lo indicas, completa ambos campos.</small>
          <button type="submit">{guardando ? 'Guardando…' : 'Guardar producto'}</button>
          {cancelar && <button type="button" onClick={cancelar}>Volver al registro</button>}
        </fieldset>
      </form>
      {error && <p className="registro-error" role="alert">{error}</p>}
      <p className="registro-confirmacion" role="status">{confirmacion}</p>
    </section>
  )
}
