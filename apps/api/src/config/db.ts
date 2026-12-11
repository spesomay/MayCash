import mongoose from 'mongoose';

let isMongoConnected = false;

export function getDatabaseMode(): 'mongodb' | 'memory-fallback' {
  return isMongoConnected && mongoose.connection.readyState === 1
    ? 'mongodb'
    : 'memory-fallback';
}

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.warn(
      '[MayCash API] MONGODB_URI no está configurada. Usando almacenamiento en memoria temporal hasta conectar MongoDB Atlas.'
    );
    isMongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    isMongoConnected = true;
    console.log('[MayCash API] Conectado a MongoDB Atlas correctamente');
    return true;
  } catch (error) {
    isMongoConnected = false;
    console.error('[MayCash API] Error conectando a MongoDB Atlas, usando fallback en memoria:', error);
    return false;
  }
}
