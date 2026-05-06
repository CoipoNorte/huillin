const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const toIcoModule = require('to-ico')
const toIco = toIcoModule.default || toIcoModule

const input = process.argv[2]

if (!input) {
  console.log('Uso: node icon-tool.cjs <imagen.png>')
  console.log('Ejemplo: node icon-tool.cjs mi-icono.png')
  process.exit(1)
}

const inputPath = path.resolve(input)
const outputName = path.basename(input, path.extname(input)) + '.ico'
const outputPath = path.join(path.dirname(inputPath), outputName)

const sizes = [16, 24, 32, 48, 64, 128, 256]

async function main() {
  if (!fs.existsSync(inputPath)) {
    console.error(`❌ No se encontró: ${inputPath}`)
    process.exit(1)
  }

  console.log(`📷 Leyendo: ${inputPath}`)

  const image = sharp(inputPath).rotate()
  const meta = await image.metadata()
  console.log(`   Tamaño original: ${meta.width}x${meta.height}`)

  const buffers = await Promise.all(
    sizes.map((size) =>
      image
        .clone()
        .resize(size, size, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer(),
    ),
  )

  const icoBuffer = await toIco(buffers)
  fs.writeFileSync(outputPath, icoBuffer)

  console.log(`✅ Generado: ${outputPath}`)
  console.log(`   Capas: ${sizes.join(', ')} px`)
}

main().catch((err) => {
  console.error('❌ Error:', err.message)
  process.exit(1)
})
