import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Link } from 'react-router-dom';
import { Shield, Home, Volume2, Vibrate, TrendingUp, Clock, AlertCircle } from 'lucide-react';

export default function AdminSecretPanel() {
  const { socket, orders, tableCalls, paidReceipts, waiters, config, menu, tables } = useSocket();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [newPin, setNewPin] = useState(config?.adminPin || '1234');
  
  if (!config) return <div className="p-8">Cargando...</div>;

  const todayOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    const now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
  });

  const totalVentas = paidReceipts.reduce((acc, r) => acc + r.total, 0);
  const activeOrdersCount = orders.filter(o => o.status !== 'closed' && o.status !== 'review').length;
  const delayedOrders = orders.filter(o => o.status === 'prep' && (Date.now() - o.createdAt > 15 * 60 * 1000)).length;

  const handleAssignWaiter = (tableId, waiterId) => {
    const newAssignments = { ...config.tableAssignments, [tableId]: waiterId };
    socket.emit('update_table_assignments', newAssignments);
  };

  const handleUpdatePin = () => {
    if (newPin.length === 4) {
      socket.emit('update_config', { adminPin: newPin });
      alert('PIN actualizado con éxito');
    } else {
      alert('El PIN debe tener 4 dígitos');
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

      <div className="flex gap-2 overflow-x-auto mb-6 p-2">
        <button className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('dashboard')}>Métricas</button>
        <button className={`btn ${activeTab === 'tables' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('tables')}>Asignar Mesas</button>
        <button className={`btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('settings')}>Configuración</button>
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

      {activeTab === 'settings' && (
        <div className="flex-col gap-6">
          <div className="card">
            <h3 className="mb-4 text-primary">Control de Acceso</h3>
            <div className="flex-col gap-2">
               <label className="text-sm font-bold text-secondary">PIN (Caja, Cocina y Admin)</label>
               <div className="flex gap-2">
                 <input 
                   type="text" 
                   value={newPin} 
                   onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                   className="p-2 border rounded"
                   style={{ fontSize: '1.2rem', letterSpacing: '0.2em', width: '100px', textAlign: 'center' }}
                 />
                 <button className="btn btn-primary w-fit px-4" onClick={handleUpdatePin}>Guardar Cambios</button>
               </div>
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
