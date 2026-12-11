import mongoose from 'mongoose';

let isMongoConnected = false;
let connectingPromise: Promise<boolean> | null = null;

export function getDatabaseMode(): 'mongodb' | 'memory-fallback' {
  return isMongoConnected && mongoose.connection.readyState === 1
    ? 'mongodb'
    : 'memory-fallback';
}

export async function connectDatabase(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    isMongoConnected = true;
    return true;
  }

  if (connectingPromise) {
    return connectingPromise;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.warn(
      '[MayCash API] MONGODB_URI no está configurada. Usando almacenamiento en memoria temporal hasta conectar MongoDB Atlas.'
    );
    isMongoConnected = false;
    return false;
  }

  connectingPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 8000,
    })
    .then(() => {
      isMongoConnected = true;
      console.log('[MayCash API] Conectado a MongoDB Atlas correctamente');
      return true;
    })
    .catch((error) => {
      isMongoConnected = false;
      console.error(
        '[MayCash API] Error conectando a MongoDB Atlas, usando fallback en memoria:',
        error
      );
      return false;
    })
    .finally(() => {
      connectingPromise = null;
    });

  return connectingPromise;
}
