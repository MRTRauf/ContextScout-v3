import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import config from './vercel.json';
const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));
export default defineConfig({ plugins:[react()], server:{host:'127.0.0.1',port:5175,strictPort:true,cors:false},preview:{host:'127.0.0.1',port:4175,strictPort:true,headers},build:{sourcemap:false} });
