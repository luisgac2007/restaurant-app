import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Link } from 'react-router-dom';
import { Shield, Home, Volume2, Vibrate, TrendingUp, Clock, AlertCircle, Package } from 'lucide-react';
import InventoryManager from '../components/InventoryManager';

export default function AdminSecretPanel() {
  const { socket, orders, tableCalls, paidReceipts, waiters, config, menu, tables, inventory } = useSocket();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [newAdminPin, setNewAdminPin] = useState(config?.adminPin || '1234');
  const [newKitchenPin, setNewKitchenPin] = useState(config?.kitchenPin || '1111');
  const [newCashierPin, setNewCashierPin] = useState(config?.cashierPin || '2222');
  
  if (!config) return <div className="p-8">Cargando...</div>;

  const lowStockCount = inventory?.filter(i => i.stock < 10)?.length || 0;

  const todayOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    const now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalVentas = paidReceipts.reduce((acc, r) => acc + r.total, 0);
  const activeOrdersCount = orders.filter(o => o.status !== 'closed' && o.status !== 'review').length;
  const delayedOrders = orders.filter(o => o.status === 'prep' && (Date.now() - o.createdAt > 15 * 60 * 1000)).length;

  // Platos más vendidos
  const dishSales = {};
  orders.forEach(o => {
    if (o.status !== 'review') { // Accepted orders
      o.items.forEach(i => {
        dishSales[i.product.name] = (dishSales[i.product.name] || 0) + i.quantity;
      });
    }
  });
  const topDishes = Object.entries(dishSales)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Ventas comparativas por día
  const dailySales = {};
  paidReceipts.forEach(r => {
    const d = new Date(r.timestamp);
    const dateKey = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    dailySales[dateKey] = (dailySales[dateKey] || 0) + r.total;
  });
  const dailyDates = Object.entries(dailySales).sort((a, b) => {
    // Sort logic to order by date strictly (assuming DD/MM/YYYY)
    const [da, ma, ya] = a[0].split('/');
    const [db, mb, yb] = b[0].split('/');
    return new Date(ya, ma - 1, da) - new Date(yb, mb - 1, db);
  });

  const handleAssignWaiter = (tableId, waiterId) => {
    const newAssignments = { ...config.tableAssignments, [tableId]: waiterId };
    socket.emit('update_table_assignments', newAssignments);
  };

  const handleUpdatePin = () => {
    if (newAdminPin.length === 4 && newKitchenPin.length === 4 && newCashierPin.length === 4) {
      socket.emit('update_config', { adminPin: newAdminPin, kitchenPin: newKitchenPin, cashierPin: newCashierPin });
      alert('PINs actualizados con éxito');
    } else {
      alert('Todos los PINs deben tener 4 dígitos');
    }
  };

  const toggleSound = () => {
    socket.emit('update_config', { soundEnabled: !config.soundEnabled });
  };

  const toggleVibration = () => {
    socket.emit('update_config', { vibrationEnabled: !config.vibrationEnabled });
  };

  return (
    <div className="container pb-20">
      <header className="app-header mb-4 flex justify-between items-center bg-gray-900 text-white">
        <div className="flex items-center gap-2">
          <Link to="/" style={{ color: 'var(--text-secondary)' }}>
            <Home size={24} color="var(--primary)" />
          </Link>
          <h1 className="text-xl m-0 flex items-center gap-2"><Shield /> Panel Dueño</h1>
        </div>
      </header>

      <div className="flex gap-2 mb-6 p-2" style={{ flexWrap: 'wrap' }}>
        <button className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: '1 1 auto' }} onClick={() => setActiveTab('dashboard')}>Métricas</button>
        <button className={`btn ${activeTab === 'tables' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: '1 1 auto' }} onClick={() => setActiveTab('tables')}>Asignar Mesas</button>
        <button className={`btn ${activeTab === 'inventory' ? 'btn-primary' : 'btn-outline'}`} style={{ position: 'relative', flex: '1 1 auto' }} onClick={() => setActiveTab('inventory')}>
          Inventario
          {lowStockCount > 0 && <span style={{ position: 'absolute', top: -5, right: -5, background: 'var(--danger)', color: 'white', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '10px' }}>{lowStockCount}</span>}
        </button>
        <button className={`btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: '1 1 auto' }} onClick={() => setActiveTab('settings')}>Configuración</button>
      </div>

      {activeTab === 'dashboard' && (
        <div className="flex-col gap-4">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
             <div className="card shadow-sm flex-col items-center justify-center text-center p-4" style={{ background: '#e6ffe6' }}>
               <TrendingUp size={30} color="var(--success)" className="mb-2"/>
               <span className="text-secondary text-sm">Ventas Confirmadas</span>
               <span className="text-2xl font-bold text-success">${totalVentas}</span>
             </div>
             <div className="card shadow-sm flex-col items-center justify-center text-center p-4" style={{ background: '#fff5e6' }}>
               <Clock size={30} color="var(--warning)" className="mb-2"/>
               <span className="text-secondary text-sm">Pedidos Activos</span>
               <span className="text-2xl font-bold text-warning">{activeOrdersCount}</span>
             </div>
             <div className="card shadow-sm flex-col items-center justify-center text-center p-4" style={{ background: '#ffe6e6', gridColumn: 'span 2' }}>
               <AlertCircle size={30} color="var(--danger)" className="mb-2"/>
               <span className="text-secondary text-sm">Pedidos Atrasados (&gt;15m)</span>
               <span className="text-2xl font-bold text-danger">{delayedOrders}</span>
             </div>
          </div>
          
          <h3 className="mt-6 mb-2">Desglose de Pago</h3>
          <div className="card p-4">
             {Object.entries(paidReceipts.reduce((acc, r) => {
               acc[r.method] = (acc[r.method] || 0) + r.total;
               return acc;
             }, {})).map(([method, total]) => (
               <div key={method} className="flex justify-between items-center mb-2 pb-2" style={{ borderBottom: '1px solid #eee' }}>
                 <span>{method}</span>
                 <span className="font-bold">${total}</span>
               </div>
             ))}
             {paidReceipts.length === 0 && <span className="text-secondary text-sm">No hay pagos registrados aún.</span>}
          </div>

          <h3 className="mt-6 mb-2">Platos Más Vendidos (Top 5)</h3>
          <div className="card p-4">
             {topDishes.length > 0 ? topDishes.map(([dish, qty], idx) => (
               <div key={dish} className="flex justify-between items-center mb-2 pb-2" style={{ borderBottom: '1px solid #eee' }}>
                 <span><span className="text-secondary mr-2">#{idx + 1}</span> {dish}</span>
                 <span className="font-bold text-primary">{qty} uds</span>
               </div>
             )) : <span className="text-secondary text-sm">No hay comandas registradas.</span>}
          </div>

          <h3 className="mt-6 mb-2">Comparativa de Ventas por Día</h3>
          <div className="card p-4">
             {dailyDates.length > 0 ? dailyDates.map(([dateKey, total]) => {
               const maxDaily = Math.max(...dailyDates.map(d => d[1]));
               const pct = Math.max(10, Math.round((total / maxDaily) * 100));
               return (
                 <div key={dateKey} className="mb-4">
                   <div className="flex justify-between text-sm mb-1">
                     <span>{dateKey}</span>
                     <span className="font-bold text-success">${total}</span>
                   </div>
                   <div style={{ width: '100%', height: '12px', background: '#eee', borderRadius: '6px', overflow: 'hidden' }}>
                     <div style={{ width: `${pct}%`, height: '100%', background: 'var(--success)' }}></div>
                   </div>
                 </div>
               )
             }) : <span className="text-secondary text-sm">No hay ventas registradas.</span>}
          </div>
        </div>
      )}

      {activeTab === 'tables' && (
        <div className="flex-col gap-4">
          <h3 className="mb-2">Estado y Asignación de Mesas</h3>
          <p className="text-sm text-secondary mb-4">Un garzón solo recibe notificaciones de las mesas que tiene asignadas.</p>
          
          <div className="card p-0 overflow-hidden shadow-sm">
            {tables.map(t => {
              const assigned = config.tableAssignments?.[t] || '';
              const isActive = orders.some(o => o.tableId === t && o.status !== 'closed');
              return (
                <div key={t} className="flex justify-between items-center p-3" style={{ borderBottom: '1px solid #eee', background: isActive ? '#f0f9ff' : '#fff' }}>
                  <div>
                    <span className="font-bold flex items-center gap-2">Mesa {t} {isActive && <div style={{width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)'}}></div>}</span>
                    <span className="text-xs text-secondary">{isActive ? 'Ocupada' : 'Libre'}</span>
                  </div>
                  <select 
                    value={assigned} 
                    onChange={(e) => handleAssignWaiter(t, e.target.value)}
                    className="p-2 border rounded bg-white text-sm font-bold text-primary"
                  >
                    <option value="">-- Sin Garzón --</option>
                    {waiters?.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <InventoryManager />
      )}

      {activeTab === 'settings' && (
        <div className="flex-col gap-6">
          <div className="card">
            <h3 className="mb-4 text-primary">Control de Acceso</h3>
            <div className="flex-col gap-4">
               <div>
                 <label className="text-sm font-bold text-secondary">PIN Admin</label>
                 <div className="flex gap-2">
                   <input 
                     type="text" 
                     value={newAdminPin} 
                     onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                     className="p-2 border rounded"
                     style={{ fontSize: '1.2rem', letterSpacing: '0.2em', width: '100px', textAlign: 'center' }}
                   />
                 </div>
               </div>
               <div>
                 <label className="text-sm font-bold text-secondary">PIN Cocina</label>
                 <div className="flex gap-2">
                   <input 
                     type="text" 
                     value={newKitchenPin} 
                     onChange={(e) => setNewKitchenPin(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                     className="p-2 border rounded"
                     style={{ fontSize: '1.2rem', letterSpacing: '0.2em', width: '100px', textAlign: 'center' }}
                   />
                 </div>
               </div>
               <div>
                 <label className="text-sm font-bold text-secondary">PIN Caja</label>
                 <div className="flex gap-2">
                   <input 
                     type="text" 
                     value={newCashierPin} 
                     onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                     className="p-2 border rounded"
                     style={{ fontSize: '1.2rem', letterSpacing: '0.2em', width: '100px', textAlign: 'center' }}
                   />
                 </div>
               </div>
               <button className="btn btn-primary w-fit px-4 mt-2" onClick={handleUpdatePin}>Guardar Pines</button>
            </div>
          </div>

          <div className="card flex-col gap-4">
            <h3 className="mb-2 text-primary">Hardware Global</h3>
            
            <div className="flex justify-between items-center" style={{ borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
              <div className="flex items-center gap-2">
                <Volume2 />
                <div>
                  <h4 className="font-bold m-0">Sonido de Alarmas</h4>
                  <p className="text-xs text-secondary mt-1">Aplica a todos los dispositivos Garzón.</p>
                </div>
              </div>
              <button 
                className={`btn ${config.soundEnabled ? 'btn-success' : 'btn-outline'}`} 
                style={{ width: 'auto' }} 
                onClick={toggleSound}
              >
                {config.soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex justify-between items-center pt-2">
              <div className="flex items-center gap-2">
                <Vibrate />
                <div>
                  <h4 className="font-bold m-0">Vibración</h4>
                  <p className="text-xs text-secondary mt-1">Aplica si el dispositivo lo soporta.</p>
                </div>
              </div>
              <button 
                className={`btn ${config.vibrationEnabled ? 'btn-success' : 'btn-outline'}`} 
                style={{ width: 'auto' }} 
                onClick={toggleVibration}
              >
                {config.vibrationEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
