import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import io, { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface SocketContextType {
  socket: Socket | null;
  emit: (event: string, data: any) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

interface SocketProviderProps {
  children: ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      // Connect with proper options
      const newSocket = io('http://localhost:5000', {
        transports: ['polling', 'websocket'], // Try polling first, then upgrade to websocket
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 10000
      });
      
      newSocket.on('connect', () => {
        console.log('Socket connected with ID:', newSocket.id);
        newSocket.emit('join-room', user.id);
      });

      newSocket.on('connect_error', (error) => {
        console.log('Socket connection error:', error);
        // Fallback to polling only
        newSocket.io.opts.transports = ['polling'];
      });

      newSocket.on('emergency-alert', (data: any) => {
        toast.error(`🚨 Emergency: ${data.service} needed!`, {
          duration: 10000,
          icon: '🚨'
        });
      });

      newSocket.on('price-update', (data: any) => {
        toast(`💰 Price updated for service: ${data.serviceName}`, {
          icon: '💰'
        });
      });

      newSocket.on('booking-confirmed', () => {
        toast.success('✅ Booking confirmed!');
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [isAuthenticated, user]);

  const emit = (event: string, data: any): void => {
    if (socket?.connected) {
      socket.emit(event, data);
    } else {
      console.log('Socket not connected, cannot emit:', event);
    }
  };

  const value: SocketContextType = {
    socket,
    emit
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};