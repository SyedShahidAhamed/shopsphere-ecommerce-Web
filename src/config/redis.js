import {createClient} from 'redis';
let client=null;
export async function connectRedis(){
 if(!process.env.REDIS_URL){console.log('Redis disabled (REDIS_URL not set)');return;}
 try{client=createClient({url:process.env.REDIS_URL});client.on('error',e=>console.error('Redis error:',e.message));await client.connect();console.log('Redis connected');}
 catch(e){console.error('Redis unavailable; continuing without cache:',e.message);client=null;}
}
export async function cacheGet(key){if(!client?.isReady)return null;try{const value=await client.get(key);return value?JSON.parse(value):null;}catch{return null;}}
export async function cacheSet(key,value,ttl=60){if(!client?.isReady)return;try{await client.set(key,JSON.stringify(value),{EX:ttl});}catch(e){console.error('Redis cache write failed:',e.message);}}
export async function cacheDeleteByPrefix(prefix){if(!client?.isReady)return;try{for await(const key of client.scanIterator({MATCH:`${prefix}*`,COUNT:100}))await client.del(key);}catch(e){console.error('Redis cache invalidation failed:',e.message);}}
export async function closeRedis(){if(client?.isReady)await client.quit();}
