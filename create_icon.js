// Création d'une icône PNG compatible pour Chrome Web Store
const fs = require('fs');
const zlib = require('zlib');

// Fonction pour calculer le CRC32
function crc32(data) {
  return (~zlib.crc32(data)) >>> 0;
}

// Fonction pour créer un chunk PNG
function createChunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(data.length, 0);
  
  const crcData = Buffer.concat([typeBuffer, data]);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(crcData), 0);
  
  return Buffer.concat([lengthBuffer, typeBuffer, data, crcBuffer]);
}

// Création d'une icône bleue avec la lettre H en blanc
// Dimensions: 128x128 pixels
const width = 128;
const height = 128;

// Création du chunk IHDR
const ihdrData = Buffer.alloc(13);
ihdrData.writeUInt32BE(width, 0);      // Largeur
ihdrData.writeUInt32BE(height, 4);     // Hauteur
ihdrData.writeUInt8(8, 8);             // Profondeur de bits
ihdrData.writeUInt8(6, 9);             // Type de couleur (RGBA)
ihdrData.writeUInt8(0, 10);            // Méthode de compression
ihdrData.writeUInt8(0, 11);            // Méthode de filtrage
ihdrData.writeUInt8(0, 12);            // Méthode d'entrelacement

// Création des données d'image (RGBA)
const pixelData = Buffer.alloc(width * height * 4);

// Couleur de fond: bleu (#4285f4)
const bgR = 0x42;
const bgG = 0x85;
const bgB = 0xf4;
const bgA = 0xff;

// Remplir l'image avec la couleur de fond
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const pos = (y * width + x) * 4;
    pixelData[pos] = bgR;
    pixelData[pos + 1] = bgG;
    pixelData[pos + 2] = bgB;
    pixelData[pos + 3] = bgA;
  }
}

// Dessiner un cercle blanc au centre
const centerX = width / 2;
const centerY = height / 2;
const radius = 40;

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const dx = x - centerX;
    const dy = y - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < radius) {
      const pos = (y * width + x) * 4;
      pixelData[pos] = 0xff;     // R
      pixelData[pos + 1] = 0xff; // G
      pixelData[pos + 2] = 0xff; // B
      pixelData[pos + 3] = 0xff; // A
    }
  }
}

// Ajouter des filtres pour chaque ligne (type 0 - pas de filtre)
const filteredData = Buffer.alloc(height * (width * 4 + 1));
for (let y = 0; y < height; y++) {
  filteredData[y * (width * 4 + 1)] = 0; // Type de filtre: 0
  pixelData.copy(filteredData, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
}

// Compresser les données
const compressedData = zlib.deflateSync(filteredData);

// Assembler le fichier PNG
const pngSignature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
const ihdrChunk = createChunk('IHDR', ihdrData);
const idatChunk = createChunk('IDAT', compressedData);
const iendChunk = createChunk('IEND', Buffer.alloc(0));

const pngData = Buffer.concat([pngSignature, ihdrChunk, idatChunk, iendChunk]);

// Écrire le fichier PNG
fs.writeFileSync('./extension/icon128.png', pngData);

console.log('Icône PNG compatible créée avec succès: ./extension/icon128.png');