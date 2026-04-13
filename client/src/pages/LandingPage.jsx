import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { ChefHat, ClipboardList, WalletCards, Store } from 'lucide-react';

export default function LandingPage() {
  // Forzamos la IP de la red local para los QR en lugar del origen de la ventana
  const origin = "http://192.168.1.25:5173";
  const tables = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <div className="container" style={{ paddingBottom: '100px' }}>
      <header className="app-header mb-8" style={{ borderRadius: '12px', marginTop: '1rem' }}>
        <h1 className="flex items-center gap-2"><Store color="var(--primary)" /> RestoPOS</h1>
      </header>

      <div className="card mb-8">
        <h2 className="mb-4">Ingreso de Personal</h2>
        <div className="flex-col gap-4">
          <Link to="/garzon" className="btn btn-outline" style={{ display: 'flex', justifyContent: 'flex-start', padding: '1rem' }}>
            <ClipboardList className="mr-2" /> Ingresar como Garzón
          </Link>
          <Link to="/cocina" className="btn btn-outline" style={{ display: 'flex', justifyContent: 'flex-start', padding: '1rem' }}>
            <ChefHat className="mr-2" /> Ingresar a Cocina
          </Link>
          <Link to="/caja" className="btn btn-outline" style={{ display: 'flex', justifyContent: 'flex-start', padding: '1rem' }}>
            <WalletCards className="mr-2" /> Ingresar a Caja
          </Link>
          <Link to="/admin-resto" className="btn btn-primary" style={{ display: 'flex', justifyContent: 'flex-start', padding: '1rem', background: '#333', border: 'none', color: '#fff' }}>
            <Store className="mr-2" /> Panel Dueño (Admin)
          </Link>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4">QR por Mesa (Para Clientes)</h2>
        <p className="text-sm text-secondary mb-4">Imprime estos códigos para pegarlos en las mesas. Al escanearlos, el cliente irá directo al menú de su mesa.</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {tables.map(table => {
            const url = `${origin}/menu/${table}`;
            return (
              <div key={table} className="flex-col items-center p-4" style={{ border: '1px solid #eee', borderRadius: '8px' }}>
                <h3 className="font-bold mb-2">Mesa {table}</h3>
                <div style={{ background: '#fff', padding: '0.5rem', borderRadius: '8px' }}>
                  <QRCodeSVG value={url} size={100} />
                </div>
                <div className="text-xs text-secondary mt-2 text-center" style={{ wordBreak: 'break-all' }}>
                  {url}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}
