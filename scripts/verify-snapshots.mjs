import {SPATIAL_FILE,SPATIAL_MANIFEST_SHA256,verifySpatialManifest,validateSpatial} from '../src/spatial-integrity.mjs';
import {readFile,readdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {MANIFEST_SHA256,FILES,verifyManifest,validateData,requireValid} from '../src/integrity.mjs';
const root=new URL('../public/',import.meta.url);const sha=b=>createHash('sha256').update(b).digest('hex');const read=p=>readFile(new URL(p,root));
const raw=await read('snapshots/v3/manifest.json');requireValid(sha(raw)===MANIFEST_SHA256,'manifest digest');const m=JSON.parse(raw);verifyManifest(m);
const snapshotFiles=await readdir(new URL('snapshots/v3/',root));requireValid(snapshotFiles.sort().join('|')===['manifest.json',...Object.values(FILES)].sort().join('|'),'unexpected snapshot file');
for(const [kind,file] of Object.entries(FILES)){const entry=m.snapshots[file],b=await read(`snapshots/v3/${file}`);requireValid(b.length===entry.bytes&&sha(b)===entry.sha256,`${file} digest or bytes`);validateData(kind,JSON.parse(b),entry);console.log(`${file}: schema, allowlist, SHA-256 and length verified`)}
const fontFiles=[...m.fonts.files,m.fonts.license];requireValid((await readdir(new URL('fonts/',root))).sort().join('|')===fontFiles.map(x=>x.file).sort().join('|'),'font allowlist');for(const f of fontFiles){const b=await read(`fonts/${f.file}`);requireValid(sha(b)===f.sha256&&b.length===f.bytes,`${f.file} digest or bytes`)}
for(const [file,expected] of Object.entries({'blangkon-logo.png':'362b4012a0483cfbef1b9ad07765272d942e916a9a696e0de6e8e8531f84cca1','statsbomb-logo.png':'8ba5480785f0dc4be2342ec47c70509483eb79287f85f92be1dfba36fc2872a7','favicon.png':'dc4680a1125f64a9db78d4883af1b38883c89384c5baa498036d1d50eb8631ac'}))requireValid(sha(await read(file))===expected,`${file} digest`);
console.log('Manifest, six fonts, OFL license, and three branding files verified.');

const spatialRoot='snapshots/v3-spatial/';
const spatialFiles=await readdir(new URL(spatialRoot,root));
requireValid(spatialFiles.sort().join('|')===['manifest.json',SPATIAL_FILE].sort().join('|'),'spatial file allowlist');
const spatialRaw=await read(spatialRoot+'manifest.json');
requireValid(sha(spatialRaw)===SPATIAL_MANIFEST_SHA256,'spatial manifest digest');
const spatialManifest=JSON.parse(spatialRaw);
verifySpatialManifest(spatialManifest,m.snapshots[FILES.sb].sha256);
const signedBytes=await read(spatialRoot+SPATIAL_FILE);
requireValid(signedBytes.length===spatialManifest.payload.bytes&&sha(signedBytes)===spatialManifest.payload.sha256,'spatial payload digest or length');
const statsbomb=JSON.parse(await read('snapshots/v3/'+FILES.sb));
const signed=validateSpatial(JSON.parse(signedBytes),spatialManifest,statsbomb.profiles);
console.log(`${signed.size} signed player grids verified against frozen profiles.`);
