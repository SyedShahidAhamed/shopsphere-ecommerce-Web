
import { createClient } from 'redis';

let client = null;
let connectionPromise = null;

export async function connectRedis() {
  if (!process.env.REDIS_URL) {
    console.log('Redis disabled: REDIS_URL not configured');
    return null;
  }

  if (client?.isReady) {
    return client;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  try {
    if (!client || !client.isOpen) {
      client = createClient({
        url: process.env.REDIS_URL,
        socket: {
          connectTimeout: 5000,
          reconnectStrategy: false
        }
      });

      client.on('error', (error) => {
        console.error('Redis error:', error.message);
      });

      client.on('end', () => {
        console.log('Redis connection ended');
        connectionPromise = null;
      });
    }

    connectionPromise = client.connect()
      .then(() => {
        console.log('Redis connected successfully');
        return client;
      })
      .catch((error) => {
        console.error(
          'Redis unavailable; continuing without cache:',
          error.message
        );

        const failedClient = client;
        client = null;
        connectionPromise = null;

        if (failedClient?.isOpen) {
          failedClient.destroy();
        }

        return null;
      });

    return await connectionPromise;
  } catch (error) {
    console.error('Redis initialization failed:', error.message);
    client = null;
    connectionPromise = null;
    return null;
  }
}

export async function cacheGet(key) {
  const redis = await connectRedis();

  if (!redis?.isReady) return null;

  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Redis cache read failed:', error.message);
    return null;
  }
}

export async function cacheSet(key, value, ttl = 60) {
  const redis = await connectRedis();

  if (!redis?.isReady) return;

  try {
    await redis.set(key, JSON.stringify(value), {
      EX: ttl
    });
  } catch (error) {
    console.error('Redis cache write failed:', error.message);
  }
}

export async function cacheDeleteByPrefix(prefix) {
  const redis = await connectRedis();

  if (!redis?.isReady) return;

  try {
    for await (const key of redis.scanIterator({
      MATCH: `${prefix}*`,
      COUNT: 100
    })) {
      await redis.del(key);
    }
  } catch (error) {
    console.error('Redis cache invalidation failed:', error.message);
  }
}

export async function closeRedis() {
  if (client?.isOpen) {
    await client.quit();
  }

  client = null;
  connectionPromise = null;
}
