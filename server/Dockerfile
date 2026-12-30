FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build
RUN npm prune --omit=dev

# Valhalla 3.9.3 was validated by the project owner. The graph is supplied in
# server/valhalla/custom_files and is copied into this immutable image layer.
FROM ghcr.io/valhalla/valhalla-scripted:latest@sha256:f97373a92119a7addbd59d7dbf074a16bcebb518d1b65849639ecdc1d196c6ee AS runtime
WORKDIR /app
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY valhalla/custom_files/valhalla.json /custom_files/valhalla.json
COPY valhalla/custom_files/valhalla_tiles /custom_files/valhalla_tiles
COPY valhalla/custom_files/admins.sqlite /custom_files/admins.sqlite
COPY valhalla/custom_files/default_speeds.json /custom_files/default_speeds.json
COPY valhalla/custom_files/timezones.sqlite /custom_files/timezones.sqlite
# The supplied tile archive is truncated. Use the complete verified tile
# directory and remove the archive setting so Valhalla cannot load bad tiles.
RUN node -e 'const fs=require("node:fs");const path=require("node:path");const root="/custom_files/valhalla_tiles";const files=[];for(const dir of ["0","1","2"]){const walk=(p)=>{for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()&&e.name.endsWith(".gph"))files.push(q)}};const p=path.join(root,dir);if(fs.existsSync(p))walk(p)}if(files.length!==19||files.some(p=>fs.statSync(p).size<256)||files.reduce((n,p)=>n+fs.statSync(p).size,0)<100000000)throw Error("Valhalla graph is incomplete or still contains Git LFS pointer files");for(const [p,min] of [["/custom_files/admins.sqlite",1000000],["/custom_files/timezones.sqlite",100000000],["/custom_files/default_speeds.json",1000000]])if(!fs.existsSync(p)||fs.statSync(p).size<min)throw Error("Missing or incomplete Valhalla runtime file: "+p);const p="/custom_files/valhalla.json";const c=JSON.parse(fs.readFileSync(p,"utf8"));delete c.mjolnir.tile_extract;c.httpd.service.listen="tcp://127.0.0.1:8002";fs.writeFileSync(p,JSON.stringify(c));'
COPY docker/start.sh /usr/local/bin/start-transport-tracker
RUN chmod 0755 /usr/local/bin/start-transport-tracker

ENV NODE_ENV=production \
    VALHALLA_BASE_URL=http://127.0.0.1:8002 \
    VALHALLA_CONFIG=/custom_files/valhalla.json \
    VALHALLA_THREADS=1
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=4s --start-period=180s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/health/valhalla',{signal:AbortSignal.timeout(2500)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
ENTRYPOINT ["/usr/local/bin/start-transport-tracker"]
CMD []
