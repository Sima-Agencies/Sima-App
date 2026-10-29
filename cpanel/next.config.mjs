import {fileURLToPath} from 'node:url';
const config={poweredByHeader:false,devIndicators:false,serverExternalPackages:['better-sqlite3','nodemailer'],webpack(config){config.resolve.alias['@sima/runtime']=fileURLToPath(new URL('./server/runtime.ts',import.meta.url));return config;},async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'SAMEORIGIN'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]}];}};
export default config;
