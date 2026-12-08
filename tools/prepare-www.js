// Copies the web app into a folder for Capacitor (APK):   node tools/prepare-www.js android/www
const fs=require('fs'),path=require('path');
const out=process.argv[2]||'android/www';
const items=['index.html','manifest.webmanifest','sw.js','css','js','views','config','icons','fox','content'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const i of items){if(fs.existsSync(i))fs.cpSync(i,path.join(out,i),{recursive:true})}
console.log('web files copied to',out);
