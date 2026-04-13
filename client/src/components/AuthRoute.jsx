import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Lock, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AuthRoute({ children, roleName = 'adminPin' }) {
  const { config } = useSocket();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  if (isAuthenticated) {
    return children;
  }

  const handleKeyPress = (num) => {
    if (error) setError(false);
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleClear = () => {
    setPin('');
    setError(false);
  };

  const handleSubmit = () => {
    const validPin = config?.[roleName] || '1234';
    if (pin === validPin) {
      setIsAuthenticated(true);
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.9)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="card w-full max-w-sm flex-col gap-4 text-center shadow-lg" style={{ background: '#fff', border: error ? '2px solid var(--danger)' : 'none' }}>
        <div className="flex justify-between items-center w-full mb-2">
            <Lock size={24} color="var(--primary)" />
            <button className="btn btn-outline p-2" style={{width: 'auto', border: 'none'}} onClick={() => navigate('/')}>
                <X />
            </button>
        </div>
        <h2>Acceso Restringido</h2>
        <p className="text-secondary text-sm">Ingresa tu PIN de 4 dígitos para acceder.</p>
        
        <div className="flex justify-center gap-2 my-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ width: '40px', height: '50px', background: '#f5f5f5', borderRadius: '8px', border: '1px solid #ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
              {pin[i] ? '*' : ''}
            </div>
          ))}
        </div>

        {error && <p className="text-danger text-sm animate-pulse-red font-bold">PIN INCORRECTO</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', marginTop: '1rem' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button key={num} className="btn btn-outline" style={{ height: '45px', fontSize: '1.1rem', fontWeight: 'bold' }} onClick={() => handleKeyPress(num.toString())}>
              {num}
            </button>
          ))}
          <button className="btn btn-outline text-danger" style={{ height: '45px', fontSize: '0.9rem', fontWeight: 'bold' }} onClick={handleClear}>
            Borrar
          </button>
          <button className="btn btn-outline" style={{ height: '45px', fontSize: '1.1rem', fontWeight: 'bold' }} onClick={() => handleKeyPress('0')}>
            0
          </button>
          <button className="btn btn-primary" style={{ height: '45px', fontSize: '1rem', fontWeight: 'bold' }} onClick={handleSubmit}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
