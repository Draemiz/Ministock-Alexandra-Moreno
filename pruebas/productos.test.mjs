import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { mock, test } from 'node:test'
import productos from './productos.json' with { type: 'json' }

const firestore = {
  collection: mock.fn((_db, nombre) => nombre),
  doc: mock.fn((coleccion, id) => ({ coleccion, id })),
  addDoc: mock.fn(async () => ({ id: 'id-automatico' })),
  updateDoc: mock.fn(async () => {}),
  deleteDoc: mock.fn(async () => {}),
  deleteField: mock.fn(() => Symbol('campo eliminado')),
  where: mock.fn((...args) => args),
  orderBy: mock.fn((...args) => args),
  query: mock.fn((coleccion, ...condiciones) => ({ coleccion, condiciones })),
  onSnapshot: mock.fn(),
  getDocs: mock.fn(),
  getCountFromServer: mock.fn(),
  limit: mock.fn((cantidad) => ({ limite: cantidad })),
  startAfter: mock.fn((documento) => ({ despues: documento })),
}

mock.module('firebase/firestore', { namedExports: firestore })
const firebase = new URL('../src/firebase.ts', import.meta.url)
mock.module(firebase.href, { namedExports: { db: {} } })

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../firebase' && context.parentURL?.endsWith('/ProductoServices.ts')) {
      return nextResolve(firebase.href, context)
    }
    return nextResolve(specifier, context)
  },
})
const servicio = await import('../src/services/ProductoServices.ts')
hooks.deregister()

test('registra los 12 productos con sus datos y delega los IDs a Firestore', async () => {
  assert.equal(productos.length, 12)
  assert.equal(new Set(productos.map(({ nombre }) => nombre)).size, 12)

  for (const producto of productos) {
    await servicio.registrarProducto(producto)
  }

  assert.deepEqual(
    firestore.addDoc.mock.calls.map(({ arguments: args }) => args),
    productos.map((producto) => ['productos', producto]),
  )
})

test('rechaza el nombre vacío, los números inválidos y el proveedor incompleto', async () => {
  firestore.addDoc.mock.resetCalls()
  const producto = productos[0]
  await assert.rejects(servicio.registrarProducto({ ...producto, nombre: ' ' }), /nombre/)
  await assert.rejects(servicio.registrarProducto({ ...producto, precio: -1 }), /precio/)
  await assert.rejects(servicio.registrarProducto({ ...producto, stock: -1 }), /stock/)
  await assert.rejects(servicio.registrarProducto({ ...producto, stock: 1.5 }), /stock/)
  await assert.rejects(servicio.registrarProducto({
    ...producto, proveedor: { nombre: 'Proveedor', ciudad: '' },
  }), /proveedor/)
  assert.equal(firestore.addDoc.mock.callCount(), 0)
})

test('actualiza el documento existente y conserva el mapa del proveedor', async () => {
  const producto = { ...productos[0], precio: 800, stock: 12 }
  await servicio.actualizarProducto('laptop', producto)
  assert.deepEqual(firestore.updateDoc.mock.calls[0].arguments, [
    { coleccion: 'productos', id: 'laptop' }, producto,
  ])
})

test('elimina por ID del documento', async () => {
  await servicio.eliminarProducto('monitor')
  assert.deepEqual(firestore.deleteDoc.mock.calls[0].arguments, [
    { coleccion: 'productos', id: 'monitor' },
  ])
})

test('consulta en tiempo real, aplica el filtro en Firestore y devuelve la cancelación', () => {
  const cancelar = mock.fn()
  firestore.onSnapshot.mock.mockImplementation(() => cancelar)
  const recibir = mock.fn()
  const informarError = mock.fn()
  assert.equal(servicio.observarProductos(false, recibir, informarError), cancelar)
  const [coleccion, emitir, reportar] = firestore.onSnapshot.mock.calls[0].arguments
  assert.equal(coleccion, 'productos')
  assert.equal(reportar, informarError)
  emitir({ docs: [{ id: 'laptop', data: () => productos[0] }] })
  emitir({ docs: [{ id: 'laptop', data: () => ({ ...productos[0], stock: 12 }) }] })
  assert.deepEqual(recibir.mock.calls[0].arguments[0], [{ ...productos[0], id: 'laptop' }])
  assert.equal(recibir.mock.calls[1].arguments[0][0].stock, 12)

  servicio.observarProductos(true, recibir, informarError)
  assert.deepEqual(firestore.onSnapshot.mock.calls[1].arguments[0], {
    coleccion: 'productos',
    condiciones: [['categoria', '==', 'Tecnología'], ['stock', '>', 0], ['stock', 'asc']],
  })
})

test('pagina de cinco en cinco usando el último documento como cursor', async () => {
  const docs = productos.map((producto, index) => ({ id: String(index), data: () => producto }))
  firestore.getCountFromServer.mock.mockImplementation(async () => ({ data: () => ({ count: 12 }) }))
  firestore.getDocs.mock.mockImplementation(async ({ condiciones }) => {
    const cursor = condiciones.find((item) => 'despues' in item)?.despues
    const inicio = cursor ? docs.indexOf(cursor) + 1 : 0
    const limite = condiciones.find((item) => 'limite' in item).limite
    return { docs: docs.slice(inicio, inicio + limite) }
  })

  const primera = await servicio.consultarPaginaProductos()
  const segunda = await servicio.consultarPaginaProductos(primera.cursorSiguiente)
  const tercera = await servicio.consultarPaginaProductos(segunda.cursorSiguiente)
  assert.deepEqual([primera, segunda, tercera].map((pagina) => pagina.productos.length), [5, 5, 2])
  assert.equal(primera.total, 12)
  assert.equal(segunda.productos[0].id, '5')
  assert.equal(tercera.productos[0].id, '10')
  assert.deepEqual(firestore.orderBy.mock.calls.at(-1).arguments, ['nombre', 'asc'])
})
