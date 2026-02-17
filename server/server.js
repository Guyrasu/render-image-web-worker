import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { create } from 'node:domain';

const PORT = 3000;
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const __dirname = import.meta.dirname;

// Static folder for client files
app.use(express.static(join(__dirname, '../public')));

class AssetFortress {
    #validTokens = new Map();
    // Real filenames on disk
    #registry = {
        "PLAYER_HERO": { file: "loli.jpg", mime: "image/jpeg" },
        "ENEMY_BOSS": { file: "monster.png", mime: "image/png" }
    };
    #hashToAlias = {};

    constructor() {
        for (const [alias, data] of Object.entries(this.#registry)) {
            const hash = createHash('md5').update(alias).digest('hex').slice(0, 12).toUpperCase();
            this.#hashToAlias[hash] = alias;
        }
    }






    getToken(alias) {
        const hash = Object.keys(this.#hashToAlias).find(h => this.#hashToAlias[h] === alias);
        if (!hash) return null;
        const token = randomBytes(16).toString('hex');
        this.#validTokens.set(token, hash);
        setTimeout(() => this.#validTokens.delete(token), 15000);
        return { token, hash };
    }






    getTileSetToken() {
        const tiles = [
            "tile1.jpg",
            "tile2.jpg",
            "tile3.jpg",
            "tile4.jpg",
            "tile5.jpg",
            "tile6.jpg",
            "tile7.jpg",
            "tile8.jpg",
            "tile9.jpg"
        ]
        const tokenData = []

        for (const fileName of tiles) {
            const hash = createHash('md5')
                .update(fileName)
                .digest('hex')
                .slice(0,12)
                .toUpperCase()
            const token = randomBytes(16).toString('hex')

            // Register each file for this session
            this.#validTokens.set(token, hash)
            this.#hashToAlias[hash] = fileName // Temporary mapping
            this.#registry[fileName] = { file: fileName, mime: "image/jpeg" }
            
            tokenData.push( {hash, token} )
        }

        return tokenData
    }





    handleRequest(req, res) {
        const { hash } = req.params;
        const { t } = req.query;

        if (this.#validTokens.get(t) !== hash) return res.status(403).send("Forbidden");
        this.#validTokens.delete(t);

        const alias = this.#hashToAlias[hash];
        const info = this.#registry[alias];
        const ext = info.file.split('.').pop();

        res.set({
            'Content-Type': 'application/octet-stream',
            'X-Asset-Ext': ext,
            'X-Asset-Alias': alias,
            'Cache-Control': 'public, max-age=31536000, immutable'
        });

        const filePath = join(__dirname, 'assets', info.file);
        fs.createReadStream(filePath).pipe(res);
    }
}

const fortress = new AssetFortress();

// Socket Listener

// Secure Route
app.get('/cdn/:hash', (req, res) => fortress.handleRequest(req, res));

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    socket.on('request-tileset', (callback) => {
        callback(fortress.getTileSetToken())
    });
});

httpServer.listen(PORT, () => console.log(`🚀 Game Server: http://localhost:${PORT}`));