import { pathToFileURL } from 'node:url';
const path = process.argv[2];
if (!/^\/preview\/data\/releases\/[a-f0-9]{40}$/.test(path)) process.exit(2);
const { createApp } = await import(pathToFileURL(path+'/server/main.mjs'));
const { server } = createApp('127.0.0.1',18765);
server.listen(18765,'127.0.0.1');
