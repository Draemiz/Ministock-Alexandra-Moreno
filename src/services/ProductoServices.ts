import { addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, orderBy, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase'
import type { Producto } from '../types/Producto'

export type DatosRegistro = Omit<Producto, 'id'>

function validarProducto(datos: DatosRegistro) {
  const nombre = datos.nombre.trim()
  const categoria = datos.categoria.trim()

  if (!nombre || !categoria) {
    throw new Error('Completa el nombre y la categoría.')
  }

  if (!Number.isFinite(datos.precio) || datos.precio < 0) {
    throw new Error('Ingresa un precio válido mayor o igual a cero.')
  }

  if (!Number.isSafeInteger(datos.stock) || datos.stock < 0) {
    throw new Error('Ingresa un stock entero mayor o igual a cero.')
  }

  const proveedor = {
    nombre: datos.proveedor?.nombre.trim() ?? '',
    ciudad: datos.proveedor?.ciudad.trim() ?? '',
  }

  if (Boolean(proveedor.nombre) !== Boolean(proveedor.ciudad)) {
    throw new Error('Completa el nombre y la ciudad del proveedor.')
  }

  return {
    nombre,
    categoria,
    precio: datos.precio,
    stock: datos.stock,
    ...(proveedor.nombre ? { proveedor } : {}),
  }
}

const productos = collection(db, 'productos')

export async function registrarProducto(datos: DatosRegistro) {
  return addDoc(productos, validarProducto(datos))
}

export async function actualizarProducto(id: string, datos: DatosRegistro) {
  const producto = validarProducto(datos)
  await updateDoc(doc(productos, id), {
    ...producto,
    proveedor: producto.proveedor ?? deleteField(),
  })
}

export function eliminarProducto(id: string) {
  return deleteDoc(doc(productos, id))
}

export type ProductoGuardado = Producto & { id: string }

export function observarProductos(
  soloTecnologia: boolean,
  recibir: (productos: ProductoGuardado[]) => void,
  informarError: (error: Error) => void,
) {
  const consulta = soloTecnologia
    ? query(productos, where('categoria', '==', 'Tecnología'), where('stock', '>', 0), orderBy('stock', 'asc'))
    : productos

  return onSnapshot(
    consulta,
    (resultado) => recibir(resultado.docs.map((documento) => ({
      ...(documento.data() as Producto),
      id: documento.id,
    }))),
    informarError,
  )
}
