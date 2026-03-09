// Type stubs for packages not yet installed in this environment.
// After running `npm install`, these are replaced by the real type definitions.

declare module 'winston' {
  const winston: any;
  export = winston;
}

declare module 'socket.io' {
  export class Server {
    constructor(httpServer: any, options?: any);
    on(event: string, cb: (socket: any) => void): this;
    emit(event: string, ...args: any[]): boolean;
  }
  export type { Server as SocketServer };
}

declare module 'whatsapp-web.js' {
  export class Client {
    constructor(options?: any);
    initialize(): Promise<void>;
    destroy(): Promise<void>;
    sendMessage(chatId: string, content: any, options?: any): Promise<any>;
    on(event: string, cb: (...args: any[]) => void): this;
  }
  export class LocalAuth {
    constructor(options?: any);
  }
  export class MessageMedia {
    constructor(mimetype: string, data: string, filename?: string);
  }
  export type Message = any;
}

declare module 'qrcode' 

declare module 'p-queue' 

declare module 'express-rate-limit' 
