// Mock socket service for demo purposes
// In production, this would use socket.io-client

interface Socket {
  connected: boolean;
  disconnect(): void;
  on(event: string, callback: (data: any) => void): void;
  off(event: string, callback?: (data: any) => void): void;
  emit(event: string, data: any): void;
}
class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private eventHandlers = new Map<string, ((data: any) => void)[]>();

  connect(token: string): void {
    if (this.socket) {
      this.socket.disconnect();
    }

    // Mock socket implementation
    this.socket = {
      connected: true,
      disconnect: () => {
        console.log('Mock socket disconnected');
        if (this.socket) {
          this.socket.connected = false;
        }
      },
      on: (event: string, callback: (data: any) => void) => {
        if (!this.eventHandlers.has(event)) {
          this.eventHandlers.set(event, []);
        }
        this.eventHandlers.get(event)!.push(callback);
      },
      off: (event: string, callback?: (data: any) => void) => {
        if (callback) {
          const handlers = this.eventHandlers.get(event) || [];
          const index = handlers.indexOf(callback);
          if (index > -1) {
            handlers.splice(index, 1);
          }
        } else {
          this.eventHandlers.delete(event);
        }
      },
      emit: (event: string, data: any) => {
        console.log(`Mock socket emit: ${event}`, data);
      }
    };
    
    console.log('Mock WebSocket connected');
    this.reconnectAttempts = 0;
  }

  private handleReconnect(token: string): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
      
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay}ms`);
      
      setTimeout(() => {
        this.connect(token);
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.reconnectAttempts = 0;
    this.eventHandlers.clear();
  }

  subscribe(module: string, filters?: any): void {
    console.log(`Mock subscribe to ${module}`, filters);
  }

  unsubscribe(module: string, filters?: any): void {
    console.log(`Mock unsubscribe from ${module}`, filters);
  }

  on(event: string, callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event: string, callback?: (data: any) => void): void {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  emit(event: string, data: any): void {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  acknowledgeAlert(alertId: string): void {
    console.log(`Mock acknowledge alert: ${alertId}`);
  }

  get isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();