import { app, ensureAppInitialized } from './app';

const PORT = Number(process.env.PORT ?? 3000);

async function bootstrap(): Promise<void> {
  await ensureAppInitialized();

  app.listen(PORT, () => {
    console.log(`[MayCash API] Corriendo en http://localhost:${PORT}`);
  });
}

void bootstrap();
