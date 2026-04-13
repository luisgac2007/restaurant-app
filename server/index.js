const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Permitir todo para el MVP en BYOD local
    methods: ["GET", "POST"]
  }
});

// === STATE EN MEMORIA (Mock DB) ===
const menu = [
  { id: 'md1', name: 'Menú Ejecutivo', category: 'Menú del Día', price: 9500, description: 'Consomé y pastel de choclo más bebida.', image: '/img/burger.jpg' },
  { id: 'md2', name: 'Menú Estándar', category: 'Menú del Día', price: 8000, description: 'Puré con escalopa de pollo apanado + ensalada surtida.', image: '/img/burger.jpg' },
  { id: 'jl0', name: 'Tabla de carnes', category: 'Tablas', price: 15500, description: 'Exquisita selección de carnes para compartir.', image: '/img/burger.jpg' },
  { id: 'jl1', name: 'Lomo Vacuno a lo pobre', category: 'Carnes', price: 12500, description: 'Lomo jugoso con papas fritas, cebolla y huevo frito.', image: '/img/burger.jpg' },
  { id: 'jl2', name: 'Filete de pollo', category: 'Carnes', price: 9500, description: 'Tierno filete de pechuga de pollo a la plancha.', image: '/img/burger.jpg' },
  { id: 'jl3', name: 'Escalopa kaiser', category: 'Carnes', price: 11000, description: 'Crujiente escalopa rellena acompañada de su agregado tradicional.', image: '/img/burger.jpg' },
  { id: 'jl4', name: 'Cazuela de vacuno', category: 'Carnes', price: 7500, description: 'Tradicional cazuela chilena con carne, papa, zapallo y choclo.', image: '/img/burger.jpg' },
  { id: 'jl5', name: 'Salmon frito o a la plancha', category: 'Comida del Mar', price: 13500, description: 'Exquisito salmón fresco preparado a tu gusto.', image: '/img/burger.jpg' },
  { id: 'jl6', name: 'Reineta frita con ensalada', category: 'Comida del Mar', price: 9500, description: 'Clásica reineta frita en fino batido acompañada de ensalada fresca.', image: '/img/burger.jpg' },
  { id: 'jl7', name: 'Machas a la parmesana', category: 'Comida del Mar', price: 12000, description: 'Frescas machas horneadas con queso parmesano y un toque de vino blanco.', image: '/img/burger.jpg' },
  { id: 'jl8', name: 'Ensalada J.L.', category: 'Ensaladas', price: 6500, description: 'La ensalada especial de la casa con los mejores y más frescos ingredientes de la zona.', image: '/img/burger.jpg' },
  { id: 'jl9', name: 'Chorrillana', category: 'Para Compartir', price: 16000, description: 'Papas fritas, carne picada, cebolla y huevo frito, ideal para invitar a los amigos.', image: '/img/fries.jpg' },
  { id: 'p4', name: 'Bebida Lata', category: 'Bebestibles', price: 2000, description: 'Coca-Cola, Fanta, Sprite 350ml.', image: '/img/soda.jpg' }
];

const tables = ['1', '2', '3', '4', '5'];

// Un pedido tiene la estructura:
// { id, tableId, items: [{product, quantity, comments}], status, createdAt, updatedAt }
// Status: 'review' (solicitado, el garzón lo ve), 'prep' (en cocina), 'ready' (listo, para garzón), 'delivered' (entregado, caja)
let orders = [];
// Alertas: { tableId, type: 'waiter' | 'bill', timestamp }
let tableCalls = [];
// Historial de pagos
let paidReceipts = [];
let globalConfig = { 
  soundEnabled: true, 
  vibrationEnabled: true,
  adminPin: '1234',
  kitchenPin: '1111',
  cashierPin: '2222',
  tableAssignments: {
    '1': 'w1', '2': 'w2', '3': 'w1', '4': 'w2', '5': 'w3'
  }
};

let inventory = [
  { id: 'inv1', name: 'Huevos', stock: 50 },
  { id: 'inv2', name: 'Porción Lomo', stock: 30 },
  { id: 'inv3', name: 'Zapallo', stock: 20 },
  { id: 'inv4', name: 'Choclo', stock: 25 },
  { id: 'inv5', name: 'Papa', stock: 60 },
  { id: 'inv6', name: 'Porción Pollo', stock: 40 },
  { id: 'inv7', name: 'Cebolla', stock: 80 },
  { id: 'inv8', name: 'Salmón', stock: 15 },
  { id: 'inv9', name: 'Reineta', stock: 20 },
  { id: 'inv10', name: 'Machas', stock: 45 },
  { id: 'inv11', name: 'Queso Parmesano', stock: 30 },
  { id: 'inv12', name: 'Lechuga', stock: 15 },
  { id: 'inv13', name: 'Tomate', stock: 25 },
  { id: 'inv14', name: 'Papas Fritas', stock: 100 },
  { id: 'inv15', name: 'Carne Picada', stock: 35 },
  { id: 'inv16', name: 'Vino Blanco', stock: 12 },
  { id: 'inv17', name: 'Aceite', stock: 10 },
  { id: 'inv18', name: 'Sal', stock: 50 },
  { id: 'inv19', name: 'Limón', stock: 40 },
  { id: 'inv20', name: 'Ajo', stock: 30 },
  { id: 'inv21', name: 'Cilantro', stock: 20 },
  { id: 'inv22', name: 'Pan', stock: 80 },
  { id: 'inv23', name: 'Mantequilla', stock: 20 },
  { id: 'inv24', name: 'Café', stock: 50 },
  { id: 'inv25', name: 'Té', stock: 50 },
  { id: 'inv26', name: 'Azúcar', stock: 40 },
  { id: 'inv27', name: 'Leche', stock: 20 },
  { id: 'inv28', name: 'Bebida Lata', stock: 100 },
  { id: 'inv29', name: 'Jugo Natural', stock: 30 },
  { id: 'inv30', name: 'Agua Mineral', stock: 40 },
  { id: 'inv31', name: 'Harina', stock: 15 },
  { id: 'inv32', name: 'Arroz', stock: 25 },
  { id: 'inv33', name: 'Fideos', stock: 20 },
  { id: 'inv34', name: 'Salsa Tomate', stock: 30 },
  { id: 'inv35', name: 'Crema', stock: 15 },
  { id: 'inv36', name: 'Mayonesa', stock: 20 },
  { id: 'inv37', name: 'Ketchup', stock: 20 },
  { id: 'inv38', name: 'Mostaza', stock: 20 },
  { id: 'inv39', name: 'Ají', stock: 15 },
  { id: 'inv40', name: 'Pimienta', stock: 30 }
];

const recipes = {
  'jl1': [{ id: 'inv1', qty: 2 }, { id: 'inv2', qty: 1 }, { id: 'inv7', qty: 1 }, { id: 'inv14', qty: 1 }], // Lomo a lo pobre: 2 Huevos, 1 Lomo, 1 cebolla, 1 papas fritas
  'jl4': [{ id: 'inv3', qty: 1 }, { id: 'inv4', qty: 1 }, { id: 'inv5', qty: 1 }, { id: 'inv2', qty: 1 }], // Cazuela: 1 zapallo, 1 choclo, 1 papa, 1 carne (lomo para simplificar)
  'jl2': [{ id: 'inv6', qty: 1 }], // Filete de pollo
  'jl9': [{ id: 'inv14', qty: 2 }, { id: 'inv15', qty: 2 }, { id: 'inv7', qty: 1 }, { id: 'inv1', qty: 2 }], // Chorrillana
  'p4': [{ id: 'inv28', qty: 1 }] // Bebida lata
};

// Función para descontar inventario
const deductInventoryForOrder = (items) => {
  let changed = false;
  items.forEach(item => {
    const recipe = recipes[item.product.id];
    if (recipe) {
      const multiplier = item.quantity;
      recipe.forEach(ri => {
        const invItem = inventory.find(i => i.id === ri.id);
        if (invItem) {
          invItem.stock -= (ri.qty * multiplier);
          if (invItem.stock < 0) invItem.stock = 0;
          changed = true;
        }
      });
    }
  });
  if (changed) {
    io.emit('inventory_updated', inventory);
  }
};

const waiters = [
  { id: 'w1', name: 'Pedro' },
  { id: 'w2', name: 'Juan' },
  { id: 'w3', name: 'Diego' },
  { id: 'w4', name: 'Ana' },
  { id: 'w5', name: 'Luis' }
];

// Active table lock sessions map: tableId -> socket.id
let activeTableSessions = {};

io.on('connection', (socket) => {
  console.log('Nuevo cliente conectado:', socket.id);

  // Al conectar enviar estado inicial
  socket.emit('initial_data', {
    menu,
    tables,
    orders,
    tableCalls,
    paidReceipts,
    waiters,
    config: globalConfig,
    inventory
  });

  // Evento: Cliente envía solicitud (propuesta de pedido)
  socket.on('request_order', (data) => {
    // data = { tableId, items }
    const newOrder = {
      id: 'ORD-' + Date.now().toString().slice(-6),
      tableId: data.tableId,
      items: data.items,
      status: 'review', // En revisión por el garzón
      createdAt: Date.now()
    };
    
    // Evitar pedidos duplicados absurdos (muy simplificado)
    const existingActive = orders.find(o => o.tableId === data.tableId && o.status === 'review');
    if(existingActive) {
      socket.emit('error_msg', 'Ya hay una solicitud en revisión para esta mesa.');
      return;
    }

    orders.push(newOrder);
    
    // Notificar a todos (el KDS de garzones debe estar escuchando)
    io.emit('order_added', newOrder);
  });

  // Evento: Garzón agrega un pedido directamente (entra en estado 'prep', o 'manual_prep' si es contingencia)
  socket.on('waiter_add_order', (data) => {
    // data = { tableId, items, emergencyMode }
    const newOrder = {
      id: 'ORD-' + Date.now().toString().slice(-6),
      tableId: data.tableId,
      items: data.items,
      status: data.emergencyMode ? 'manual_prep' : 'prep', // Contingencia
      createdAt: Date.now()
    };
    
    deductInventoryForOrder(data.items); // Descontar directamente

    orders.push(newOrder);
    io.emit('order_added', newOrder);
  });

  // Evento: Garzón edita/confirma el pedido
  socket.on('confirm_order', (data) => {
    // data = { orderId, updatedItems (si hubo) }
    const orderIndex = orders.findIndex(o => o.id === data.orderId);
    if(orderIndex !== -1) {
      if(data.updatedItems) {
        orders[orderIndex].items = data.updatedItems;
      }
      
      // Si el pedido es nuevo y no ha sido descontado (lo asumo porque pasa a 'prep')
      if (orders[orderIndex].status === 'review') {
        deductInventoryForOrder(orders[orderIndex].items);
      }

      orders[orderIndex].status = 'prep'; // Va a cocina
      orders[orderIndex].updatedAt = Date.now();
      
      io.emit('order_updated', orders[orderIndex]);
    }
  });

  // Evento: Cocina cambia estado (prep -> ready) o Garzón (ready -> delivered)
  socket.on('update_order_status', (data) => {
    // data = { orderId, newStatus }
    const orderIndex = orders.findIndex(o => o.id === data.orderId);
    if(orderIndex !== -1) {
      orders[orderIndex].status = data.newStatus;
      orders[orderIndex].updatedAt = Date.now();
      
      io.emit('order_updated', orders[orderIndex]);
    }
  });
  
  socket.on('close_table', (data) => {
    // data = { tableId, total, method, tip } - Para caja
    
    let finalTotal = data.total;
    let finalTip = data.tip || 0;
    let finalMethod = data.method || 'Garzón (Atención directa)';

    if (finalTotal === undefined) {
      finalTotal = 0;
      const tableOrders = orders.filter(o => o.tableId === data.tableId && o.status !== 'closed' && o.status !== 'review');
      tableOrders.forEach(o => {
        o.items.forEach(i => {
           finalTotal += i.product.price * i.quantity;
        });
      });
    }

    if (finalTotal > 0 || data.total !== undefined) {
      paidReceipts.push({
        id: 'REC-' + Date.now().toString().slice(-6),
        tableId: data.tableId,
        total: finalTotal,
        tip: finalTip,
        method: finalMethod,
        timestamp: Date.now()
      });
      io.emit('receipts_updated', paidReceipts);
      
      // Emitir aviso de pago verde a todos
      io.emit('payment_success', { tableId: data.tableId, amount: finalTotal, method: finalMethod });
    }

    // Al cerrar la mesa, liberar el candado
    delete activeTableSessions[data.tableId];

    orders = orders.map(o => {
      if(o.tableId === data.tableId && o.status === 'delivered') {
        return { ...o, status: 'closed' }
      }
      return o;
    });
    // Limpiar alertas de esa mesa
    tableCalls = tableCalls.filter(c => c.tableId !== data.tableId);
    io.emit('table_closed', data.tableId);
    io.emit('calls_updated', tableCalls);
  });

  // --- ADMIN CONFIG ---
  socket.on('update_config', (newConfig) => {
    globalConfig = { ...globalConfig, ...newConfig };
    io.emit('config_updated', globalConfig);
  });

  socket.on('update_table_assignments', (newAssignments) => {
    globalConfig.tableAssignments = { ...globalConfig.tableAssignments, ...newAssignments };
    io.emit('config_updated', globalConfig);
  });

  socket.on('update_inventory', (newInventory) => {
    inventory = newInventory;
    io.emit('inventory_updated', inventory);
  });

  // --- NUEVOS EVENTOS ---
  socket.on('call_waiter', (data) => {
    // data = { tableId }
    if (!tableCalls.some(c => c.tableId === data.tableId && c.type === 'waiter')) {
      tableCalls.push({ tableId: data.tableId, type: 'waiter', timestamp: Date.now() });
      io.emit('calls_updated', tableCalls);
    }
  });

  socket.on('request_bill', (data) => {
    // data = { tableId }
    if (!tableCalls.some(c => c.tableId === data.tableId && c.type === 'bill')) {
      tableCalls.push({ tableId: data.tableId, type: 'bill', timestamp: Date.now() });
      io.emit('calls_updated', tableCalls);
    }
  });

  socket.on('clear_call', (data) => {
    // data = { tableId, type }
    tableCalls = tableCalls.filter(c => !(c.tableId === data.tableId && c.type === data.type));
    io.emit('calls_updated', tableCalls);
  });

  socket.on('claim_table', (data) => {
    // data = { tableId }
    if (activeTableSessions[data.tableId] && activeTableSessions[data.tableId] !== socket.id) {
       socket.emit('table_error', 'Esta mesa ya está en uso por otro dispositivo. Por favor revisa con tus acompañantes.');
    } else {
       activeTableSessions[data.tableId] = socket.id;
       socket.emit('session_accepted');
    }
  });

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id);
    for (let tId in activeTableSessions) {
       if (activeTableSessions[tId] === socket.id) {
          delete activeTableSessions[tId];
       }
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor Socket.IO corriendo en http://0.0.0.0:${PORT}`);
});
