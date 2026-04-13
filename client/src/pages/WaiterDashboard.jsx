import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, AlertCircle, Home, ReceiptText, BellRing, X, Play, WifiOff, ShieldAlert } from 'lucide-react';

export default function WaiterDashboard() {
  const { socket, orders, tableCalls = [], config = { soundEnabled: true, vibrationEnabled: true }, waiters = [], menu = [], tables = [] } = useSocket();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [waiterId, setWaiterId] = useState(null);
  const audioCtxRef = useRef(null);
  
  const [minimizedCalls, setMinimizedCalls] = useState([]);
  const [paymentOverlay, setPaymentOverlay] = useState(null);

  const [orderingForTable, setOrderingForTable] = useState(null);
  const [cart, setCart] = useState([]);

  // Modo Contingencia
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineOrders, setOfflineOrders] = useState([]);
  const [emergencyMode, setEmergencyMode] = useState(false);

  useEffect(() => {
    // Load state from local storage for offline support
    const saved = localStorage.getItem('waiterOfflineOrders');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setOfflineOrders(JSON.parse(saved));

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    // Sync offline orders when back online
    if (!isOffline && socket?.connected && offlineOrders.length > 0) {
       offlineOrders.forEach(orderPayload => {
         socket.emit('waiter_add_order', orderPayload);
       });
       // eslint-disable-next-line react-hooks/set-state-in-effect
       setOfflineOrders([]);
       localStorage.removeItem('waiterOfflineOrders');
       alert(`Se han sincronizado ${offlineOrders.length} pedidos pendientes de cuando estabas sin conexión.`);
    }
  }, [isOffline, socket, offlineOrders]);

  // Filtrado de Mesas
  const assignedTables = Object.keys(config?.tableAssignments || {}).filter(k => config.tableAssignments[k] === waiterId);

  // Unificamos las mesas asignadas que tienen al menos un pedido no cerrado
  const activeTables = [...new Set(orders.filter(o => o.status !== 'closed' && assignedTables.includes(o.tableId)).map(o => o.tableId))].sort((a,b)=>a-b);

  const requests = orders.filter(o => o.status === 'review' && assignedTables.includes(o.tableId));
  const readyOrders = orders.filter(o => o.status === 'ready' && assignedTables.includes(o.tableId));
  
  const billCalls = tableCalls.filter(c => c.type === 'bill' && assignedTables.includes(c.tableId));
  const waiterCalls = tableCalls.filter(c => c.type === 'waiter' && assignedTables.includes(c.tableId));

  const playBeep = () => {
    if (!config.soundEnabled || !audioCtxRef.current) return;
    try {
      const osc = audioCtxRef.current.createOscillator();
      const gainNode = audioCtxRef.current.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtxRef.current.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, audioCtxRef.current.currentTime);
      gainNode.gain.setValueAtTime(0.5, audioCtxRef.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.5);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.5);
    } catch(e) {}
  };

  const triggerVibration = () => {
    if (config.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
  };

  useEffect(() => {
    if (sessionActive && waiterId && (requests.length > 0 || billCalls.length > 0 || waiterCalls.length > 0 || readyOrders.length > 0)) {
      playBeep();
      triggerVibration();
    }
    // eslint-disable-next-line
  }, [requests.length, billCalls.length, waiterCalls.length, readyOrders.length, sessionActive, waiterId]);

  useEffect(() => {
    if (!socket) return;
    const handlePayment = (data) => {
      // Only show payment if it belongs to assigned table
      if (assignedTables.includes(data.tableId)) {
         setPaymentOverlay(data);
         if (sessionActive) {
           playBeep();
           setTimeout(playBeep, 200);
         }
      }
    };
    socket.on('payment_success', handlePayment);
    return () => socket.off('payment_success', handlePayment);
  }, [socket, sessionActive, assignedTables]);

  const startSession = (selectedWaiter) => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    audioCtxRef.current.resume();
    setWaiterId(selectedWaiter);
    setSessionActive(true);
  };

  const confirmOrder = (orderId, items) => {
    socket.emit('confirm_order', { orderId, updatedItems: items });
    setSelectedOrder(null);
  };

  const markDelivered = (orderId) => {
    socket.emit('update_order_status', { orderId, newStatus: 'delivered' });
  };

  const closeTable = (tableId) => {
    if(window.confirm(`¿Seguro que deseas dar por cerrada y pagada a la Mesa ${tableId}?`)) {
      socket.emit('close_table', { tableId });
    }
  };

  const clearCall = (tableId, type) => {
    socket.emit('clear_call', { tableId, type });
  };

  const toggleMinimizeCall = (tableId, type) => {
    const callId = `${tableId}-${type}`;
    if(minimizedCalls.includes(callId)) {
      setMinimizedCalls(prev => prev.filter(id => id !== callId));
    } else {
      setMinimizedCalls(prev => [...prev, callId]);
    }
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1, comments: '' }];
    });
  };

  const removeOneFromCart = (productId) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === productId);
      if (existing) {
        if (existing.quantity > 1) {
          return prev.map((item) => item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item);
        }
        return prev.filter((item) => item.product.id !== productId);
      }
      return prev;
    });
  };

  const sendWaiterOrder = () => {
    if (cart.length === 0 || !orderingForTable) return;
    
    const orderPayload = { tableId: orderingForTable, items: cart, emergencyMode };

    if (isOffline || !socket?.connected) {
      const updatedOffline = [...offlineOrders, orderPayload];
      setOfflineOrders(updatedOffline);
      localStorage.setItem('waiterOfflineOrders', JSON.stringify(updatedOffline));
      alert(`[OFFLINE] Pedido guardado localmente de forma segura. Se enviará en cuanto vuelva la conexión.`);
    } else {
      socket.emit('waiter_add_order', orderPayload);
    }
    setCart([]);
    setOrderingForTable(null);
  };

  if (paymentOverlay) {
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div style={{ background: 'var(--success)', color: 'white', padding: '2rem 1.5rem', borderRadius: '16px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', width: '100%', maxWidth: '400px' }}>
          <CheckCircle2 size={60} style={{ margin: '0 auto 1rem auto' }} />
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem', lineHeight: '1.1' }}>¡PAGO RECIBIDO!</h2>
          <p style={{ fontSize: '1.2rem', fontWeight: 'bold', margin: '0.5rem 0' }}>Mesa {paymentOverlay.tableId} pagó ${paymentOverlay.amount}</p>
          <p style={{ fontSize: '1rem', marginBottom: '2rem', opacity: 0.9 }}>{paymentOverlay.method}</p>
          <button className="btn" style={{ background: 'white', color: 'var(--success)', padding: '0.8rem 2rem', fontSize: '1.1rem', fontWeight: 'bold', border: 'none', borderRadius: '50px', width: '100%' }} onClick={() => setPaymentOverlay(null)}>
            ENTENDIDO
          </button>
        </div>
      </div>
    );
  }

  if (selectedOrder) {
    return (
      <div className="container pb-20">
        <header className="app-header mb-4">
          <h2>Revisar Mesa {selectedOrder.tableId}</h2>
          <button className="text-secondary btn-outline" style={{padding: '0.5rem', width: 'auto'}} onClick={() => setSelectedOrder(null)}>
            Atrás
          </button>
        </header>

        <div className="card flex-col gap-4">
          {selectedOrder.items.map((item, idx) => (
            <div key={idx} style={{ borderBottom: '1px solid var(--bg)', paddingBottom: '1rem' }}>
              <div className="flex justify-between items-center font-bold">
                <span>{item.quantity}x {item.product.name}</span>
              </div>
              <div className="mt-2 text-sm text-secondary">
                <input 
                  type="text" 
                  placeholder="Notas cocina (Sin sal, 3/4...)" 
                  defaultValue={item.comments}
                  style={{ width: '100%', padding: '0.8rem', marginTop: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
                  onChange={(e) => {
                    const newItems = [...selectedOrder.items];
                    newItems[idx].comments = e.target.value;
                    setSelectedOrder({ ...selectedOrder, items: newItems });
                  }}
                />
              </div>
            </div>
          ))}
          
          <button 
            className="btn btn-success mt-4 flex items-center justify-center gap-2" 
            style={{ padding: '1rem', fontSize: '1.2rem' }}
            onClick={() => confirmOrder(selectedOrder.id, selectedOrder.items)}
          >
            <CheckCircle2 size={24} /> CONFIRMAR A COCINA
          </button>
        </div>
      </div>
    );
  }

  if (orderingForTable) {
    const isCartEmpty = cart.length === 0;
    return (
      <div className="container" style={{ paddingBottom: '150px' }}>
        <header className="app-header mb-4">
          <h2>Tomar Pedido {isOffline && <span className="badge" style={{background: '#ffe6e6', color: 'red'}}>OFFLINE</span>}</h2>
          <button className="text-secondary btn-outline" style={{padding: '0.5rem', width: 'auto'}} onClick={() => { setOrderingForTable(null); setCart([]); }}>
            Cancelar
          </button>
        </header>

        {emergencyMode && (
          <div className="p-3 mb-4 rounded bg-red-100 text-red-800 flex items-center gap-2 font-bold shadow-sm" style={{ background: '#ffe6e6', color: 'red', border: '1px solid red' }}>
            <ShieldAlert size={20} /> MODO EMERGENCIA: Este pedido requerirá gestión manual.
          </div>
        )}

        <div className="card mb-4 mt-2" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <label className="font-bold">Mesa Destino:</label>
          <select 
            value={orderingForTable} 
            onChange={(e) => setOrderingForTable(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', fontSize: '1.2rem', background: '#fff', flex: 1 }}
          >
            {assignedTables.length > 0 
              ? assignedTables.map(t => <option key={t} value={t}>Mesa {t}</option>)
              : tables.map(t => <option key={t} value={t}>Mesa {t}</option>)
            }
          </select>
        </div>

        <h3 className="mb-4">Carta</h3>
        <div style={{ display: 'grid', gap: '0.5rem', gridTemplateColumns: '1fr' }}>
          {menu.map((product) => {
             const qty = cart.find(c => c.product.id === product.id)?.quantity || 0;
             return (
             <div key={product.id} className="card flex justify-between items-center" style={{ padding: '0.8rem', borderLeft: product.category === 'Menú del Día' ? '4px solid #FF5722' : 'none', background: qty > 0 ? '#e6f7ff' : '#fff', border: qty > 0 ? '2px solid #0dcaf0' : 'none' }}>
                <div>
                  <h4 className="m-0 text-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: qty > 0 ? 'bold' : 'normal' }}>
                    {product.name}
                  </h4>
                  <span className="text-primary font-bold text-sm">${product.price}</span>
                </div>
                <div className="flex items-center gap-3">
                  {qty > 0 && (
                    <>
                       <button onClick={() => removeOneFromCart(product.id)} style={{ background: '#fff', border: '1px solid #ccc', width: '30px', height: '30px', borderRadius: '50%', fontWeight: 'bold' }}>-</button>
                       <span className="font-bold text-lg" style={{ color: '#0dcaf0' }}>{qty}</span>
                    </>
                  )}
                  <button onClick={() => addToCart(product)} style={{ background: qty > 0 ? '#0dcaf0' : 'var(--primary)', color: 'white', border: 'none', width: '30px', height: '30px', borderRadius: '50%', fontWeight: 'bold' }}>+</button>
                </div>
             </div>
          )})}
        </div>

        {!isCartEmpty && (
          <div className="card shadow-lg" style={{ position: 'fixed', bottom: '5%', left: '1rem', right: '1rem', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#fff', border: '1px solid #eee' }}>
            <div className="flex justify-between items-center font-bold">
              <span>{cart.reduce((acc, c) => acc + c.quantity, 0)} Platos</span>
              <span className="text-primary">${cart.reduce((acc, c) => acc + c.product.price * c.quantity, 0)}</span>
            </div>
            <button className={`btn btn-success ${isOffline ? 'animate-pulse' : ''}`} style={{ padding: '1rem', fontSize: '1.2rem', fontWeight: 'bold', background: isOffline ? 'gray' : 'var(--success)' }} onClick={sendWaiterOrder}>
              {isOffline ? 'GUARDAR OFFLINE' : 'ENVIAR A COCINA'}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!waiterId || !sessionActive) {
    return (
      <div className="container flex-col p-8 gap-4" style={{ height: '80vh' }}>
        <header className="mb-4">
          <h2>Ingreso de Turno</h2>
          <p className="text-secondary text-sm">Selecciona tu usuario para recuperar tus mesas asignadas.</p>
        </header>

        <div className="flex-col gap-3">
          {waiters.map(w => (
            <button 
              key={w.id} 
              className="btn btn-outline" 
              style={{ display: 'flex', justifyContent: 'flex-start', padding: '1.2rem', fontSize: '1.2rem', fontWeight: 'bold' }}
              onClick={() => startSession(w.id)}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const activeAlerts = [...billCalls, ...waiterCalls].filter(c => !minimizedCalls.includes(`${c.tableId}-${c.type}`));
  const pendingAlerts = [...billCalls, ...waiterCalls].filter(c => minimizedCalls.includes(`${c.tableId}-${c.type}`));

  return (
    <>
      <header className="app-header" style={{ position: 'relative' }}>
        <div className="flex items-center gap-2">
          <Link to="/" style={{ color: 'var(--text-secondary)', marginRight: '0.5rem' }}>
            <Home size={24} />
          </Link>
          <div className="flex-col">
             <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Garzón: {waiters.find(w => w.id === waiterId)?.name}</h1>
             {(isOffline || !socket?.connected) && <span className="flex items-center gap-1 text-xs font-bold" style={{color: 'red'}}><WifiOff size={12}/> OFFLINE MODE</span>}
          </div>
        </div>

        <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '50%' }}>
          {pendingAlerts.map(c => (
             <button 
               key={`pend-${c.tableId}-${c.type}`}
               onClick={() => toggleMinimizeCall(c.tableId, c.type)}
               style={{ 
                 background: c.type === 'bill' ? 'var(--danger)' : 'var(--warning)', 
                 color: '#fff', border: 'none', borderRadius: '50%', width: '35px', height: '35px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.2)', fontSize: '0.9rem'
               }}
             >
               M{c.tableId}
             </button>
          ))}
        </div>
      </header>
      
      {offlineOrders.length > 0 && (
         <div className="p-3 bg-red-100 m-4 rounded flex items-center justify-between" style={{ background: '#ffe6e6', border: '1px solid red' }}>
            <span className="font-bold text-danger text-sm">Hay {offlineOrders.length} pedido(s) sin conexión.</span>
         </div>
      )}

      {emergencyMode && (
         <div className="p-3 mx-4 mt-2 rounded bg-red-100 flex items-center justify-between shadow-sm" style={{ background: '#ffcccc', border: '1px solid darkred', color: 'darkred' }}>
            <span className="font-bold text-sm flex items-center gap-2"><ShieldAlert size={16} /> MODO EMERGENCIA AVANZADO ACTIVADO</span>
         </div>
      )}

      <div className="container" style={{ paddingBottom: '100px' }}>
        
        {activeAlerts.length > 0 && (
          <div className="mb-6 flex-col gap-2">
            {activeAlerts.map(c => {
               const isBill = c.type === 'bill';
               return (
                <div key={`alrt-${c.tableId}-${c.type}`} className={`card shadow-lg ${isBill ? 'animate-pulse-red' : ''}`} style={{ border: 'none', background: isBill ? 'var(--danger)' : 'var(--warning)', color: '#fff' }}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold flex items-center gap-2">
                      {isBill ? <ReceiptText /> : <BellRing />} Mesa {c.tableId} {isBill ? 'Pide Cuenta' : 'llama'}
                    </span>
                    <div className="flex gap-2">
                      <button className="btn" style={{ background: 'rgba(0,0,0,0.1)', color: '#fff', width: 'auto', padding: '0.5rem' }} onClick={() => clearCall(c.tableId, c.type)}>
                        <X size={18} />
                      </button>
                      <button className="btn" style={{ background: 'rgba(0,0,0,0.3)', color: '#fff', width: 'auto', padding: '0.5rem', fontWeight: 'bold' }} onClick={() => toggleMinimizeCall(c.tableId, c.type)}>
                        P
                      </button>
                    </div>
                  </div>
                </div>
               )
            })}
          </div>
        )}

        <div className="flex justify-between items-center mb-4">
          <h3 className="text-secondary m-0">Tus Mesas: {assignedTables.length > 0 ? assignedTables.map(t=>`M${t}`).join(', ') : 'Ninguna asignada'}</h3>
          <button className="btn btn-primary" style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.9rem' }} onClick={() => { setOrderingForTable(assignedTables[0] || tables[0]); setCart([]); }}>+ Pedido</button>
        </div>

        {activeTables.length === 0 ? (
          <p className="text-sm text-secondary">Ninguna de tus mesas activas requiere atención en este momento.</p>
        ) : (
          <div className="flex-col gap-4">
            {activeTables.map(tId => {
              const tbOrders = orders.filter(o => o.tableId === tId && o.status !== 'closed');
              const tbReq = tbOrders.filter(o => o.status === 'review');
              const tbReady = tbOrders.filter(o => o.status === 'ready');
              
              let totalPlatos = 0;
              tbOrders.forEach(o => o.items.forEach(i => totalPlatos += i.quantity));

              return (
                <div key={tId} className="card shadow-sm" style={{ borderLeft: (tbReq.length > 0 || tbReady.length > 0) ? '4px solid var(--primary)' : '4px solid #eee' }}>
                  <div className="flex justify-between items-center mb-3">
                    <h2 className="text-xl font-bold">Mesa {tId}</h2>
                    <div className="flex items-center gap-2">
                       <span className="text-sm text-secondary">{totalPlatos} Platos</span>
                    </div>
                  </div>
                  
                  {tbReq.length > 0 && (
                    <div className="mb-3">
                      {tbReq.map(o => (
                        <button key={o.id} className="btn w-full mb-2 animate-pulse text-white" style={{ background: '#0dcaf0', border: 'none', fontWeight: 'bold' }} onClick={() => setSelectedOrder(o)}>
                          <AlertCircle size={16}/> REVISAR SOLICITUD ({o.items.length})
                        </button>
                      ))}
                    </div>
                  )}

                  {tbReady.length > 0 && (
                    <div className="mb-2">
                       {tbReady.map(o => (
                        <button key={o.id} className="btn btn-success w-full mb-2" onClick={() => markDelivered(o.id)}>
                          <CheckCircle2 size={16}/> Entregar Pedido
                        </button>
                      ))}
                    </div>
                  )}

                  {tbReq.length === 0 && tbReady.length === 0 && (
                    <div className="flex-col gap-2 mt-2">
                       <p className="text-xs text-secondary italic mb-2" style={{ color: tbOrders.some(o => o.status === 'prep') ? 'var(--warning)' : 'var(--success)' }}>
                         {tbOrders.some(o => o.status === 'prep') ? '⏳ Cocinando...' : '🍽️ Comiendo.'}
                       </p>
                       <button className="btn btn-outline text-secondary" style={{ padding: '0.4rem', fontSize: '0.8rem' }} onClick={() => closeTable(tId)}>
                         Cerrar Mesa Totalmente
                       </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 pt-4" style={{borderTop: '1px solid #eee'}}>
           <label className="flex items-center gap-2 text-sm text-secondary cursor-pointer">
              <input type="checkbox" checked={emergencyMode} onChange={e => setEmergencyMode(e.target.checked)} />
              Activar Modo Emergencia (Falla en Cocina)
           </label>
           {emergencyMode && <p className="text-xs text-danger mt-1">Los pedidos ingresados en este modo no alertarán a la cocina y deberán ser comunicados a viva voz o papel.</p>}
        </div>
      </div>
    </>
  );
}
