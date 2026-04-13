import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Link } from 'react-router-dom';
import { Flame, Home, Play } from 'lucide-react';

export default function KitchenKDS() {
  const { socket, orders, config = { soundEnabled: true, vibrationEnabled: true } } = useSocket();
  const [now, setNow] = useState(() => Date.now());
  const [sessionActive, setSessionActive] = useState(false);
  const audioCtxRef = useRef(null);
  const prevOrdersCount = useRef(0);
  const [checkedItems, setCheckedItems] = useState([]);

  const toggleItemCheck = (orderId, idx) => {
    const key = `${orderId}-${idx}`;
    setCheckedItems(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const prepOrders = orders.filter(o => o.status === 'prep').sort((a,b) => a.updatedAt - b.updatedAt);

  const formatTime = (ts) => {
    const diffMins = Math.floor((now - ts) / 60000);
    return `${diffMins} min`;
  };

  const playBeep = () => {
    if (!config.soundEnabled || !audioCtxRef.current) return;
    try {
      const osc = audioCtxRef.current.createOscillator();
      const gainNode = audioCtxRef.current.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtxRef.current.destination);
      osc.type = 'square'; // Sonido un poco más grave para cocina
      osc.frequency.setValueAtTime(300, audioCtxRef.current.currentTime);
      gainNode.gain.setValueAtTime(0.5, audioCtxRef.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.8);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.8);
    } catch(e) {}
  };

  const triggerVibration = () => {
    if (config.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate([400, 200, 400]); // Vibracion más larga
    }
  };

  useEffect(() => {
    if (sessionActive && prepOrders.length > prevOrdersCount.current) {
        playBeep();
        triggerVibration();
    }
    prevOrdersCount.current = prepOrders.length;
    // eslint-disable-next-line
  }, [prepOrders.length, sessionActive]);

  const startSession = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    audioCtxRef.current.resume();
    setSessionActive(true);
  };

  const markReady = (orderId) => {
    socket.emit('update_order_status', { orderId, newStatus: 'ready' });
  };

  if (!sessionActive) {
    return (
      <div style={{ backgroundColor: '#111', minHeight: '100vh', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <Flame size={80} color="var(--danger)" className="mb-4" />
        <h2 className="text-2xl font-bold mb-4">Pantalla de Cocina (KDS)</h2>
        <p className="text-secondary text-center mb-8">Debes iniciar el turno para permitir que este dispositivo reproduzca el sonido de alarma cuando entren nuevos platos.</p>
        <button className="btn btn-primary" style={{ padding: '1rem', fontSize: '1.2rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }} onClick={startSession}>
          <Play fill="white"/> INICIAR TURNO DE COCINA
        </button>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#111', minHeight: '100vh', color: '#fff' }}>
      <header className="app-header" style={{ background: '#222', color: '#fff', borderBottom: '2px solid #333' }}>
        <h1 className="flex items-center gap-3">
          <Link to="/" style={{ color: '#fff' }}>
            <Home size={24} />
          </Link>
          <Flame color="var(--danger)" /> Cocina KDS
        </h1>
        <span className="badge badge-warning">{prepOrders.length} Pendientes</span>
      </header>
      
      <div style={{ padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', paddingBottom: '100px' }}>
        {prepOrders.length === 0 && <p className="text-secondary" style={{ padding: '2rem' }}>No hay comandas activas.</p>}
        
        {prepOrders.map(order => {
          const isDelayed = (now - order.updatedAt) > 15 * 60000; // 15 mins
          return (
            <div key={order.id} className="card" style={{ background: isDelayed ? '#5b1d1d' : '#222', borderTop: `6px solid ${isDelayed ? 'var(--danger)' : 'var(--primary)'}` }}>
              <div className="flex justify-between items-center mb-4 pb-2" style={{ borderBottom: '1px solid #444' }}>
                <h2 className="text-xl font-bold">Mesa {order.tableId}</h2>
                <span className={`badge ${isDelayed ? 'badge-warning' : ''}`} style={{ fontSize: '1rem' }}>
                  {formatTime(order.updatedAt)}
                </span>
              </div>
              
              <ul style={{ listStyle: 'none', marginBottom: '1.5rem', padding: 0 }}>
                {order.items.map((item, idx) => {
                  const isChecked = checkedItems.includes(`${order.id}-${idx}`);
                  return (
                    <li 
                      key={idx} 
                      className="mb-1 text-base"
                      style={{
                        padding: '0.4rem 0.6rem',
                        borderRadius: '6px',
                        background: isChecked ? 'rgba(76, 175, 80, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                        color: isChecked ? '#81c784' : 'inherit',
                        borderLeft: isChecked ? '4px solid #81c784' : '2px solid transparent',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textDecoration: isChecked ? 'line-through' : 'none',
                        opacity: isChecked ? 0.7 : 1
                      }}
                      onClick={() => toggleItemCheck(order.id, idx)}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>{item.quantity}x {item.product.name}</span>
                        {isChecked && <span style={{ color: '#81c784', fontSize: '1.2rem', paddingLeft: '0.5rem' }}>✓</span>}
                      </div>
                      {item.comments && (
                        <div style={{ 
                          color: 'var(--warning)', 
                          background: 'rgba(255, 170, 0, 0.1)', 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '4px',
                          fontSize: '0.9rem',
                          marginTop: '0.5rem',
                          display: 'inline-block',
                          textDecoration: 'none' // Evitar tachar los comentarios para poder leerlos
                        }}>
                          📝 {item.comments}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              <button 
                className="btn w-full font-bold" 
                style={{ background: 'var(--success)', color: '#fff', padding: '1rem', fontSize: '1.2rem' }}
                onClick={() => markReady(order.id)}
              >
                MARCAR LISTO
              </button>
            </div>
          )
        })}
      </div>
    </div>
  );
}
