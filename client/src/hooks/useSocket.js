import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

// Permite definir la URL del backend remoto vía Vercel (.env), o usa local por defecto
const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_URL || `http://${window.location.hostname}:3001`; 

export const useSocket = () => {
  const [socket, setSocket] = useState(null);
  const [data, setData] = useState({ menu: [], tables: [], orders: [], tableCalls: [], paidReceipts: [], config: { soundEnabled: true, vibrationEnabled: true }, inventory: [] });

  useEffect(() => {
    const newSocket = io(SOCKET_SERVER_URL);
    setSocket(newSocket);

    newSocket.on('initial_data', (initialData) => {
      setData(initialData);
    });

    // Real-time updates
    newSocket.on('order_added', (order) => {
      setData(prev => ({
        ...prev,
        orders: [...prev.orders, order]
      }));
    });

    newSocket.on('order_updated', (updatedOrder) => {
      setData(prev => ({
        ...prev,
        orders: prev.orders.map(o => o.id === updatedOrder.id ? updatedOrder : o)
      }));
    });
    
    newSocket.on('table_closed', (tableId) => {
      setData(prev => ({
        ...prev,
        orders: prev.orders.map(o => o.tableId === tableId ? {...o, status: 'closed'} : o)
      }));
    });

    newSocket.on('calls_updated', (updatedCalls) => {
      setData(prev => ({
        ...prev,
        tableCalls: updatedCalls
      }));
    });

    newSocket.on('receipts_updated', (newReceipts) => {
      setData(prev => ({
        ...prev,
        paidReceipts: newReceipts
      }));
    });

    newSocket.on('config_updated', (newConfig) => {
      setData(prev => ({
        ...prev,
        config: newConfig
      }));
    });

    newSocket.on('inventory_updated', (newInventory) => {
      setData(prev => ({
        ...prev,
        inventory: newInventory
      }));
    });

    newSocket.on('error_msg', (msg) => {
      alert(msg); // MVP simple alert
    });

    return () => newSocket.close();
  }, []);

  return { socket, ...data };
};
