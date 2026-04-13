import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Link } from 'react-router-dom';
import { WalletCards, Home, ChevronRight, CheckCircle2, History, Package } from 'lucide-react';
import InventoryManager from '../components/InventoryManager';

export default function CashierView() {
  const { socket, orders, tables, paidReceipts = [] } = useSocket();
  const [payingTable, setPayingTable] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('tarjeta');
  const [paymentOverlay, setPaymentOverlay] = useState(null);
  const [activeTab, setActiveTab] = useState('cobranza');

  React.useEffect(() => {
    if (!socket) return;
    const handlePayment = (data) => {
      setPaymentOverlay(data);
    };
    socket.on('payment_success', handlePayment);
    return () => socket.off('payment_success', handlePayment);
  }, [socket]);

  const activeTables = tables.filter(tId => 
    orders.some(o => o.tableId === tId && o.status !== 'closed' && o.status !== 'review')
  );

  const closeTable = (tableId, total, tip, method) => {
    socket.emit('close_table', { tableId, total, tip, method });
    setPayingTable(null);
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

  if (payingTable) {
    const tableOrders = orders.filter(o => o.tableId === payingTable && o.status !== 'closed');
    let total = 0;
    
    // Agrupar items consolidados
    const consolidated = {};
    tableOrders.forEach(o => {
      o.items.forEach(i => {
        if(!consolidated[i.product.id]) {
          consolidated[i.product.id] = { ...i.product, qty: 0 };
        }
        consolidated[i.product.id].qty += i.quantity;
        total += i.product.price * i.quantity;
      });
    });

    const tip = Math.round(total * 0.10);
    const finalTotal = total + tip;

    return (
      <div className="container pb-20">
        <header className="app-header mb-4">
          <h2>Cobrar Mesa {payingTable}</h2>
          <button className="text-secondary btn-outline" style={{padding: '0.5rem', width: 'auto'}} onClick={() => setPayingTable(null)}>
            Atrás
          </button>
        </header>

        <div className="card mb-4" style={{ background: '#fff', border: '1px dashed #ccc' }}>
          <h3 className="text-center mb-4">TICKET DE CONSUMO</h3>
          <ul style={{ listStyle: 'none', borderBottom: '1px solid #eee', paddingBottom: '1rem', marginBottom: '1rem' }}>
            {Object.values(consolidated).map(item => (
              <li key={item.id} className="flex justify-between mb-2">
                <span>{item.qty}x {item.name}</span>
                <span>${item.price * item.qty}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between mb-2 text-secondary">
            <span>Subtotal</span>
            <span>${total}</span>
          </div>
          <div className="flex justify-between mb-2 text-secondary">
            <span>Propina (10%)</span>
            <span>${tip}</span>
          </div>
          <div className="flex justify-between font-bold text-xl mt-4 pt-2" style={{ borderTop: '2px solid #ddd' }}>
            <span>TOTAL</span>
            <span className="text-primary">${finalTotal}</span>
          </div>
        </div>

        <h3 className="mb-2">Método de Pago</h3>
        <select 
          className="w-full p-4 mb-4" 
          value={paymentMethod} 
          onChange={(e) => setPaymentMethod(e.target.value)}
          style={{ fontSize: '1rem', borderRadius: '8px', border: '1px solid #ccc' }}
        >
          <option value="tarjeta">Débito / Crédito (Transbank)</option>
          <option value="efectivo">Efectivo</option>
          <option value="transferencia">Transferencia Bancaria</option>
        </select>

        <button 
          className="btn btn-primary mt-4 flex justify-center gap-2" 
          style={{ padding: '1rem', fontSize: '1.2rem' }}
          onClick={() => closeTable(payingTable, total, tip, paymentMethod)}
        >
          <CheckCircle2 /> CONFIRMAR Y CERRAR MESA
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="app-header mb-4">
        <h1 className="flex items-center gap-3">
          <Link to="/" style={{ color: 'var(--text-secondary)' }}>
            <Home size={24} />
          </Link>
          <WalletCards /> Caja
        </h1>
      </header>
      
      <div className="flex gap-2 overflow-x-auto mb-4 px-4">
        <button className={`btn ${activeTab === 'cobranza' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('cobranza')}>
          Cobranza Diaria
        </button>
        <button className={`btn ${activeTab === 'inventory' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('inventory')}>
          Inventario
        </button>
      </div>
      
      <div className="container" style={{ paddingBottom: '100px' }}>
        {activeTab === 'inventory' && (
          <InventoryManager />
        )}

        {activeTab === 'cobranza' && (
          <>
            {activeTables.length === 0 ? (
          <p className="text-secondary mt-8 text-center">No hay cuentas activas.</p>
        ) : (
          <div className="flex-col gap-4 mt-4">
            {activeTables.map(tableId => {
              const tableOrders = orders.filter(o => o.tableId === tableId && o.status !== 'closed');
              
              let total = 0;
              let isFullyDelivered = true;

              tableOrders.forEach(o => {
                if(o.status !== 'delivered') isFullyDelivered = false;
                if(o.status !== 'review') {
                  o.items.forEach(i => {
                    total += i.product.price * i.quantity;
                  });
                }
              });

              return (
                <div key={tableId} className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Mesa {tableId}</h2>
                    <span className="font-bold text-xl text-primary">${total}</span>
                  </div>
                  
                  <div className="text-sm text-secondary mb-4">
                    {tableOrders.map(o => (
                      <span key={o.id} className="mr-2">[{o.status === 'delivered' ? '✓' : '...'} {o.items.length} prod]</span>
                    ))}
                  </div>

                  <button 
                    disabled={!isFullyDelivered}
                    className={`btn ${isFullyDelivered ? 'btn-success' : ''}`}
                    style={!isFullyDelivered ? { background: '#eee', color: '#999' } : {}}
                    onClick={() => setPayingTable(tableId)}
                  >
                    {isFullyDelivered ? <><ChevronRight /> IR A COBRAR</> : 'AÚN ESPERANDO PLATOS'}
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <hr className="my-8" style={{ borderColor: '#ddd' }} />
        
        <div className="flex items-center gap-2 mb-4 text-secondary">
          <History /> <h3>Resumen de Pagos del Día</h3>
        </div>
        
        {paidReceipts.length === 0 ? (
          <p className="text-secondary text-sm">No hay pagos registrados hoy.</p>
        ) : (
          <div className="card" style={{ background: '#f9f9f9', border: 'none' }}>
            <div className="flex justify-between font-bold mb-4 pb-2" style={{ borderBottom: '2px solid #ccc' }}>
              <span>Total Ingresado:</span>
              <span className="text-success text-xl">
                ${paidReceipts.reduce((acc, r) => acc + r.total + r.tip, 0)}
              </span>
            </div>
            
            <ul style={{ listStyle: 'none' }}>
              {paidReceipts.map(rec => (
                <li key={rec.id} className="flex justify-between items-center mb-3 pb-3" style={{ borderBottom: '1px solid #eee' }}>
                  <div>
                    <div className="font-bold">Mesa {rec.tableId}</div>
                    <div className="text-xs text-secondary uppercase">{rec.method} • {new Date(rec.timestamp).toLocaleTimeString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-success">${rec.total + rec.tip}</div>
                    <div className="text-xs text-secondary">(Sub: ${rec.total} + Prop: ${rec.tip})</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        </>
        )}
      </div>
    </>
  );
}
