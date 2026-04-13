import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import * as XLSX from 'xlsx';
import { Download, AlertCircle, Save } from 'lucide-react';

export default function InventoryManager() {
  const { inventory, socket } = useSocket();
  const [editingItemId, setEditingItemId] = useState(null);
  const [tempStock, setTempStock] = useState('');

  if (!inventory || inventory.length === 0) {
    return <div className="p-4">Cargando inventario...</div>;
  }

  const handleExportExcel = () => {
    const dataToExport = inventory.map(item => ({
      ID: item.id,
      Ingrediente: item.name,
      'Stock Actual': item.stock,
      Estado: item.stock < 10 ? '¡BAJO STOCK!' : 'Normal'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
    
    // Auto-fit columns
    const colWidths = [{ wch: 10 }, { wch: 25 }, { wch: 15 }, { wch: 20 }];
    worksheet['!cols'] = colWidths;

    XLSX.writeFile(workbook, `Inventario_Restaurante_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  const handleSaveEdit = (id) => {
    const newStock = parseInt(tempStock, 10);
    if (!isNaN(newStock) && newStock >= 0) {
      const newInventory = inventory.map(item => 
        item.id === id ? { ...item, stock: newStock } : item
      );
      socket.emit('update_inventory', newInventory);
    }
    setEditingItemId(null);
  };

  const lowStockCount = inventory.filter(i => i.stock < 10).length;

  return (
    <div className="flex-col gap-4">
      {lowStockCount > 0 && (
        <div className="card shadow-sm flex items-center gap-3 p-4 mb-4" style={{ background: '#ffe6e6', color: 'var(--danger)', borderLeft: '4px solid var(--danger)' }}>
          <AlertCircle size={30} />
          <div>
            <h3 className="m-0 font-bold">¡Alerta de Inventario!</h3>
            <p className="text-sm">Hay {lowStockCount} existencias con nivel crítico (menos de 10 unidades). Revisa el listado en rojo.</p>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <h3>Existencias de Cocina</h3>
        <button className="btn btn-success flex items-center gap-2 w-auto px-4" onClick={handleExportExcel}>
          <Download size={18} /> Exportar Excel
        </button>
      </div>

      <div style={{ background: '#fff', borderRadius: '8px', overflow: 'hidden', border: '1px solid #eee' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
              <th style={{ padding: '12px' }}>Ingrediente</th>
              <th style={{ padding: '12px' }}>Stock</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map(item => {
              const isLow = item.stock < 10;
              const isEditing = editingItemId === item.id;

              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #eee', background: isLow ? '#fff5f5' : '#fff' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: isLow ? 'var(--danger)' : 'inherit' }}>
                    {item.name}
                  </td>
                  <td style={{ padding: '12px' }}>
                    {isEditing ? (
                      <input 
                        type="number" 
                        value={tempStock} 
                        onChange={(e) => setTempStock(e.target.value)}
                        className="p-1 border rounded"
                        style={{ width: '80px' }}
                        autoFocus
                      />
                    ) : (
                      <span className={`font-bold ${isLow ? 'text-danger' : 'text-primary'}`} style={{ fontSize: '1.1rem' }}>
                        {item.stock} {isLow && <AlertCircle size={14} className="inline ml-1" />}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    {isEditing ? (
                      <button className="btn btn-success p-1" style={{ width: 'auto' }} onClick={() => handleSaveEdit(item.id)}>
                        Guardar
                      </button>
                    ) : (
                      <button className="btn btn-outline p-1 text-sm text-secondary" style={{ width: 'auto' }} onClick={() => {
                        setTempStock(item.stock.toString());
                        setEditingItemId(item.id);
                      }}>
                        Editar
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
