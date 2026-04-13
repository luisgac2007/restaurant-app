import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { ShoppingCart, Home, BellRing, ReceiptText, Clock, Check, X, AlertCircle } from 'lucide-react';

export default function CustomerMenu() {
  const { tableId } = useParams();
  const { socket, menu, orders, tableCalls = [], config } = useSocket();
  const [cart, setCart] = useState([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [tableLocked, setTableLocked] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState(null);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [simulatingPayment, setSimulatingPayment] = useState(false);

  useEffect(() => {
    if (!socket) return;
    
    // Attempt to claim table session
    socket.emit('claim_table', { tableId });
    
    const handleTableError = (msg) => {
      setTableLocked(msg);
    };

    const handleTableClosed = (id) => {
      if (id === tableId && !paymentSuccessData) {
        setSessionFinished(true);
      }
    };

    const handlePaymentSuccess = (data) => {
      if (data.tableId === tableId) {
        setPaymentSuccessData(data);
        setSessionFinished(true);
      }
    };

    socket.on('table_error', handleTableError);
    socket.on('table_closed', handleTableClosed);
    socket.on('payment_success', handlePaymentSuccess);
    
    return () => {
      socket.off('table_error', handleTableError);
      socket.off('table_closed', handleTableClosed);
      socket.off('payment_success', handlePaymentSuccess);
    };
  }, [socket, tableId]);

  // All non-closed orders for this table
  const tableOrders = orders.filter(o => o.tableId === tableId && o.status !== 'closed');
  
  // Calculate total consumed
  let totalConsumed = 0;
  tableOrders.forEach(o => {
    o.items.forEach(i => {
      totalConsumed += (i.product.price * i.quantity);
    });
  });

  // Check if there is an order currently in review, prep or ready
  const activeReview = tableOrders.some(o => o.status === 'review');
  const activePrep = tableOrders.some(o => o.status === 'prep');
  const activeReady = tableOrders.some(o => o.status === 'ready');

  const myCalls = tableCalls.filter(c => c.tableId === tableId);
  const askingBill = myCalls.some(c => c.type === 'bill');
  const callingWaiter = myCalls.some(c => c.type === 'waiter');

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1, comments: '' }];
    });
  };

  const sendOrderRequest = () => {
    if (!socket || cart.length === 0) return;
    socket.emit('request_order', { tableId, items: cart });
    setCart([]);
    setShowCheckout(false);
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

  if (tableLocked) {
    return (
      <div className="container flex-col items-center justify-center p-8 gap-4" style={{ height: '100vh', textAlign: 'center' }}>
        <X size={80} color="var(--danger)" style={{ padding: '10px', background: '#ffe6e6', borderRadius: '50%' }} />
        <h2 className="text-danger">MESA OCUPADA</h2>
        <p className="text-secondary" style={{ fontSize: '1.2rem'}}>{tableLocked}</p>
      </div>
    );
  }

  const hasWaiter = config?.tableAssignments?.[tableId];

  if (socket && config && !hasWaiter) {
    return (
      <div className="container flex-col items-center justify-center p-8 gap-4" style={{ height: '100vh', textAlign: 'center' }}>
        <AlertCircle size={80} color="var(--warning)" style={{ padding: '10px', background: '#fff9e6', borderRadius: '50%' }} />
        <h2 className="text-warning">MESA CERRADA</h2>
        <p className="text-secondary" style={{ fontSize: '1.2rem'}}>Esta mesa no tiene un garzón asignado en este momento. Por favor espera o acércate al personal.</p>
      </div>
    );
  }

  if (sessionFinished) {
    const isPayment = !!paymentSuccessData;
    return (
      <div className="container flex-col items-center justify-center p-8 gap-4" style={{ height: '100vh', textAlign: 'center', background: isPayment ? 'var(--success)' : '#fff', color: isPayment ? '#fff' : 'inherit' }}>
        <style>{`
          @keyframes wave-hand {
            0% { transform: rotate( 0.0deg) }
            10% { transform: rotate(20.0deg) }  
            20% { transform: rotate(-10.0deg) }
            30% { transform: rotate(20.0deg) }
            40% { transform: rotate(-10.0deg) }
            50% { transform: rotate(10.0deg) }
            60% { transform: rotate( 0.0deg) }  
            100% { transform: rotate( 0.0deg) }
          }
        `}</style>
        <Check size={80} color={isPayment ? "#fff" : "var(--success)"} style={{ padding: '10px', background: isPayment ? 'rgba(255,255,255,0.2)' : '#e6ffe6', borderRadius: '50%' }} />
        <h2>{isPayment ? '¡PAGO RECIBIDO EXITOSAMENTE!' : '¡Gracias por tu visita!'}</h2>
        {isPayment ? (
          <>
            <p style={{ fontSize: '1.4rem', fontWeight: 'bold' }}>Mesa {tableId} ha pagado ${paymentSuccessData.amount}</p>
            <p className="text-sm">Método de pago: {paymentSuccessData.method}</p>
          </>
        ) : (
          <p className="text-secondary">La sesión en esta mesa ha finalizado.</p>
        )}
        <p className="text-sm mt-8 opacity-80" style={{ color: isPayment ? '#fff' : 'var(--text-secondary)'}}>Escanea nuevamente el código QR en tu próxima visita para empezar un nuevo pedido.</p>
        <div style={{ fontSize: '5rem', marginTop: '2rem', animation: 'wave-hand 2.5s infinite', transformOrigin: '70% 70%' }}>
          👋
        </div>
      </div>
    );
  }

  if (showPaymentOptions && !askingBill) {
    const tip = Math.round(totalConsumed * 0.10);
    const finalTotal = totalConsumed + tip;

    return (
      <div className="container flex-col items-center" style={{ textAlign: 'center', marginTop: '2rem', padding: '1rem' }}>
        <ReceiptText size={60} color="var(--primary)" style={{ marginBottom: '1rem' }} />
        <h2>Tu Cuenta</h2>
        <div style={{ background: '#fff', borderRadius: '8px', padding: '1rem', marginTop: '1rem', width: '100%', border: '1px dashed #ccc', textAlign: 'left' }}>
          <div className="flex justify-between mb-2"><span>Subtotal:</span> <span>${totalConsumed}</span></div>
          <div className="flex justify-between mb-2 text-secondary"><span>Propina sugerida (10%):</span> <span>${tip}</span></div>
          <hr className="my-2" style={{ borderColor: '#eee' }} />
          <div className="flex justify-between font-bold text-xl mt-2 text-primary"><span>Total:</span> <span>${finalTotal}</span></div>
        </div>

        {simulatingPayment ? (
          <div className="mt-8 p-4 rounded-lg flex-col gap-3" style={{ background: '#e6f7ff', color: '#005580' }}>
             <div className="animate-pulse flex items-center justify-center gap-2 font-bold mb-2">
               <Clock size={24} /> Conectando con Mercado Pago...
             </div>
             <p className="text-sm">Procesando pago, por favor no cierres esta ventana.</p>
          </div>
        ) : (
          <div className="flex-col gap-4 w-full mt-6">
            <button 
              className="btn font-bold" 
              style={{ background: '#009EE3', color: 'white', padding: '1rem', fontSize: '1.1rem', width: '100%', border: 'none' }}
              onClick={() => {
                setSimulatingPayment(true);
                setTimeout(() => {
                  socket.emit('close_table', { tableId, total: finalTotal, method: 'MercadoPago', tip });
                }, 3000);
              }}
            >
              Pagar Online (Mercado Pago)
            </button>

            <button 
              className="btn btn-outline font-bold" 
              style={{ padding: '1rem', fontSize: '1.1rem', width: '100%' }}
              onClick={() => {
                socket.emit('request_bill', { tableId });
                setShowPaymentOptions(false);
              }}
            >
              Pagar con Máquina (Garzón)
            </button>
            <button className="btn text-sm mt-2 text-secondary" style={{ background: 'transparent' }} onClick={() => setShowPaymentOptions(false)}>
              Volver al Menú
            </button>
          </div>
        )}
      </div>
    );
  }

  if (askingBill) {
    const tip = Math.round(totalConsumed * 0.10);
    const subtotal = totalConsumed;
    const finalTotal = subtotal + tip;

    return (
      <div className="container flex-col items-center" style={{ textAlign: 'center', marginTop: '4rem', padding: '2rem' }}>
        <ReceiptText size={60} color="var(--primary)" style={{ marginBottom: '1rem' }} />
        <h2>Cuenta Solicitada</h2>
        <div style={{ background: '#fff', borderRadius: '8px', padding: '1rem', marginTop: '1.5rem', width: '100%', border: '1px dashed #ccc', textAlign: 'left' }}>
          <div className="flex justify-between mb-2"><span>Subtotal:</span> <span>${subtotal}</span></div>
          <div className="flex justify-between mb-2 text-secondary"><span>Propina sugerida (10%):</span> <span>${tip}</span></div>
          <hr className="my-2" style={{ borderColor: '#eee' }} />
          <div className="flex justify-between font-bold text-xl mt-2 text-primary"><span>Total:</span> <span>${finalTotal}</span></div>
        </div>
        <p className="text-secondary mt-6 animate-pulse" style={{ fontSize: '1.1rem' }}>Por favor espere, su garzón está en camino con la terminal de pago...</p>
      </div>
    );
  }

  const isCartEmpty = cart.length === 0;

  return (
    <>
      <header className="app-header">
        <div>
          <h1 className="text-xl flex items-center gap-2">Mesa {tableId}</h1>
          <p className="text-sm text-secondary">Selecciona y solicita a tu garzón</p>
        </div>
      </header>

      {totalConsumed > 0 && (
        <div style={{ background: 'var(--primary)', color: 'white', padding: '1rem', display: 'flex', justifyContent: 'space-between', position: 'sticky', top: '70px', zIndex: 9 }}>
          <span className="font-bold">Total Cuenta Acumulada:</span>
          <span className="font-bold">${totalConsumed}</span>
        </div>
      )}

      {/* Acciones Rápidas */}
      <div className="flex gap-2 p-4 pb-0 justify-between">
        <button 
          className="btn text-sm" 
          style={{ background: callingWaiter ? 'var(--warning)' : '#eee', color: callingWaiter ? '#fff' : '#000', padding: '0.5rem' }}
          onClick={() => socket.emit('call_waiter', { tableId })}
        >
          <BellRing size={16} /> {callingWaiter ? 'Garzón en camino...' : 'Llamar Garzón'}
        </button>
        {totalConsumed > 0 && (
          <button 
            className="btn btn-primary text-sm animate-pulse-red" 
            style={{ padding: '0.5rem' }}
            onClick={() => setShowPaymentOptions(true)}
          >
            <ReceiptText size={16} /> Pedir Cuenta
          </button>
        )}
      </div>

      <div className="container" style={{ paddingBottom: '120px' }}>
        
        {/* PEQUEÑO INDICADOR DE ESTADO DEL PEDIDO */}
        {(activeReview || activePrep || activeReady) && (
          <div className="flex gap-2 mb-4" style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
            {activeReview && <span className="badge flex items-center gap-1 text-xs" style={{ background: '#fff9e6', color: 'var(--warning)', border: '1px solid var(--warning)' }}><Clock size={12}/> Revisando</span>}
            {activePrep && <span className="badge flex items-center gap-1 text-xs" style={{ background: '#e6f0ff', color: 'var(--primary)', border: '1px solid var(--primary)' }}><BellRing size={12}/> En Cocina</span>}
            {activeReady && <span className="badge flex items-center gap-1 text-xs" style={{ background: '#e6ffe6', color: 'var(--success)', border: '1px solid var(--success)' }}><Check size={12}/> ¡Platos Listos!</span>}
          </div>
        )}

        {menu.filter(p => p.category === 'Menú del Día').length > 0 && (
          <div className="mb-8 p-4 rounded-xl shadow-lg" style={{ background: 'linear-gradient(135deg, #FF9800 0%, #FF5722 100%)', color: 'white' }}>
            <h3 className="mb-4 text-xl flex items-center gap-2 font-bold text-white">🌟 MENÚ DEL DÍA</h3>
            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
              {menu.filter(p => p.category === 'Menú del Día').map((product) => {
                const qty = cart.find(c => c.product.id === product.id)?.quantity || 0;
                return (
                <div key={product.id} className="card flex-col justify-between" style={{ padding: '0', overflow: 'hidden', color: '#000', border: qty > 0 ? '2px solid var(--primary)' : 'none', position: 'relative' }}>
                  {qty > 0 && <div style={{ position: 'absolute', top: 10, right: 10, background: 'var(--primary)', color: 'white', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', zIndex: 2, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>{qty}</div>}
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    style={{ width: '100%', height: '120px', objectFit: 'cover', opacity: qty > 0 ? 0.85 : 1 }} 
                  />
                  <div className="p-4 flex-col gap-2" style={{ background: qty > 0 ? '#fff5e6' : '#fff' }}>
                    <h3 className="text-sm">{product.name}</h3>
                    <p className="text-xs text-secondary">{product.description}</p>
                    <div className="flex justify-between items-center mt-4">
                      <span className="font-bold text-primary">${product.price}</span>
                      {qty > 0 ? (
                        <div className="flex items-center gap-3">
                          <button onClick={() => removeOneFromCart(product.id)} className="btn text-secondary" style={{ padding: '0', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #ccc', background: '#fff' }}>-</button>
                          <span className="font-bold text-lg">{qty}</span>
                          <button onClick={() => addToCart(product)} className="btn btn-primary" style={{ padding: '0', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                        </div>
                      ) : (
                        <button onClick={() => addToCart(product)} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', width: 'auto' }}>
                          AÑADIR
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )})}
            </div>
          </div>
        )}

        <h3 className="mb-4">Nuestra Carta</h3>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {menu.filter(p => p.category !== 'Menú del Día').map((product) => {
            const qty = cart.find(c => c.product.id === product.id)?.quantity || 0;
            return (
            <div key={product.id} className="card flex-col justify-between" style={{ padding: '0', overflow: 'hidden', border: qty > 0 ? '2px solid var(--primary)' : 'none', position: 'relative' }}>
              {qty > 0 && <div style={{ position: 'absolute', top: 10, right: 10, background: 'var(--primary)', color: 'white', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', zIndex: 2, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>{qty}</div>}
              <img 
                src={product.image} 
                alt={product.name} 
                style={{ width: '100%', height: '120px', objectFit: 'cover', opacity: qty > 0 ? 0.85 : 1 }} 
              />
              <div className="p-4 flex-col gap-2" style={{ background: qty > 0 ? '#fff5e6' : '#fff' }}>
                <h3 className="text-sm">{product.name}</h3>
                <p className="text-xs text-secondary">{product.description}</p>
                <div className="flex justify-between items-center mt-4">
                  <span className="font-bold">${product.price}</span>
                  {qty > 0 ? (
                    <div className="flex items-center gap-3">
                      <button onClick={() => removeOneFromCart(product.id)} className="btn text-secondary" style={{ padding: '0', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #ccc', background: '#fff' }}>-</button>
                      <span className="font-bold text-lg">{qty}</span>
                      <button onClick={() => addToCart(product)} className="btn btn-primary" style={{ padding: '0', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                    </div>
                  ) : (
                    <button onClick={() => addToCart(product)} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', width: 'auto' }}>
                      AÑADIR
                    </button>
                  )}
                </div>
              </div>
            </div>
          )})}
        </div>
      </div>

      {showCheckout && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 999, display: 'flex', flexDirection: 'column', padding: '1rem', overflowY: 'auto' }}>
           <div className="card" style={{ marginTop: 'auto', marginBottom: 'auto', position: 'relative' }}>
             <button style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none' }} onClick={() => setShowCheckout(false)}><X/></button>
             <h2 className="mb-4 flex items-center gap-2"><ShoppingCart/> Revisar Pedido</h2>
             <p className="text-secondary text-sm mb-4">Verifica qué platos pedirás antes de enviar tu orden al garzón.</p>
             
             <div className="flex-col gap-3">
               {cart.map((item, id) => (
                 <div key={id} className="flex justify-between items-center" style={{ borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>
                   <div>
                     <span className="font-bold text-sm block">{item.product.name}</span>
                     <span className="text-xs text-secondary">${item.product.price} c/u</span>
                   </div>
                   <div className="flex items-center gap-3">
                     <button onClick={() => removeOneFromCart(item.product.id)} style={{ background: '#eee', border: 'none', width: '30px', height: '30px', borderRadius: '50%', fontWeight: 'bold' }}>-</button>
                     <span className="font-bold font-lg">{item.quantity}</span>
                     <button onClick={() => addToCart(item.product)} style={{ background: 'var(--primary)', color: 'white', border: 'none', width: '30px', height: '30px', borderRadius: '50%', fontWeight: 'bold' }}>+</button>
                   </div>
                 </div>
               ))}
             </div>

             <div className="flex justify-between font-bold text-xl mt-6 pt-4" style={{ borderTop: '2px dashed #ccc' }}>
                <span>TOTAL AHORA:</span>
                <span className="text-primary">${cart.reduce((acc, c) => acc + c.product.price * c.quantity, 0)}</span>
             </div>

             <button className="btn btn-primary w-full mt-8 flex justify-center gap-2" style={{ padding: '1rem', fontSize: '1.1rem' }} onClick={sendOrderRequest}>
                <Check /> CONFIRMAR Y ENVIAR 
             </button>
             <button className="btn btn-outline text-secondary w-full mt-2" onClick={() => setShowCheckout(false)}>
                Seguir mirando el menú
             </button>
           </div>
        </div>
      )}

      {!isCartEmpty && !showCheckout && !activeReview && (
        <div className="card shadow-lg" style={{ position: 'fixed', bottom: '1rem', left: '1rem', right: '1rem', zIndex: 100 }}>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <ShoppingCart />
              <span className="font-bold">{cart.reduce((acc, c) => acc + c.quantity, 0)} Platos seleccionados</span>
            </div>
            <span className="font-bold text-lg text-primary">
              ${cart.reduce((acc, c) => acc + c.product.price * c.quantity, 0)}
            </span>
          </div>
          <button className="btn btn-primary focus:outline-none" style={{ background: '#222' }} onClick={() => setShowCheckout(true)}>
            Revisar Pedido...
          </button>
        </div>
      )}
    </>
  );
}
