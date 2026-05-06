const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const toIcoModule = require('to-ico')

const toIco = toIcoModule.default || toIcoModule

async function main() {
  const input = path.join(__dirname, 'electron', 'icon.png')
  const output = path.join(__dirname, 'electron', 'icon-build.ico')
  const sizes = [16, 24, 32, 48, 64, 128, 256]

  const image = sharp(input).rotate()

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
  fs.writeFileSync(output, icoBuffer)

  console.log('✅ icon-build.ico generado correctamente')
}

main().catch((err) => {
  console.error('❌ Error generando icono:', err)
  process.exit(1)
})
